# Instant Overview hero and dark-mode reading contrast

## Overview banner

- Extracted `DashboardHero` from the data-dependent body. Greeting, locally computed short name, generic useful description, ocean art and navigation render as soon as the Dashboard component mounts, without waiting for `/dashboard` or `/schedule`.
- Only API-dependent panels have skeletons. Initial API failure retains the usable banner and offers a data-only Retry action. Missing counts are not replaced by fabricated zero-completion claims.
- The SAME hero/mascot DOM survives data resolution, refresh and error recovery. Follow-up geometry correction: welcome copy is fully independent of completion counts, and desktop hero padding is uniform across setup states. See `DASHBOARD_HERO_GEOMETRY.md`; keeping DOM identity alone was not enough to prevent reflow.
- A managed finite transform/opacity entrance replaces the duplicate CSS greeting entrance. It runs on page entry even if the old banner session marker exists. Existing gradient text and interactive Buddy are preserved.
- One quiet replay is scheduled every 90 seconds while the banner is visible, the document is visible and motion is allowed. No page reload, API request, data reset, focus move or scroll jump is performed by the timer.
- Replay defers when pointer/keyboard focus is in the banner or Buddy is speaking. Hidden/offscreen/motion-off/OS reduced-motion cancels finite work and clears the replay timer; returning does not trigger catch-up bursts. Offscreen idle art is paused. Cleanup removes timers/listeners/observer; browsers without Web Animations retain visible static content.

## Dark-mode readability

Scoped in `readability-dashboard-account.css`, loaded after the established UI layers. Existing light-mode typography and creator color/preview captions remain unchanged.

- Quick Start disclosure: 13px, #94A3B8, relaxed line-height.
- All three Quick Start descriptions, including completed items: 14px, #CBD5E1, line-height 1.5, full opacity. Completion checks/strikethrough remain, with brighter completed titles/status.
- Overview and Quick Start uppercase kickers: 12px, weight 600, .06em tracking.
- Brand tagline: 13px/#94A3B8. Topbar subtitle: 12.5px/#CBD5E1 (12px at widths below 360px to keep the whole short subtitle visible).
- Account owner note: 13px/#94A3B8; hero step descriptions: 13px/#CBD5E1.
- Score encouragement: 13px, normal/non-italic, brighter slate text. Completed-goal semantic green is preserved.
- Sync filename, drop hint and auto-import note: 13px/#CBD5E1. File-action link remains an action color at 13px.
- Both form footer notes, field assistance, connection instructions, section-01 guidance and security jump use 13px relaxed sans-serif captions in the dark theme.
- Additional Overview metric/forecast/footer explanatory roles use 13px readable slate. Text uses the existing locally served Plus Jakarta Sans / system sans-serif stack.

## QA

- Production frontend build PASS (existing bundle-size warning remains).
- 12 related browser suites PASS: `instant_hero_readability`, `dashboard_personality`, `dashboard_bento`, `dashboard_alignment`, `typography_account`, `login_finishing`, `welcome_refinements`, `account_character`, `liquid_polish`, `collection_smooth_fold`, `avatar_hero_login`, `mobile_content`.
- New regression holds the Dashboard API unresolved and confirms a live, animated, usable hero with skeletons ONLY below it; verifies DOM identity through resolution, actual finite animation, periodic 90-second replay without API reads/remount, focus/hidden/offscreen/motion suppression, initial error/retry with the same hero, exact computed dark sizes/colors/line height/non-italic sans text, and light/dark widths 320–1440 with no horizontal overflow or truncated toolbar subtitle.
- Intentional old 12px/slate-400 assertions were updated only where the requested dark caption specification supersedes them; unrelated tests were retained.
- Node aggregate: 39/40 PASS. Existing unrelated failure in `tests/crawler_feedback.test.mjs`, “maintenance preserves zero, real counters, missing/error responses”: a missing maintenance counter response is expected to mention “chưa trả số” but currently returns the completion message. Reproduced on clean public predecessor `26dc173` before export. No crawler code or assertion was changed in this refinement; this is NOT an all-green project-wide test claim.
- All browser identities/data synthetic, mutation requests blocked or explicitly mocked. Demo video deliberately holds the API and labels accelerated 90-second time travel; it is not a hosted-network performance measurement.
- No backend/database changes, live account/student writes, hosted deployment, physical-device or Safari validation in this change.
