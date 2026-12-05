# Metric palettes, allocation artwork and collection notice lifecycle

Follow-up to `c3f8eb4`. Scoped frontend refinement; no backend, schema, saved inventory or forecast-calculation changes.

## Four metric identities

Retained the original SVG silhouettes (ocean crate, participation ticket, verified shell/check and calendar/clock), with CSS ink/fill tokens applied only inside metric icon tiles:

| Metric | Dark ink/accent | Light ink |
| --- | --- | --- |
| Inventory | Teal #2DD4BF | #0F766E |
| Participated | Sky #38BDF8 | #0369A1 |
| Verified | Emerald #34D399 | #047857 |
| Saved classes | Amber #FBBF24 | #92400E |

Each tile has a 15% accent wash and 30% accent border. Dark illustration lines use the bright accent; matching darker fills preserve legibility. Light uses darker ink and soft tinted fills. Existing navigation/filter behavior and 52px shared icon containers are unchanged.

## Forecast hierarchy and original allocation symbol

- Forecast title: 16px/700 in both themes, replacing the prior 14px heading; icon is 26px desktop and 24px mobile.
- Desktop card uses 16px upper/lower padding and distributes content to keep the title and detail link closer to the card edges. Mobile minimum height is reduced to 168px, preserving ring, caption and true progress.
- Remains the first one-third desktop overview card; no move into the hero, no duplicate caption and no fabricated progress.
- Allocation heading replaces the library trend icon with an original inline SVG: a paper chart, three tinted columns, a wave baseline and a navigation star. This is a new `allocation` variant in DashboardStickerIcon, not a stock asset. Existing five criterion-row icons and their aligned text axes are intentionally unaffected.

## Collection notice

- Dark collection-banner description now uses #94A3B8. Light stays #475569 for contrast; the setting is limited to the descriptive paragraph, not all muted text.
- Clean `done` completion auto-dismisses after 5500ms through the existing 280ms collapse; with app motion off or OS reduced motion it disappears directly.
- Pointer hover or keyboard focus within the notice postpones dismissal until interaction ends (checked every second).
- Running/starting, partial source failures, job errors and failed inventory refreshes do not auto-dismiss. Clean zero-result completion may auto-dismiss; saved results remain available in the warehouse/crawler.
- Timer cleanup runs on unmount and relevant phase/job/count/error changes. Dismissal only updates the existing in-memory notice state, does not write data, trigger another crawl or modify totals.

## Validation

- Vite production build passed.
- 16 browser suites passed: dashboard_stickers, dashboard_bento, dashboard_personality, dashboard_alignment, overview_chat_exit, soft_hierarchy, typography_account, welcome_refinements, collection_autodismiss, collection_polish, auto_collection, account_glass_material, final_polish, buddy_chat_discovery, motion_trial, account_tutorial.
- All 40 Node tests passed. Python not rerun for this frontend-only patch; Safari and live Render deployment not verified.
- Sticker coverage adds palette tokens, original allocation artwork and 16px bold title assertions; continues to exercise both themes at 320–1568px, all four navigation/filter actions, score increases/decreases/zero/unknown cap and motion preferences.
- New collection_autodismiss test uses synthetic recalled jobs and a controlled browser clock, blocks every mutation, verifies the 5499/5500ms boundary, real space reclaim, unchanged counts, animated/reduced dismissal, hover/focus postponement, unmount timer cancellation and visibility of running/partial/error/inventory-failure notices. Browser-native animations require real rendering time after virtual-clock advancement; the test allows that completion rather than treating virtual timer advancement as WAAPI completion.
- Updated the historical soft-hierarchy assertion from 14px to the requested 16px forecast title; all other caption/metric typography constraints remain in force.

Reviewed synthetic-data screenshots: `/home/user/pwtest/dashboard-stickers-dark-1568.png` and `dashboard-stickers-light-390.png`. Full regression logs: `metric-palette-dashboard.txt`, `metric-palette-collection.txt`, `metric-palette-node.txt` in the same QA directory.
