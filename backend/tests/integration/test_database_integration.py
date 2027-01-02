"""Minimal live PostgreSQL CRUD and integrity acceptance tests."""

from dataclasses import dataclass
from uuid import UUID, uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Collection, KnownWord, ScanSession, User, Vocabulary


@dataclass
class LearningGraph:
    user: User
    collection: Collection
    scan: ScanSession
    known: KnownWord
    vocabulary: Vocabulary


def vocabulary(user, collection, scan=None, **changes) -> Vocabulary:
    values = {
        "user": user,
        "collection": collection,
        "source_scan": scan,
        "word": "retain",
        "lemma": "retain",
        "normalized_lemma": "retain",
        "part_of_speech": "verb",
        "meaning_vi": "giu lai",
        "source_type": "text" if scan is not None else "manual",
    }
    values.update(changes)
    return Vocabulary(**values)


def learning_graph(session: Session) -> LearningGraph:
    user = User(clerk_user_id=f"db_it_{uuid4().hex}")
    collection = Collection(user=user, name="Integration collection", is_default=True)
    scan = ScanSession(
        user=user,
        source_type="text",
        extracted_text="Retain this synthetic test vocabulary.",
        candidates=[{"word": "retain", "part_of_speech": "verb"}],
    )
    known = KnownWord(
        user=user, lemma="familiar", normalized_lemma="familiar", part_of_speech="adjective"
    )
    word = vocabulary(user, collection, scan)
    session.add_all([user, collection, scan, known, word])
    session.flush()
    return LearningGraph(user, collection, scan, known, word)


def assert_integrity_error(error, sqlstate, constraint):
    assert error.value.orig.sqlstate == sqlstate
    assert error.value.orig.diag.constraint_name == constraint


def test_orm_crud_for_all_five_models(live_session):
    session = live_session
    graph = learning_graph(session)
    entities = [graph.user, graph.collection, graph.scan, graph.known, graph.vocabulary]
    identities = [(type(entity), entity.id) for entity in entities]
    assert all(isinstance(identifier, UUID) for _, identifier in identities)
    assert all(entity.created_at.tzinfo is not None for entity in entities)
    session.commit()
    session.expunge_all()

    user = session.get(User, graph.user.id)
    collection = session.get(Collection, graph.collection.id)
    scan = session.get(ScanSession, graph.scan.id)
    known = session.get(KnownWord, graph.known.id)
    word = session.get(Vocabulary, graph.vocabulary.id)
    assert user.clerk_user_id.startswith("db_it_")
    assert collection.user_id == known.user_id == scan.user_id == word.user_id == user.id
    assert word.collection.id == collection.id
    assert word.source_scan.id == scan.id
    assert scan.candidates == [{"word": "retain", "part_of_speech": "verb"}]

    collection.name = "Updated integration collection"
    word.meaning_vi = "Updated synthetic meaning"
    session.commit()
    session.refresh(collection)
    session.refresh(word)
    assert collection.name == "Updated integration collection"
    assert word.meaning_vi == "Updated synthetic meaning"

    for entity in (word, known, scan, collection, user):
        session.delete(entity)
        session.flush()
    session.commit()
    session.expunge_all()
    assert all(session.get(model, identifier) is None for model, identifier in identities)


@pytest.mark.parametrize(
    "case, constraint",
    [
        ("clerk", "uq_users_clerk_user_id"),
        ("default_collection", "uq_collections_default_user"),
        ("vocabulary", "uq_vocabularies_user_id_normalized_lemma_part_of_speech"),
        ("known_word", "uq_known_words_user_id_normalized_lemma_part_of_speech"),
    ],
)
def test_essential_uniqueness(live_session, case, constraint):
    session = live_session
    graph = learning_graph(session)
    with pytest.raises(IntegrityError) as error:
        with session.begin_nested():
            if case == "clerk":
                duplicate = User(clerk_user_id=graph.user.clerk_user_id)
            elif case == "default_collection":
                duplicate = Collection(user_id=graph.user.id, name="Duplicate default", is_default=True)
            elif case == "vocabulary":
                duplicate = vocabulary(graph.user, graph.collection, graph.scan)
            else:
                duplicate = KnownWord(
                    user_id=graph.user.id,
                    lemma="familiar",
                    normalized_lemma="familiar",
                    part_of_speech="adjective",
                )
            session.add(duplicate)
            session.flush()
    assert_integrity_error(error, "23505", constraint)

    # Positive controls prove uniqueness has its approved per-user/POS scope.
    other = learning_graph(session)
    assert other.user.id != graph.user.id
    if case == "default_collection":
        session.add_all([
            Collection(user_id=graph.user.id, name="Non-default one", is_default=False),
            Collection(user_id=graph.user.id, name="Non-default two", is_default=False),
        ])
    elif case == "vocabulary":
        session.add(vocabulary(
            graph.user, graph.collection, graph.scan, part_of_speech="noun"
        ))
    elif case == "known_word":
        session.add(KnownWord(
            user_id=graph.user.id,
            lemma="familiar",
            normalized_lemma="familiar",
            part_of_speech="noun",
        ))
    session.flush()


