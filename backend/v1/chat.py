"""Opt-in, bounded, read-only conversation; uses the existing browser AI settings."""
from fastapi import APIRouter
from ..chat_service import ChatRequest, answer
router = APIRouter(tags=['chat'])

@router.post('/chat')
def chat(req: ChatRequest):
    return answer(req)
