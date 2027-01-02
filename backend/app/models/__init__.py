"""Register all database-foundation models without loading Settings or Engine."""

from app.modules.auth.models import User
from app.modules.collections.models import Collection
from app.modules.extraction.models import ScanSession
from app.modules.vocabulary.models import KnownWord, Vocabulary

__all__ = ["User", "Collection", "Vocabulary", "KnownWord", "ScanSession"]
