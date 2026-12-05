# Account width, personal greeting and restored arrival bubbles

## Header/account refinement

- Signed-in desktop account shell is **312px**, up from 288px (+24px).
  Mobile width remains 264px/capped to viewport. Avatar/menu/touch target sizes
  unchanged. `Harry Cooper (Quang Tiến)` fits at normal desktop zoom; email
  remains ellipsized. Extremely long names or larger user font scaling still
  truncate safely; full identity is available in the menu/profile.
- Dashboard greeting uses the signed-in account's `display_name`, then username
  as fallback, taking the first word before a parenthetical alias. The full
  identity is never edited. Example: `Harry Cooper (Quang Tiến)` -> `Harry`.
- Morning before 12, afternoon 12–17, evening from 18, using browser local time:
  `Chào buổi sáng, Harry!`. Neither Harry nor morning is hardcoded.
- No shared student-profile name is used for an anonymous visitor. Email-only
  accounts are not greeted with their email. Malformed and overlong display
  values are safely bounded/rendered as React text, not HTML.
- Hero description: 15px/1.6 desktop, 14px mobile, Dark #E2E8F0 and higher-contrast
  light #425D72. Title-to-description margin 12px, description-to-CTA group 16px.

## Restored bubbles (separate reversible motion commit)

Root cause: the previous motion trial intentionally kept `BubbleEntrance` and
`bubbleSound.js` in source but removed the mount in App. This was not a missing
sound file or a server/provider problem.

- App mounts the existing 42-bubble original CSS scene again. Duration 3.2s;
  no fetches, loading gate, forced focus or scroll lock. Scene pointer events
  are none; only explicit controls accept clicks. Underlying account menu works
  while bubbles are visible.
- Runs once per browser-tab session, key `drl_buddy_bubble_entrance_v2`.
  New key avoids an old v1 marker silently suppressing the restored scene.
  Reload/back/route changes do not restart it automatically.
- Controls: Bỏ qua, Escape, Bật/Tắt tiếng. Automatic finish, navigation away,
  document hidden, UI motion off or OS reduced motion closes the scene and
  sound context. Controls are 44px minimum; mobile position clears bottom nav
  and the chat launcher.
- Replay: **Cài đặt → Gặp lại Buddy ở Tổng quan** clears both banner/intro
  session markers and remounts the scene. Replay does not override disabled or
  reduced-motion preferences.
- Sound is synthesized locally with Web Audio (20 short water-plop tones), not
  downloaded media. Browsers may prohibit audio on a new document until a user
  gesture. A first visit starts silently with an explicit sound button; if the
  document is already activated, e.g. explicit replay, audio may start while
  permitted by the browser. No attempt to bypass autoplay policy; unavailable
  AudioContext/resume failure never blocks content. Muting/finish closes audio.
- This scene is **not the tutorial**. Tutorial remains opt-in, never auto-starts.

## Verification

- Production build PASS, **30 Node tests PASS**, **52 targeted Python tests PASS**.
- All **22 browser suites PASS** (light/dark, 320px through desktop). Native
  browser AudioContext is instrumented in the new welcome suite: no initial
  context before gesture, click starts 20 oscillators in running state, mute
  closes context, completion cleans up every context. This is a programmatic
  Web Audio check, not a claim of listening to audio on the deployed site.
- New `tests/dashboard_greeting.test.mjs`: exact short name, original identity
  unchanged, time boundaries, guest/email-only/malformed/overlong handling.
- New `devtests/welcome_refinements_test.cjs`: named account fits, long email
  truncate, local-time greeting, never shared profile, exact hero typography,
  arrival presence/nonblocking/menu interaction, audio/mute/cleanup, auto/Skip/
  Escape dismissal, once/session, replay, mobile bounds, disabled/reduced motion,
  no tutorial autostart and no real API writes.
- Existing regression suites cover all account actions/tutorial, chat and AI
  errors, font/paragraphs, collection progress, banner scenes, activity details,
  literal location/maps, scrollspy, mobile content and navigation, reduced motion.
- No real AI call/key, production data write or deployment verification performed.
  Full Python suite not rerun for this frontend patch; 7 known baseline core
  failures remain outside scope.

Screenshots with synthetic account data:
`/home/user/pwtest/welcome-{dashboard,bubbles}-{dark,light}.png`.

## Rollback

Header/greeting/copy refinements and restored startup scene are published as
separate commits. Revert the motion commit to remove startup bubbles/audio while
keeping the wider account and friendly greeting. No reset/force-push; preserve
private dirty source and synchronize any revert back to source before exporting.
No database or backend configuration changes are involved.
