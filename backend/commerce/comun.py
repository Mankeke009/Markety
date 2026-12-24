from datetime import datetime, timezone


class Conflict(Exception):
    """Operación rechazada sin cambios persistentes."""


def now() -> str:
    return datetime.now(timezone.utc).isoformat()
