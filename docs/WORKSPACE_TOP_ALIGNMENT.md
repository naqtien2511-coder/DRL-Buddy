# Shared workspace top inset — corrected user intent

The red arrow refers to the distance from the viewport top to the banner's **outer top edge**, not text position or banner height. This supersedes `CRAWLER_BANNER_ALIGNMENT.md` and the previous copy-alignment attempt.

## Cause and fix

`App.jsx` assigned Home/Crawler/Account `lg:pt-[92px]`, but other routes used `lg:pt-28` (112px). That made OSA, Warehouse, Schedule, Pathway, Criteria, ML and Settings start 20px lower at desktop sizes.

Every workspace now uses the same shell top padding: **92px desktop, 68px below 1024px**, preserving the existing effective mobile layout. Added a semantic `data-workspace-content` marker for direct geometry testing. Removed the unrelated crawler `align-self:flex-start` rule from the prior attempt; no banner height, inner padding, title alignment, horizontal width or palette change is needed.

The standalone landing/login and activity-detail layouts retain their separate rules. A live collection progress notice may still occupy real space before Home/Warehouse; it is not hidden or overlapped merely to force alignment.

## Validation

- Production build PASS (existing chunk-size advisory only).
- New `workspace_top_alignment_test.cjs` replaces the mistaken inner-copy comparison test. Actual banner viewport tops compared across all 10 routes in Light/Dark, widths 320–1568 including the 1023/1024 breakpoint: matching 92px/68px outer coordinates, toolbar clearance, no horizontal overflow/errors/API writes. Also checks final geometry with animations enabled.
- Four regressions PASS: instant_hero_readability, activity_brief, account_security_motion, settings_scrollspy. Existing dedicated activity detail placement, focus/anchors, settings scrollspy and stable welcome banner remain intact.
- All new geometry API responses are synthetic; no student-data writes, real authentication or external AI calls. No hosted deployment/Safari claim.

Full viewport screenshots (not cropped banners): `/home/user/previews/Buddy-top-inset-ingest.png`, `Buddy-top-inset-crawler.png`, `Buddy-top-inset-dashboard.png`, `Buddy-top-inset-schedule.png`.
