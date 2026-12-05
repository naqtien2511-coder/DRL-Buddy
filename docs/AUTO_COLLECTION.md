# Automatically populate an empty warehouse

## User-facing behavior

The app now checks the **unfiltered shared inventory** on app entry, including Home. If empty, it requests one background quick scan automatically. New users do not need to discover the Crawler page or add default sources first.

Home and Warehouse show truthful startup/source-counter progress and a link to detailed collection. The coordinator lives above route components, so navigating between sections does not start another scan. When the job finishes, the dashboard and current warehouse reload via `activities:changed` without clearing search/filters. Home offers **Xem kho hoạt động**; Warehouse shows compact completion feedback, keeping the first activity visible even at 320×568.

Zero-result, source-error, failed startup, disconnected progress and cooldown states explain what happened and expose explicit recovery: retry/resume, detailed source status, or paste a post in Ingest. A failed inventory read is not interpreted as an empty inventory; an unsuccessful result refresh is not reported as zero results. Counts distinguish saved activities from fetched/filtered posts. No fabricated activities or successful-source claims are added.

## Guardrails

- `POST /api/v1/crawler/bootstrap` rechecks `Activities` on the server, never accepts an empty client filter as proof the warehouse is empty.
- SQLite `BEGIN IMMEDIATE` + singleton `AutoCollectionGuard` serializes automatic claims. It is additive, lazily created for existing databases, and contains only attempt time/job ID.
- Existing active manual/automatic jobs are reused. Completed empty attempts have a **30-minute automatic cooldown**, retained across page/server reloads as long as the SQLite file persists.
- An app-instance coordinator plus the existing `drl_crawl_job` session ID avoids duplicate starts from React StrictMode, page navigation and reloads. Session-storage failures do not defeat the server-side guard.
- Progress polling retries connection failures with bounded backoff, then offers explicit resume. It never silently POSTs another job due to a polling error.
- User-selected **Thử thu thập lại** calls the existing manual jobs API; the server still reuses an active job. The automatic cooldown does not prevent a deliberate manual retry.
- Quick scans retain existing limits: one page / up to 10 posts per source, two fetching workers, bounded source network budgets. No credentials or per-user account settings are required/changed.
- Nothing is scheduled periodically. A populated warehouse does not auto-scan simply because it has no matching search results or the user signs in.

The current jobs engine remains **single-process and in-memory** for progress; SQLite persists saved data and the automatic cooldown, not live workers. A service restart can lose live job status; UI explains this instead of inventing progress. Multiple production workers would require a shared job queue/status store. Render's existing free ephemeral filesystem can reset SQLite on redeploy; this change does not provide durable hosting or verify deployment.

## Verification

```
npm --prefix frontend run build
node --test tests/*.test.mjs
python -m pytest -q tests/test_auto_collection.py tests/test_crawl_jobs.py
PLAYWRIGHT_MODULE=/path/to/playwright-core node devtests/auto_collection_test.cjs
```

All browser API mutations are mocked. Backend tests use temporary databases and fake workers; no real crawler request is initiated by tests. Coverage includes concurrent claims, cooldown/restart, manual-job reuse, nonempty filtered results, frontend StrictMode/remount/reload, progress interruptions, actual result-list refresh, zero/partial results, explicit retry, Home CTA, mobile 320/390 and desktop. Existing mobile content/navigation, tutorial, account, settings and activity regressions also pass.

## Rollback

Isolated commit; revert with `git revert`, no history reset or force-push. The additive guard table is inert after rollback and need not be removed. Auth, subscriptions, deployment configuration and existing activity data are unchanged.

## Progress / visual refinements

- The old Dashboard-content-relative ambient pseudo-element is disabled. Its atmosphere is now drawn at the fixed background's viewport origin, so inserting/removing the collection notice cannot expose a sharp horizontal top edge. Both themes retain their background and grid.
- Native progress bars explicitly use the rounded teal track/fill in Chromium/WebKit and Firefox, rather than platform-dependent green/grey styling.
- Each completed source publishes an `inventory` snapshot using the same `database.dashboard_stats()` as Home, after the source's save completes. These are committed inventory totals, distinct from `n_records` (posts passing the crawler's filter) and `result.saved` (new items saved by this scan). Failure to read summary counts does not fail a successful scan.
- The app emits an inventory refresh when the completed-source counter advances, not on every unchanged poll, and again at completion. Home immediately applies that committed snapshot and refreshes the full dashboard; request sequence guards prevent older responses replacing newer data. Reload failures retain existing cards and display a warning instead of discarding the dashboard.
- Running copy distinguishes filtered posts from saved items; the posts card says **Đã lưu trong kho**. Completion reports committed total posts/activities when available, rather than equating filtered, new, and total counts.
- Home's successful completion notice has a 44px close target at top right. Dismissal reclaims space above the Hero without clearing data or restarting collection; the existing compact Warehouse close remains.
- The desktop tutorial launcher has a subtle theme-aware border/surface and teal text. It remains opt-in and keyboard accessible.

Additional regression: `devtests/collection_polish_test.cjs` verifies 4/6 source progress with 8 filtered posts vs actual card counts, exact 6/6 final totals, no content-relative background seam, progress styling, close/space reclamation, tutorial replay, light/dark and mobile overflow. Test APIs and writes are mocked.
