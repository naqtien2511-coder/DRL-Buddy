"""Owner-configured AI. Public status contains no model, key or editable setting."""
import threading
import time
from collections import defaultdict, deque
from fastapi import APIRouter, HTTPException, Request
from ..chat_service import ChatRequest, answer
from ..ai_settings import public_ai_status
router = APIRouter(tags=['chat'])
_rate_lock = threading.Lock()
_hits = defaultdict(deque)
_global_hits = deque()


def claim_request(client):
    # Server-owned paid key: bound public access, no browser key or identity needed.
    # Per-process safety cap; multi-worker deployments need a shared limiter.
    now = time.monotonic()
    with _rate_lock:
        for k in list(_hits):
            if not _hits[k] or now - _hits[k][-1] > 60:
                del _hits[k]
        while _global_hits and now - _global_hits[0] > 3600:
            _global_hits.popleft()
        if len(_hits) >= 1024 and client not in _hits:
            raise HTTPException(429, 'Sóng đang bận. Bạn thử lại sau nhé.')
        q = _hits[client]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= 12 or len(_global_hits) >= 120:
            raise HTTPException(429, 'Sóng đã chạm giới hạn lượt hỏi tạm thời. Bạn thử lại sau nhé.')
        q.append(now)
        _global_hits.append(now)


@router.get('/chat/config')
def config():
    return public_ai_status()


@router.post('/chat')
def chat(req: ChatRequest, request: Request):
    if public_ai_status()['ready']:
        claim_request(request.client.host if request.client else 'unknown')
    return answer(req)