@pytest.mark.parametrize(
    "reference, constraint",
    [
        ("collection", "fk_vocabularies_user_id_collection_id_collections"),
        ("source_scan", "fk_vocabularies_user_id_source_scan_id_scan_sessions"),
    ],
)
def test_cross_user_ownership_is_rejected(live_session, reference, constraint):
    session = live_session
    owner = learning_graph(session)
    other = learning_graph(session)
    with pytest.raises(IntegrityError) as error:
        with session.begin_nested():
            candidate = vocabulary(
                owner.user,
                other.collection if reference == "collection" else owner.collection,
                other.scan if reference == "source_scan" else owner.scan,
                lemma="separate",
                normalized_lemma="separate",
            )
            session.add(candidate)
            session.flush()
    assert_integrity_error(error, "23503", constraint)
    session.refresh(owner.vocabulary)
    assert owner.vocabulary.user_id == owner.user.id
    assert owner.vocabulary.collection_id == owner.collection.id
    assert owner.vocabulary.source_scan_id == owner.scan.id


def test_user_delete_cascades_only_owned_records(live_session):
    session = live_session
    owner = learning_graph(session)
    other = learning_graph(session)
    owned = [
        (User, owner.user.id),
        (Collection, owner.collection.id),
        (ScanSession, owner.scan.id),
        (KnownWord, owner.known.id),
        (Vocabulary, owner.vocabulary.id),
    ]
    # Loaded children must still use the approved database-managed delete actions.
    for relationship in ("collections", "scan_sessions", "known_words", "vocabularies"):
        assert list(getattr(owner.user, relationship))
    session.delete(owner.user)
    session.flush()
    for model, identifier in owned:
        assert session.scalar(select(model.id).where(model.id == identifier)) is None
    for entity in (other.user, other.collection, other.scan, other.known, other.vocabulary):
        assert session.scalar(
            select(type(entity).id).where(type(entity).id == entity.id)
        ) == entity.id


def test_collection_delete_cascades_vocabulary_only(live_session):
    session = live_session
    graph = learning_graph(session)
    word_id = graph.vocabulary.id
    collection_id = graph.collection.id
    assert list(graph.collection.vocabularies)
    session.delete(graph.collection)
    session.flush()
    assert session.scalar(select(Collection.id).where(Collection.id == collection_id)) is None
    assert session.scalar(select(Vocabulary.id).where(Vocabulary.id == word_id)) is None
    for entity in (graph.user, graph.scan, graph.known):
        assert session.scalar(
            select(type(entity).id).where(type(entity).id == entity.id)
        ) == entity.id


def test_scan_delete_sets_only_source_reference_null(live_session):
    session = live_session
    graph = learning_graph(session)
    scan_id = graph.scan.id
    user_id = graph.user.id
    collection_id = graph.collection.id
    word_id = graph.vocabulary.id
    assert list(graph.scan.vocabularies)
    session.delete(graph.scan)
    session.flush()
    session.refresh(graph.vocabulary)
    assert session.scalar(select(ScanSession.id).where(ScanSession.id == scan_id)) is None
    assert graph.vocabulary.id == word_id
    assert graph.vocabulary.source_scan_id is None
    assert graph.vocabulary.source_scan is None
    assert graph.vocabulary.user_id == user_id
    assert graph.vocabulary.collection_id == collection_id
    assert graph.vocabulary.meaning_vi == "giu lai"
    assert session.get(User, user_id) is not None
    assert session.get(Collection, collection_id) is not None
    assert session.get(KnownWord, graph.known.id) is not None

