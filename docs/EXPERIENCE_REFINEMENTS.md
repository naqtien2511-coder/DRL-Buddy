# Activity, calendar, feedback and first-use guidance

Follow-up to the non-dashboard stationery redesign, delivered as one separate,
revertible commit. No migration, scoring changes, automatic account edits or new
external dependencies.

## Changes

- Crawler quick health/merge/purge/reload actions use the shared toast only, rather
  than repeating the same receipt below the controls. Background crawl progress,
  crawl completion/error and source detail panels remain useful inline feedback.
- Missing merge counters use “Đã hoàn tất kiểm tra và gộp các bài đăng trùng lặp.”
  Zero counters still report zero; explicit server failures remain errors. Purge
  button is “Dọn bài hết hạn”. Shared success/info toast lifetime remains 5 seconds.
- Warehouse filters stick at 16px with a thin border and 20px blur. Activity score
  capsules reset inherited width/alignment rules and are bounded on mobile. Preview
  and estimated-score captions use #94A3B8 in dark mode and #475569 in light mode.
- Activity detail receives an editorial title/action header, readable fact tiles,
  separate reading/editing surfaces and larger controls. Original source, literal
  address, opt-in map, registration link, save, title/score morph and unsaved/back
  protections remain. The latest compact-reading correction below supersedes the
  original natural-scrolling desktop layout. The old amber whole-card focus halo
  is removed; actual controls retain their accessible focus indicators.
- TC_1…TC_5 badges share sky/indigo/teal/amber/rose semantic palettes. Unknown codes
  retain a neutral fallback. No classification values are changed.
- Week grid is a bounded 560px desktop / 420px phone scrollport, with sticky weekday
  headers and visible hour boundaries. Backend event positions (56px/hour) and
  overlap columns are unchanged. Mobile can horizontally scroll the full grid;
  the existing readable per-day agenda remains available. Month/week selection has
  a sliding indicator, finite leaving/entering feedback and existing stale-request
  protection. UI motion-off and OS reduced-motion disable animations.
- Empty Schedule and missing-school-schedule Pathway have direct HCMUS sync links.
  Schedule statistics now use amber, mint and sky. On short screens the longer
  first-use explanation comes after the grid so primary content stays above fold.
- ML busy buttons replace Play with a spinner. Awaiting text pulses gently and a
  compact 3-row skeleton replaces the large empty illustration while waiting.
  No fabricated result/chart; previous results survive a failed rerun. Animations
  stop when idle, off, reduced-motion or unmounted.
- Settings' account aside uses the requested shorter description.

## Truthful setup state

Dashboard adds a compact checklist from real auth, successful sync receipts and
persisted profile target. Completed items are struck through; all 3 complete hides
the checklist. There are no local “completed” flags or implicit profile saves.

`GET /dashboard` adds `sync_status: {count, last_synced_at}`. The database helper
reads existing `SYNC_FROM_EXTENSION` audit records for the exact profile's student
ID and semester, excluding demo, malformed and unrelated receipts. This is a
read-only additive field, not a schema change or a claim of per-account isolation.
The UI still explains that school/profile data are currently shared on the server.
Unknown sync metadata does not count as completion.

The JSON guide is initially open when there is no confirmed prior import. For a
known imported profile it starts collapsed. User disclosure choices are respected,
and a successful upload closes it. It retains the direct extension download,
Chrome/Edge install instructions, three short export/import steps and privacy note.

Cross-page setup links invoke the existing measured Account navigation, waiting
for target data/layout where needed. The sync link scrolls/focuses the correct card
and applies a 1.5-second teal outline; pending timers/frames clean up on unmount.
Motion preferences still govern smooth scrolling and the highlight animation.

The forecast prompt distinguishes missing baseline data from a saved real zero:
zero says “Điểm nền tảng đang là 0”, not that data are missing. Its action remains
outside the forecast anchor (no nested buttons/links), and the forecast keeps its
one-third desktop column.

