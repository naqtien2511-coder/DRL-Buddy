# Compact completion notice and selective glass

## Completion, not another hero

- A completed scan with confirmed available activities renders an inline check, title, factual saved-delta summary, details link, outlined/tinted warehouse button and dismiss control. The solid Dashboard Hero CTA remains unchanged.
- `result.saved.n_activities` is the number added by this scan; `job.inventory.n_posts` is the committed warehouse total. These have different meanings and are never substituted or hardcoded.
- Missing totals are omitted, not invented as zero. Source errors retain amber indication and factual error counts. Unknown inventory, zero results, cooldown and retry behavior remain distinct.
- No completed progress bar, including empty/unknown completion. The whale/progress and 12px action gap remain while running.
- The Warehouse version omits its redundant warehouse-navigation button. At narrow widths its details link becomes an accessible icon button; the title may truncate visually while its full accessible text and the factual summary remain in the DOM. Touch targets remain 44px.

## Live inventory consistency

Dashboard already listened to committed source-completion events, but the same refresh could immediately replace the event snapshot with stale API counts. `withCommittedInventory` now merges validated, nonnegative safe-integer inventory counts into both the immediate display and that event's response. The existing request-generation guard rejects older in-flight responses.

The merge is scoped to the event-triggered request; it is not a permanent maximum. A later ordinary authoritative refresh may decrease counts following deletion. Saved deltas are never treated as warehouse totals. GET requests opt out of browser caching, and backend API responses have `Cache-Control: no-store`.

This fixes reproducible frontend stale-response behavior. It does not claim that the precise cause of the previously deployed screenshot was established or that the user's live database was inspected. Production reconciliation still requires observing the deployed responses if discrepancies persist.

## Restrained glass

`frontend/src/floating-glass.css` is the final, scoped enhancement layer:

- Hỏi Sóng launcher and outer chat shell, account dropdown, opt-in tutorial caption.
- Sticky Warehouse/Criteria search controls, Warehouse pagination and the small Hero projected-score inset.
- Desktop sticky top 16px/z-index 20; small-screen top 8px. A ResizeObserver measures the actual wrapped/expanded toolbar and maintains the results' scroll clearance.
- No glass on the six statistics, activity/criteria/detail reading cards, chat privacy or scope cards. Removed the preexisting global Dashboard-card blur utility and old activity-card blur.
- Opaque fallback if backdrop-filter is unsupported; reduced-transparency and forced-colors preferences explicitly remove blur/translucency. Desktop blur 12–20px, reduced mobile shell blur 12px. Selected small controls have subtle inset/elevation, not large translucent fields.
- Existing light/dark Slate text hierarchy, readable chat cards, shadow/motion preferences, real account behavior and server-only AI configuration are retained.

## Verification

- Vite production build passed.
- 24 browser regression suites passed, with all data/provider/auth writes intercepted or blocked. Coverage includes both themes, 320px–desktop, committed-event counts vs stale-zero response, older request rejection, later count decreases, completion dismissal, actual sticky placement, pagination clearance, expanded filters, reduced transparency, account/tutorial/chat and existing activity interactions.
- 33 Node tests passed, including three new inventory merge tests.
- 70 targeted Python tests passed (auto collection, crawl jobs, dashboard participation, verification, chat, native/Google auth, crawler health/catalog).
- The full Python baseline was not rerun; previously documented unrelated failures are not claimed fixed.
- Screenshots are mocked fixtures, not production inventory. No real crawl, AI request or user-data change was needed for verification.

Published as an isolated reversible UI/data-refresh change using copy-only public export. Private Git history and local/student data remain untouched; source changes stay in the authoritative private workspace.

## Follow-up

`OVERVIEW_CHAT_EXIT.md` supersedes the Hero-score location, Dashboard label size/weight and glass-opacity settings above, and documents the chat exit lifecycle correction. Inventory and compact-notice behavior remain unchanged.
