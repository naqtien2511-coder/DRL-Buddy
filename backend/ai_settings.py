"""AI configuration is owner-managed, environment-only; never returned to browsers."""
import os
import re
from dataclasses import dataclass, field


@dataclass(frozen=True)
class AISettings:
    provider: str
    model: str
    api_key: str = field(repr=False)
    ready: bool = False


def server_ai():
    provider = os.environ.get('DRL_AI_PROVIDER', 'GEMINI').strip().upper()
    defaults = {'GEMINI':'gemini-2.5-flash', 'OPENROUTER':'google/gemini-2.5-flash', 'LOCAL':''}
    model = os.environ.get('DRL_AI_MODEL', defaults.get(provider, '')).strip()
    key = (os.environ.get('DRL_AI_API_KEY') or os.environ.get(
        {'GEMINI':'GEMINI_API_KEY', 'OPENROUTER':'OPENROUTER_API_KEY'}.get(provider, '__UNUSED_AI_KEY'), '')).strip()
    valid = provider in defaults and (provider == 'LOCAL' or bool(key))
    valid = valid and len(key) <= 4096 and bool(re.fullmatch(r'[A-Za-z0-9_./:@-]*', model))
    if provider == 'GEMINI':
        valid = valid and bool(re.fullmatch(r'[A-Za-z0-9_.-]+', model))
    return AISettings(provider, model, key, valid)


def public_ai_status():
    cfg = server_ai()
    return {'ready': cfg.ready, 'mode':'LOCAL_LOOKUP' if cfg.provider == 'LOCAL' else 'AI',
            'managed_by':'server'}
