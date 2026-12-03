# Extension 3-trong-1: implementation and verification

## Stack and compatibility
This repository runs React 18/Vite (JavaScript/JSX), FastAPI and SQLite. It has no Next.js routes, `src/lib/posts.ts`, `saveFetchedPosts`, PostgreSQL adapter or TypeScript configuration. The implementation is native to the existing stack. No `drl/` source files were changed for this feature.

Existing extension permissions, host permissions and school content script registrations remain. All school DOM extraction code before `detectSection` is byte-identical to the baseline snapshot in `devtests/extension_baseline/`. The dispatcher additionally recognizes new-portal3.hcmus.edu.vn and ctsv.hcmus.edu.vn. Real authenticated DOM on those aliases has not been provided, so compatibility beyond dispatch to the same parsers is not asserted.

The original extension had timetable and DRL total/criteria scanning, JSON Schema 2 export and clipboard copy. It had no separate academic-grade/news scanner or CTSV activity listing scanner. Those nonexistent features have not been fabricated. Existing controls and payload behavior are preserved; direct sending uses the same backend sync routine as JSON upload.

## New files and responsibilities
- `chrome_plugin/shared.js`: canonical Facebook URLs and Web origin validation.
- `chrome_plugin/facebook.js`: isolated, on-demand DOM scan. Stable attribute selectors only; scoped See more, scroll1–15/default10, wait800–1500ms, accumulate before virtualization, max100 posts, strip common UI labels.
- `chrome_plugin/background.js`: durable scan/send status, raw-body retention only on failure, explicit retry, cleanup after success.
- `chrome_plugin/integration.js`: shared configured URL in local storage, per-host optional permission request, source panels/quick links, direct school sync.
- `backend/extension_service.py`: canonicalization, extension-only URL/content dedup, adapter to existing NLP/crawler save pipeline, bounded/public-only RSS/Atom fetch.
- `backend/extension_app.py`: separate non-credentialed CORS policy, preflight and JSON size limit. The outer site's credentialed CORS explicitly bypasses these paths.
- `backend/v1/extension.py`: schemas, handlers and Python zipfile packaging, fresh on every download.
- `frontend/src/components/ExtensionConnect.jsx`: installer/download and RSS form shared by Crawler and Ingest.

## Routes
| Route | Purpose |
| --- | --- |
| `POST /api/v1/extension/facebook` | `source_url` and1–100 posts `{post_url, content, scraped_at}` |
| `POST /api/v1/extension/sync` | Existing `{payload: Schema2}` sync |
| `POST /api/v1/extension/feed` | Public RSS/Atom URL import |
| `GET /api/extension/download` | Latest `smart-drl-extension.zip` |
| `GET /api/v1/extension/download` | Same download alias with extension CORS |

Ingest response: `{ok, inserted, duplicates, activities, errors, message}`. Records use the existing `Sources`, `SourcePosts`, `Activities` tables and current estimated-score policy. New records are not marked as official points by this adapter. The adapter preserves deadlines recognized by the public NLP time extractor as structured record metadata before passing to the unchanged crawler.

A failed activity analysis can leave its raw post saved; the `errors` array communicates partial failures. New-import dedup skips already saved URLs/content. Existing unattended crawler dedup behavior is unchanged. Adapter-created Facebook/feed sources are labeled manual import, not falsely counted as unattended crawler sources.

## Download and deployment
The ZIP includes extension files/icons/README, excludes symlinks, hidden/cache/dependency files, and generates `install-config.json` with the current Web URL. Source checkout defaults to localhost:3000. A saved user URL wins over the packaged URL. Optional host permissions are requested only for the Web selected by the user.

FastAPI reads `chrome_plugin/` at runtime. There is no Next output tracing setting to configure. Keep the directory in the source deployment artifact. `render.yaml` builds the SPA and starts `backend.main:app`; `Procfile` uses the same entry point, avoiding the old legacy `api:app` interface. Render must have Node/npm during build. SQLite needs durable disk for production persistence; this feature does not migrate the database to PostgreSQL or add Vercel deployment.

