"""Request-local academic owner. Empty scope is legacy/offline data, never a web user."""
from contextvars import ContextVar
from contextlib import contextmanager

_OWNER = ContextVar('academic_owner', default='')

def current_owner() -> str:
    return _OWNER.get()

@contextmanager
def academic_owner(owner: str):
    token = _OWNER.set(owner)
    try:
        yield
    finally:
        _OWNER.reset(token)
