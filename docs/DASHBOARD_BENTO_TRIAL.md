# Reversible Dashboard Bento / Soft Stationery trial

Baseline before this trial: public `a735834`. This document supersedes the previous six-metric layout/label hierarchy for the Dashboard only.

## Scope and rollback

The trial is published as ONE isolated commit. Roll back with a normal `git revert <trial-commit>` and redeploy, not reset/force-push. This returns the previous layout, components and test expectations, while retaining the earlier chat-close fix and account-glass material. No database schema, stored student data, backend, account actions, AI configuration, global sidebar or top-right toolbar changes are part of this trial.

The existing sidebar is left at its actual shared width (264px in this codebase), rather than silently changing every page to the illustrative 240px. Dashboard content is centered at max-width 1024px with existing responsive horizontal padding and 24px vertical gaps. Glass chat/launcher/account/tutorial/filter behavior remains unchanged.

## Visual changes

- Calm mint/lavender Hero paper, ambient Buddy glow, 28px greeting with tight tracking, 15px Slate subtitle, sentence-case teal CTA. Greeting still uses the signed-in short name and the browser's real local time; no hardcoded Harry/evening.
- Compact Weekly Pulse under Hero. One row on desktop; a small two-column arrangement on phones rather than overflow or squeezed type.
- A 1:2 asymmetric overview: opaque featured forecast card and four 14px/700 metric cards in a 2x2 desktop grid. Mobile stacks the forecast before responsive metric cards; very narrow cards become a single readable column.
- Original source-post/criterion totals remain available as small real navigation links below the overview rather than occupying full metric cards.
- Metric captions are 12.5px #475569 in light and #CBD5E1 in dark. Progress beds are quieter; numbers retain 30px/700 tabular figures.
- Criteria distribution is wrapped in a sage/deep-slate container with opaque inner cards, generous padding, aligned scores/meters and working Explore/Expand actions. Original range/cap/verification/disclaimer semantics are retained.

## Truthful Weekly Pulse

`components/dashboardPulse.mjs` contains pure, tested read-only derivations:

- Streak: consecutive local Vietnam calendar days containing an activity in the actual `dashboard.completed` data, using its **event start date**, not login dates or click timestamps. Duplicate days count once; the streak may end today or yesterday. Missing/invalid event dates produce `Chưa đủ dữ liệu`, not a guessed count.
- Goal: existing profile `current_total_score` and `target_score`. No hardcoded 0/90. Missing target shows `Chưa đặt`; missing current shows an em dash. Clicking opens the actual Account/profile page.
- Schedule: a separate version-guarded GET `/schedule` derives this week's recurring/dated class sessions, excludes personal/demo entries, out-of-week dates and expired recurrence. Failed/malformed schedule reads show an em dash and a clear unavailable caption, not zero.
- The saved schema contains **sessions, not official school periods**. The requested schedule title is retained, but the number explicitly says `buổi` and the caption says it comes from the saved timetable. It does not divide lesson duration by an invented period length. No writes or automatic target changes occur.
- Existing committed-inventory merge/request guards stay in place. Extra schedule reads never prevent the main dashboard response from rendering, and stale/unmounted schedule responses are ignored.

## Verification

Production build passed. All **27 browser suites** passed; the Settings scrollspy suite had one timeout during the parallel run and passed on its standalone rerun. The final mobile Pulse spacing refinement was rechecked with the Bento, overview/chat-exit and actual account-glass material suites.

All **37 Node tests** passed, including four new date/timezone, streak, current-week schedule and missing-goal tests. Python was not rerun for this frontend-only change. Known full Python baseline failures are not claimed fixed.

The new `dashboard_bento_test.cjs` covers both themes at 320,390,640,768,1024,1280,1440,1568px; actual 1:2 proportions/four metrics, weekly vs total timetable counts, stored goal/zero streak, honest missing data, exact text hierarchy, caption contrast, no clipping, all five criterion rows, expand/collapse, criterion-filtered warehouse navigation and the actual Pathway link. Existing account/tutorial/chat/motion/inventory/activity tests remain green. Test screenshots use fixture names/counts, not production data. New trial tests block all API writes; no real crawl, AI or authentication mutation was needed.
