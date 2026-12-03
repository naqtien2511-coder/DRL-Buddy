"""CORS and bounded bodies only for the additive extension endpoints."""
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse
from backend.v1.extension import router


class ExtensionBodyLimit:
    def __init__(self, app): self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http' or scope['method'] != 'POST':
            return await self.app(scope, receive, send)
        headers = dict(scope.get('headers', []))
        if not headers.get(b'content-type', b'').lower().startswith(b'application/json'):
            return await JSONResponse({'detail': 'Content-Type phải là application/json.'}, 415)(scope, receive, send)
        chunks, size = [], 0
        while True:
            msg = await receive()
            if msg['type'] == 'http.disconnect': return
            chunk = msg.get('body', b''); size += len(chunk)
            if size > 2_200_000:
                return await JSONResponse({'detail': 'Gói quá lớn, tối đa 2.2 MB.'}, 413)(scope, receive, send)
            chunks.append(chunk)
            if not msg.get('more_body'): break
        body = b''.join(chunks)
        delivered = False

        async def replay():
            nonlocal delivered
            if not delivered:
                delivered = True
                return {'type': 'http.request', 'body': body, 'more_body': False}
            return await receive()
        return await self.app(scope, replay, send)


extension_app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
extension_app.include_router(router)
extension_app.add_middleware(ExtensionBodyLimit)
extension_app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_credentials=False,
                             allow_methods=['GET', 'POST', 'OPTIONS'], allow_headers=['Content-Type'],
                             expose_headers=['Content-Disposition'], max_age=600)


class SiteCORSMiddleware(CORSMiddleware):
    """Do not intercept extension preflights with the site's credentialed policy."""
    async def __call__(self, scope, receive, send):
        path = scope.get('path', '')
        if path == '/api/v1/extension' or path.startswith('/api/v1/extension/'):
            return await self.app(scope, receive, send)
        return await super().__call__(scope, receive, send)
