"""Unified Chrome extension API, mounted separately with non-credentialed CORS."""
from __future__ import annotations

import io
import json
from pathlib import Path
import zipfile

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from backend import extension_service as service
from backend.schemas import SyncRequest
from backend.v1.sync import sync

router = APIRouter(tags=['extension'])
EXTENSION_DIR = Path(__file__).resolve().parents[2] / 'chrome_plugin'


class FacebookPost(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    post_url: str = Field(min_length=1, max_length=2048)
    content: str = Field(min_length=1, max_length=20000)
    scraped_at: AwareDatetime


class FacebookBatch(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    source_url: str = Field(min_length=1, max_length=2048)
    posts: list[FacebookPost] = Field(min_length=1, max_length=100)


class FeedRequest(BaseModel):
    url: str = Field(min_length=1, max_length=2048)


@router.post('/facebook')
def facebook(req: FacebookBatch):
    source = service.facebook_url(req.source_url)
    records = []
    for p in req.posts:
        url = service.facebook_url(p.post_url, post=True)
        if '#post-' in url and url.split('#', 1)[0] != source.split('#', 1)[0]:
            raise HTTPException(422, 'URL dự phòng phải thuộc trang Facebook đang quét.')
        records.append(service.record_for_post(source, url, p.content, 'facebook-worker'))
    return service.save_posts(records)


@router.post('/feed')
def feed(req: FeedRequest):
    return service.save_posts(service.fetch_feed(req.url))


@router.post('/sync')
def extension_sync(req: SyncRequest):
    # Existing schema validation and apply logic, not a second implementation.
    return sync(req)


def extension_zip(request: Request):
    if not (EXTENSION_DIR / 'manifest.json').is_file():
        raise HTTPException(503, 'Thiếu thư mục chrome_plugin trong bản triển khai. Vui lòng liên hệ quản trị Web.')
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for file in sorted(EXTENSION_DIR.rglob('*')):
            relative = file.relative_to(EXTENSION_DIR)
            if file.is_symlink() or not file.is_file() or any(part.startswith('.') or part in ('node_modules', '__pycache__') for part in relative.parts):
                continue
            if file.suffix.lower() not in ('.js', '.json', '.html', '.css', '.md', '.txt', '.png', '.svg', '.woff2'):
                continue
            if relative.as_posix() == 'install-config.json': continue
            archive.write(file, relative.as_posix())
        # Downloaded package knows the current deployment, while a source checkout defaults to localhost:3000.
        archive.writestr('install-config.json', json.dumps({'web_url': str(request.base_url).rstrip('/')}, ensure_ascii=False))
    return Response(buffer.getvalue(), media_type='application/zip', headers={
        'Content-Disposition': 'attachment; filename="smart-drl-extension.zip"',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    })


@router.get('/download')
def download(request: Request):
    return extension_zip(request)
