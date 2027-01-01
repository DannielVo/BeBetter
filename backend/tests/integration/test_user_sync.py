"""Live PostgreSQL User Synchronization integration tests on BeBetter-Test."""

from concurrent.futures import ThreadPoolExecutor
from uuid import UUID, uuid4

import pytest
from sqlalchemy import delete, event, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.models import Collection, User
from app.modules.auth.schemas import AuthenticatedIdentity
from app.modules.auth.service import DEFAULT_COLLECTION_NAME, sync_user


def _make_session_factory(engine):
    return sessionmaker(
        bind=engine,
        class_=Session,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )


@pytest.fixture
def tracked_identities(live_test_engine):
    """Create synthetic Clerk IDs and explicitly clean up committed Test DB rows."""
    created_clerk_ids: list[str] = []
    factory = _make_session_factory(live_test_engine)

    def new_identity(label: str = "sync") -> AuthenticatedIdentity:
        clerk_id = f"it_{label}_{uuid4().hex}"
        created_clerk_ids.append(clerk_id)
        return AuthenticatedIdentity(clerk_user_id=clerk_id)

    try:
        yield new_identity, factory
    finally:
        if created_clerk_ids:
            with factory() as cleanup_session:
                user_ids = cleanup_session.scalars(
                    select(User.id).where(User.clerk_user_id.in_(created_clerk_ids))
                ).all()
                cleanup_session.execute(
                    delete(User).where(User.clerk_user_id.in_(created_clerk_ids))
                )
                cleanup_session.commit()

                remaining_users = cleanup_session.scalars(
                    select(User.id).where(User.clerk_user_id.in_(created_clerk_ids))
                ).all()
                assert not remaining_users
                if user_ids:
                    remaining_collections = cleanup_session.scalars(
                        select(Collection.id).where(Collection.user_id.in_(user_ids))
                    ).all()
                    assert not remaining_collections


def test_first_and_repeated_synchronization_idempotency(tracked_identities):
    new_identity, factory = tracked_identities
    identity = new_identity("idempotent")

    with factory() as session1:
        first_user = sync_user(identity, session1)

    assert isinstance(first_user.id, UUID)
    assert first_user.clerk_user_id == identity.clerk_user_id
    assert first_user.created_at.tzinfo is not None
    assert first_user.updated_at.tzinfo is not None

    with factory() as verify_session:
        collections = verify_session.scalars(
            select(Collection).where(Collection.user_id == first_user.id)
        ).all()
        assert len(collections) == 1
        default_col = collections[0]
        assert default_col.name == DEFAULT_COLLECTION_NAME
        assert default_col.description is None
        assert default_col.is_default is True

    with factory() as session2:
        second_user = sync_user(identity, session2)

    assert second_user.id == first_user.id
    assert second_user.updated_at == first_user.updated_at

    with factory() as verify_session:
        users = verify_session.scalars(
            select(User).where(User.clerk_user_id == identity.clerk_user_id)
        ).all()
        collections_after = verify_session.scalars(
            select(Collection).where(Collection.user_id == first_user.id)
        ).all()
        assert len(users) == 1
        assert len(collections_after) == 1
        assert collections_after[0].id == default_col.id
        assert collections_after[0].updated_at == default_col.updated_at


def test_concurrent_synchronization_uses_independent_sessions(tracked_identities):
    new_identity, factory = tracked_identities
    identity = new_identity("concurrent")

    def run_sync() -> UUID:
        with factory() as independent_session:
            user = sync_user(identity, independent_session)
            return user.id

    with ThreadPoolExecutor(max_workers=2) as executor:
        future_a = executor.submit(run_sync)
        future_b = executor.submit(run_sync)
        id_a = future_a.result()
        id_b = future_b.result()

    assert id_a == id_b

    with factory() as verify_session:
        users = verify_session.scalars(
            select(User).where(User.clerk_user_id == identity.clerk_user_id)
        ).all()
        collections = verify_session.scalars(
            select(Collection).where(Collection.user_id == id_a)
        ).all()
        assert len(users) == 1
        assert len(collections) == 1
        assert collections[0].name == DEFAULT_COLLECTION_NAME
        assert collections[0].is_default is True


def test_collection_failure_rolls_back_new_user_atomically(tracked_identities):
    new_identity, factory = tracked_identities
    identity = new_identity("rollback")

    def fail_on_collection_insert(conn, clauseelement, multiparams, params, execution_options):
        if "INSERT INTO public.collections" in str(clauseelement):
            raise SQLAlchemyError("simulated collection failure")

    with factory() as session:
        conn = session.connection()
        event.listen(conn, "before_execute", fail_on_collection_insert)
        try:
            with pytest.raises(SQLAlchemyError, match="simulated collection failure"):
                sync_user(identity, session)
        finally:
            event.remove(conn, "before_execute", fail_on_collection_insert)

    with factory() as verify_session:
        orphan_user = verify_session.scalar(
            select(User).where(User.clerk_user_id == identity.clerk_user_id)
        )
        assert orphan_user is None


def test_synchronization_repairs_missing_default_collection(tracked_identities):
    new_identity, factory = tracked_identities
    identity = new_identity("repair")

    with factory() as setup_session:
        preexisting_user = User(clerk_user_id=identity.clerk_user_id)
        setup_session.add(preexisting_user)
        setup_session.commit()
        preexisting_id = preexisting_user.id

    with factory() as sync_session:
        synced_user = sync_user(identity, sync_session)

    assert synced_user.id == preexisting_id

    with factory() as verify_session:
        collections = verify_session.scalars(
            select(Collection).where(Collection.user_id == preexisting_id)
        ).all()
        assert len(collections) == 1
        assert collections[0].name == DEFAULT_COLLECTION_NAME
        assert collections[0].description is None
        assert collections[0].is_default is True


def test_synchronization_preserves_existing_default_collection_metadata(
    tracked_identities,
):
    new_identity, factory = tracked_identities
    identity = new_identity("preserve")

    with factory() as setup_session:
        user = User(clerk_user_id=identity.clerk_user_id)
        setup_session.add(user)
        setup_session.flush()
        custom_default = Collection(
            user_id=user.id,
            name="Core Verbs",
            description="Keep this description intact",
            is_default=True,
        )
        setup_session.add(custom_default)
        setup_session.commit()
        user_id = user.id
        collection_id = custom_default.id

    with factory() as sync_session:
        synced_user = sync_user(identity, sync_session)

    assert synced_user.id == user_id

    with factory() as verify_session:
        collections = verify_session.scalars(
            select(Collection).where(Collection.user_id == user_id)
        ).all()
        assert len(collections) == 1
        assert collections[0].id == collection_id
        assert collections[0].name == "Core Verbs"
        assert collections[0].description == "Keep this description intact"
        assert collections[0].is_default is True


def test_distinct_clerk_identities_isolate_users_and_default_collections(
    tracked_identities,
):
    new_identity, factory = tracked_identities
    identity_one = new_identity("first")
    identity_two = new_identity("second")

    with factory() as session1:
        user_one = sync_user(identity_one, session1)

    with factory() as session2:
        user_two = sync_user(identity_two, session2)

    assert user_one.id != user_two.id

    with factory() as verify_session:
        col_one = verify_session.scalars(
            select(Collection).where(Collection.user_id == user_one.id)
        ).all()
        col_two = verify_session.scalars(
            select(Collection).where(Collection.user_id == user_two.id)
        ).all()
        assert len(col_one) == 1
        assert len(col_two) == 1
        assert col_one[0].id != col_two[0].id
        assert col_one[0].user_id == user_one.id
        assert col_two[0].user_id == user_two.id