## QA

- Production Vite build passed.
- 35 browser suites passed across local Chromium. Existing coverage includes all
  dashboard, mobile, account, settings, activity morph/back/unsaved state, maps,
  collection, glass, chat-close and toast lifecycle suites.
- New `experience_refinements_test.cjs` verifies checklist 0/2/3, saved zero,
  cross-page focus, timed highlight, initially open guide, explicit fixture upload,
  one toast + 5s expiry, 5 badge palettes, actual sticky position while scrolled,
  score bounds, detail light/dark 320–1440px, real Python-generated week HTML,
  hour lines/event geometry/sticky weekday header, calendar loading/selection,
  ML spinner/skeleton/busy state and off/reduced-motion cleanup.
- Visual assertions in 4 older tests were deliberately updated for toast-only
  receipts, default-open guide, the revised detail layout and new fact-tile size.
  Functional assertions (save/source/maps/registration/privacy/payload) remain.
- Targeted Python sync/calendar tests passed, including isolated SQLite receipt
  scoping/no writes. Extension Node test suites passed.
- Local QA database is separate from the working data. Browser mutations are
  intercepted with fixtures; no real sync, account change, benchmark or AI call.
- Render deployment, Safari and real external authentication are unverified.

Rollback: revert this follow-up commit only; the preceding workspace redesign and
all earlier dashboard/toast work remain. Do not reset/clean the private source tree.


## Compact-reading correction (following 6a9ea5f)

- Removed the competing teal inset stripe on participated/leaving activity cards.
  The literal category edge remains (including academic purple); the participation
  badge, temporary water response and save/error behavior are unchanged.
- Checklist titles are “Đăng nhập hồ sơ”, “Nhập JSON từ HCMUS”, “Đặt mục tiêu ĐRL”.
  Each action sits below its title at all breakpoints; completion still uses real
  auth/import/target state rather than local flags.
- Desktop >=1200px uses compact spacing, paired insight tiles and a shared final
  checkbox/Save row. Back and account controls occupy separate horizontal lanes.
  Tested default briefs, including a long AI workshop title and a three-insight
  seminar, fit entirely at 1280×720, 1366×768 and larger tested desktop viewports:
  no page scrolling, with facts, registration, Save and footer visible. This is
  not implemented with clipped page overflow or font scaling. Fact tiles retain
  their 112px minimum. Unusually long source metadata, browser zoom, expanded
  addresses/maps and the full-source dialog may still need scrolling; mobile
  intentionally keeps natural scrolling and accessible controls.
- Excerpts are shorter, explicitly labeled as excerpts. Original stored source
  remains unchanged and accessible through “Đọc nội dung đầy đủ” and source links.
- Current correction QA: production Vite build and 15 Chromium browser suites
  passed (activity_brief, activity_readability_map, final_polish, activity_morph,
  activity_blank_exit, mobile_content, experience_refinements, workspace_stationery,
  account_security_motion, dashboard_alignment, dashboard_bento, dashboard_quick_goal,
  toast_notifications, overview_chat_exit, compact_reading). The new compact test
  checks purple category edges during join/leave/hover and after transitions,
  failed saves, reduced motion, 320–1440px checklist readability, desktop no-scroll
  in both themes, full source, mobile controls and mocked-only writes. The brief
  test now requires the whole default card above the fold down to 1280×720.
- No backend, scoring, auth, data or extension changes in this correction. No real
  user mutations. Safari, hosted deployment and live external auth remain unverified.


## Latest Buddy identity follow-up (after c47e8a8)

The user explicitly revised the participation color: participated cards now use
an entire green surface and matching green edge, rather than retaining purple.
The detail scene is now vertically centered within the desktop viewport while
retaining the compact/default no-scroll contract. Quick start and account/login
surfaces have been redesigned. See `BUDDY_IDENTITY_REFRESH.md` for current behavior,
QA results and the pre-existing floating-glass assertion failure.
