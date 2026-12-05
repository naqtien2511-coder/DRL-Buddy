# Catalog, saved sources and slow-source handling

## Diagnosis

The reported run attempted six adapters. The three saved rows were not the run's source selection: `/crawler/sources` returned DB rows, and only the two Mathematics rows were proactively ensured. Other adapters were registered while saving records. An error or an empty result therefore did not necessarily create a row.

`CrawledPost.to_record()` omitted `source_url`; only Mathematics records restored it. FIT could consequently be registered with an empty URL. Several adapters on the same host could also share a source URL if only their host was used as identity.

The HCMUS screenshot is a read timeout, not evidence of no new posts or proof that the remote website is down. The former quick session capped reads at eight seconds.

## Changes

- Keep saved rows distinct from the six-entry supported-adapter catalog; expose canonical listing/API URLs in the catalog.
- Present a merged **Nguồn thu thập** list. Default sources without a saved DB row are explicitly labeled. Saved-source statistics continue to count actual stored rows, not invented catalog rows.
- Use the catalog URL when an old saved row lacks a URL. This display fallback does not rewrite historical data or reassign old posts.
- Preserve `source_url` in records, use separate canonical API/listing URLs in crawl conversion, and recover known adapter URLs for older record dictionaries. Never create a new empty-URL source.
- Quick scans: cooperative 40-second source network budget; connect up to 4 seconds, read up to 12 seconds; at most one retry per failed GET/HEAD request for timeout/connection errors, only while budget remains. A retry emits progress text. No retries for writes, no recurring scans, no cooldown changes. This is not a hard kill: in-flight network operations can overrun the cooperative budget.
- A failed source says **Chưa hoàn tất nguồn · Chưa xác định có bài mới**. Partial results are distinguished. A successful zero-result source says it returned zero articles, not that the school published nothing new.

## Verification

- `pytest -q tests/test_crawler_source_catalog.py tests/test_crawl_jobs.py tests/test_math_crawler.py tests/test_auto_collection.py`: 21 passed, mocks/temp DB only.
- Node tests cover catalog URL fallback and failed/partial status semantics.
- `devtests/collection_motion_catalog_test.cjs` covers six catalog sources versus three saved rows and missing-URL fallback without real network/database writes.
- Full Python suite: 171 passed, seven failed in `tests/test_core.py`. The same seven failures were reproduced against unchanged public baseline `b3fe17d`; they concern pre-existing event extraction/time-sensitive fixtures/pathway behavior, not these changes. Do not report the full suite as green.

Remote HCMUS success and production deployment are not verified by mocked tests. Increasing the timeout and adding a bounded retry improves resilience but cannot guarantee remote availability.
