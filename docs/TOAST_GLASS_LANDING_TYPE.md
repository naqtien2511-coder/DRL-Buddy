> **Superseded toast policy:** the current toast is top-center, 2500ms for every type, with 320ms vertical entrance / 220ms exit and friendly Vietnamese errors. See `TOAST_TOP_CENTER_FRIENDLY_ERRORS.md`. Other unrelated refinements below remain.

# Toast glass/motion and landing type scale

## Toast
- Shared entry: translateX(16px) to0 and opacity0 to1,220ms, cubic-bezier(.16,1,.3,1).
- Shared dismissal (manual and timed): opacity to0 and scale(.96),180ms with the same easing. Existing occupied-slot height collapse is retained so queued notifications settle instead of leaving a gap.
- Standard ok/error/info timeout is3800ms. Existing hover, keyboard-focus, hidden-document and pending-action pauses remain. Deduplication resets the visible timer; queued toasts start timing only when mounted. Toasts containing an action retain the existing9000ms allowance so users have time to act.
- Dark surface: slate900 at80% opacity,24px backdrop blur, white10% border. Light surface: white85%, same blur, slate90010% border. Opaque fallback for browsers without backdrop-filter. Accent icons and accessible44px close targets retained. Existing motion-off/OS reduce paths skip animation.

## Landing
- Exact requested `Một góc nhỏ…` intro line:17px mobile,18px at768px+, line-height1.625, max576px, centered,16px top margin.
-01/02 paragraphs:16px mobile,17px at768px+, line-height1.625, max440px,16px top margin.
-01/02 headings remain semantic h3 under the existing section h2:30px mobile/34px desktop, weight700, line-height1.25, tracking-.025em. No heading hierarchy regression just to match the illustrative code label.
- Targeted dark descriptions now slate300 (#cbd5e1). Light mode retains its readable darker copy. Existing hero, third feature, CTA flows, straight tickets and Buddy animations are otherwise unchanged.

## QA
Production build PASS. Six related browser suites PASS: toast_notifications, landing_readability, landing_page, landing_motion, login_finishing, account_crawler_feedback. No full-project rerun claimed. All auth/data mutations mocked; no live accounts modified.

Toast tests updated to verify computed glass colors,24px blur and10% borders,220ms/easing, actual180ms/scale(.96) dismissal keyframes and occupied-height collapse,3800ms timeout+dedup reset, hover/focus pause, queue3, action failure/retry/single-flight, motion-off/reduce,320px long text/XSS and fixture Google integration.

Landing tests verify17/18px intro,16/17px descriptions,30/34px/700 headings, slate300 in dark/preserved light text,320–1440 layout, straight tickets and both CTA destinations. Entry/auth/motion regressions PASS.

Reviewed screenshots: `/home/user/pwtest/landing-type-scale/landing-refined-dark.png`, `landing-refined-mobile-dark.png`, `/home/user/pwtest/toast-google-app-dark-1440.png`; light/mobile companions available. Screenshot auth is fixture-only.
