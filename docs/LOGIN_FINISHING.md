# Google-first login finishing and account workspace

Follow-up to b3fa226. Presentation and transition lifecycle only: no API endpoint,
authentication provider, schema, scoring, student-data or extension changes.

## Login

- Configured Google now appears immediately after the description, first in DOM,
  visual and keyboard order. The primary label is always “Tiếp tục với Google”.
  The remembered name is a separate quiet subtitle; it no longer makes the main
  action wrap. Small screens ellipsize only that subtitle, with its full name/email
  available as a title and the full name in the button's accessible name.
- With configured Google, login-by-username starts in an accessible native details
  disclosure: “Dùng tên đăng nhập & mật khẩu”. Enter/Space and ordinary Tab work.
  Register mode still exposes its required fields. Without Google configuration,
  the local form remains immediately available rather than hidden by an unusable
  provider. No fake Facebook/Apple/reset action was added.
- Recovery help is now “Quên tên đăng nhập hoặc cần hỗ trợ?” with a disclosure
  chevron. It offers verified-email Google and administrator-assisted recovery,
  never asks the user to send a password or verification code.
- Reduced vertical spacing, a slightly wider form column and a fixed top header
  balance the card against the whale story. The default configured-Google card
  clears the footer and fits without page scrolling at 1280×720 and larger tested
  desktop sizes. Footer disclosure uses the available width and stays one line
  on these desktops. Expanded local/register/help content and mobile may scroll
  naturally; no overflow clipping or font scaling forces them into a tiny box.
- Only actual controls retain focus rings, not the whole transparent auth wrapper.

## Real enter and exit motion

- Root page fades in; the form gently translates/scales in from the top-right and
  the story rises a few pixels. All animations are finite, at most 380ms.
- Back, Escape, guest-workspace entry and successful authentication wait for a
  220ms fade/return transition before navigation. The leaving page is inert and
  cannot be submitted again. A 280ms fallback handles missing animationend events.
- Exit callbacks are single-use. Timers/listeners clean up on unmount. Callback
  refs use current busy/motion state even when an external Google callback was
  installed earlier. Closing/switching is disabled during local auth requests.
- UI motion-off and OS reduced-motion skip all login animation and navigation
  delay. Switching preferences mid-exit completes the exit promptly. Returning
  focus uses the originating control as before; stale exits cannot close a newly
  reopened login. No requestAnimationFrame loop or continuous whale motion added.

## Account and quick start

- Account now has a compact overview strip: actual session/guest state, the saved
  semester and confirmed JSON-import count. Loading, unavailable, zero imports
  and unknown confirmation metadata are distinct, not fabricated success.
- Profile and JSON use balanced desktop columns, clearer section separators,
  rounded editable fields, a quiet blue/mint target well and a mint upload area.
  Student data still precedes account/security in DOM and mobile order.
- The secondary information surface is “Dữ liệu & quyền riêng tư”, with the shared
  server storage limitation visible. No claim of private per-user data isolation.
- Existing save/import/guide/retry, account security, measured shortcuts, section
  spy and 1.5-second sync highlight remain. Mobile omits the extra snapshot strip
  so student data still starts above the 320×568 fold.
- Quick-start descriptions and the bottom disclosure use #94A3B8 in dark mode.
  Light mode retains its darker readable contrast instead of pale gray on white.

## QA

Production Vite build passed. **38 Chromium browser suites passed** in this pass:
all suites listed in BUDDY_IDENTITY_REFRESH.md plus login_finishing_test.cjs.

The new fixture-only regression checks:

- Actual enter/exit animation names and terminal idle/unmounted states, inert exit,
  focus restoration, OS/UI motion-off and preference changes during exit, stale
  timer cleanup when reopening quickly.
- Remembered long Google name, one-line primary label, provider/local visual and
  keyboard order, native local disclosure, validation and unconfigured fallback.
- Default desktop no-scroll, card/footer separation and one-line footer disclosure
  down to 1280×720 in both themes; responsive no-horizontal-overflow at 320–1568px.
- Brighter quick-start text and actual saved-semester/zero-import account snapshot.

Older login assertions were updated deliberately for the requested Google-first
collapsed-local design; existing login/register payload, retry, Enter, security,
Google, tutorial, source, sync and activity behavior checks remain.

One existing suite still fails: floating_glass_test.cjs expects translucent
warehouse pagination, which the older stationery stylesheet makes opaque. The
same exact pre-existing assertion was previously reproduced against c47e8a8;
it also fails in this pass. Pagination was not changed. Do not claim all 39 suites
pass. Safari, hosted deployment and live external auth remain unverified. All
mutations in these browser tests use fixtures; no real account, student, sync,
crawl or AI data were changed.

Rollback: revert only this finishing commit. Preserve the private working tree.