## Security and limits
- No Facebook cookies, tokens, passwords, private API calls, CAPTCHA bypass or automatic login.
- Only posts already accessible to the user are scanned. Respect platform terms and members' privacy.
- Group comments/shared previews nested in another article are not treated as independent feed posts.
- DOM heuristics cannot guarantee complete collection on Facebook; no image/video OCR.
- `scraped_at` is validated as timezone-aware but never misrepresented as publication time; DB collection time is server time.
- JSON payload max2.2MB,100 posts,20k characters/post. Facebook origins and links are validated.
- RSS max2MB/100 items, redirects revalidated, XML DTD/entity rejected. DNS-resolved private/reserved IPs are rejected, and HTTP/TLS connections are pinned to the validated public IP with TLS host verification.
- New routes follow the current app's shared-data/no-login ingest model. CORS `*` is not authentication. Before exposing as a multi-user service, add authentication, per-user data authorization and reverse-proxy rate limits. The extension never sends existing Web cookies.

## Verification performed
Commands:
```sh
npm ci --prefix frontend
npm run build --prefix frontend
for f in chrome_plugin/*.js; do node --check "$f"; done
python -m compileall -q backend
npm ci --prefix devtests
npm test --prefix devtests
python -m pytest tests/test_extension.py -q
```

Results:
- Frontend production build and JS/Python syntax checks passed.
-26 new Python tests passed: real existing NLP/DB integration in temporary SQLite, deadline/location extraction, repeat/batch/content dedup, Facebook/extension-origin CORS/preflight/errors, bounds, SSRF, feed parsing, ZIP byte equality, preserved manifest, school sync preserving an existing score for timetable-only payload.
-5 extension test programs passed: original real Portal fixture, original Schema2 popup behavior, baseline-vs-new school extraction equality plus DOM Facebook fixture, service-worker retry/cleanup, and7 popup host states.
-Actual Chromium loaded the downloaded/unpacked MV3 package, service worker and popup without runtime errors. Packaged URL autofill and content-script messaging/See more/scroll were verified against a routed Facebook DOM fixture.
-Web browser test passed on both collection pages in light/dark320–1440px: installer, real ZIP download, RSS success/error/retry (feed writes mocked), no horizontal overflow/browser errors.
-No live authenticated Facebook/Portal/CTSV session was used. User-side verification remains necessary for the real sites and browser permission prompts.
-`npx tsc --noEmit` is not applicable: the repository has no TS/TSX/tsconfig. No claim of a TypeScript check is made.

### Existing suite failures, not silently changed
Running `tests/test_core.py` on its own still yields80 passed /7 failed. Running it together with the26 new tests yields106 passed /7 failed. The7 failures belong to legacy event-detail parsing and date-sensitive pathway fixtures:
- test_deadline_is_not_event_date
- test_duration_from_time_range
- test_gate_blocks_incomplete_and_keeps_speaker
- test_duration_not_computed_across_days
- test_date_range_and_procedural_dates_ignored
- test_missing_score_does_not_block_pathway
- test_pathway_without_criteria_catalog_still_returns_activities

Those core algorithms and assertions were left unchanged to respect the instruction not to alter existing processing logic. The extension-specific test suite passes; the full historical suite is not reported as green.


Facebook reader v1.1.1: hover timestamp anchors before reading; accept top-level role=article, expand See more, and accumulate each scroll. Text must exceed 30 characters. Missing permalinks use a stable SHA-256 #post- identifier on the source page; this is not a direct link to a specific post. Photo/fbid links are preserved. Default 10 scrolls (up to 15) increases coverage but cannot guarantee 10–15 posts when Facebook loads fewer. Only user-accessible DOM is read; no login or CAPTCHA bypass.
