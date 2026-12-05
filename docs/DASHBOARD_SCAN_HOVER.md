# Active scan redesign and dashboard link micro-interactions

Follow-up to `4e83e63`, isolated visual/frontend change. Does not change backend endpoints, saved data, collection coordination, target editing or forecast calculations.

## Active collection card

- Running/starting notice gets a muted teal/slate surface, rounded border, original inline SVG source-scanner illustration, clear status pill and a readable 12.5px description.
- Completed/total source count is moved to a dedicated progress caption, separate from saved post/activity counts. Description retains the real saved counts and explains that the warehouse updates during scanning.
- Desktop uses a two-column lower row: real source progress with Buddy whale at the actual ratio, then a 44px details action. Mobile stacks the action below the rail with 12px clearance. No decorative fake progress, countdown or auto-hide is added while collection is running.
- Existing native accessible progress max/value, zero state, polling, completion transition and error semantics remain intact. Scanner drawing is static; existing whale movement respects motion preferences. App motion-off now also disables whale position interpolation, matching OS reduced motion.
- Completed receipt and its separate 5.5-second countdown remain unchanged.

## Greeting and links

- Greeting grows from 28px to 32px desktop / 30px mobile, with 1.3 line-height, preserving relaxed tracking, gradient and finite entrance.
- “Xem tiến độ của tôi” gains a small arrow and animated underline. Forecast “Xem chi tiết” uses the same underline and a diagonal arrow. Hover and keyboard focus produce a 200ms underline reveal and 2–3px arrow movement without changing layout dimensions.
- Collection details buttons also get the small arrow shift; criterion disclosure chevrons get a small vertical nudge.
- Arrow movement/transitions are enabled only when app motion is on and OS reduced motion is not requested. Otherwise hover/focus still has instant color/underline feedback, without motion. Navigation handlers are unchanged.

## Validation

- Production Vite build passed.
- 19 browser suites passed: dashboard_scan_hover, dashboard_quick_goal, dashboard_stickers, dashboard_bento, dashboard_personality, dashboard_alignment, overview_chat_exit, soft_hierarchy, typography_account, welcome_refinements, collection_autodismiss, collection_polish, auto_collection, collection_motion_catalog, account_glass_material, final_polish, buddy_chat_discovery, motion_trial, account_tutorial.
- All 40 Node tests passed. No backend changes in this patch; Python was not rerun. Safari and live Render deployment remain unverified.
- New scan-hover coverage uses synthetic recalled jobs and blocks every API mutation. Checks 4/6 and zero progress, real saved counts, original drawing identity, no running countdown, completion handoff, card bounds at 320–1568px in both themes, responsive rail/action arrangement, exact greeting sizes, animated underline and arrows on pointer/keyboard focus, no hover layout jumps, reduced/app-off behavior and retained anchor scroll actions.
- Updated historical Bento test to the requested 32/30px title size. Collection polish now asserts desktop side-by-side rail/action spacing rather than the previous stacked vertical spacing. Mobile onboarding still verifies the first saved activity remains above the fold after completion.
- Visually reviewed `dashboard-scan-hover-dark-1568.png` and `dashboard-scan-hover-light-390.png`; screenshots use synthetic data and a fixed evening time, not live user inventory.

QA artifacts in /home/user/pwtest: scan-hover-build.txt, scan-hover-dashboard-regressions.txt, scan-hover-collection-regressions.txt, scan-hover-node.txt and dashboard-scan-hover-{light,dark}-{1568,390}.png.
