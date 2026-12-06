# Landing anchor motion and final readability

## Navigation

Normal in-page links (header Explore/How, inline Cùng bắt đầu, brand and back-to-top) use native smooth scrolling with a24px target offset and a450ms subtle heading arrival. The destination heading receives keyboard focus without a second scroll. Real hrefs are retained, hashes are updated, modified clicks retain browser defaults, and the skip link retains native behavior. The selected header link gets a small underline (`aria-current=location`); this tracks link activation, not a full manual-scroll spy.

Uses browser-native scrolling, `scrollend` with a1400ms completion fallback, and one finite WAAPI heading animation; no custom scroll animation loop. New navigation cancels pending completion/arrival. Timers, event listeners and animations clean up on landing unmount. UI motion-off, landing pause and OS reduced-motion use instant navigation without arrival motion. Toggling pause/reduce/off during travel cancels the pending animation work and stops native smooth scrolling.

## Visual details

- All three floating hero chips are horizontal at rest and throughout their drift animation. Drift is translation-only; no residual rotation variable. Whale/sparkle animations retained.
- Hero description17px/1.75; dark slate200. Password note12.5px/1.7; dark slate400. Light mode keeps readable dark colors.
- Three onboarding descriptions15px/1.75, max260px, centered under desktop columns and left-aligned in the existing narrow-screen icon/text layout; dark slate300.
- Shared-data box max1040px, description13.5px/1.7, dark slate300. Shortened copy preserves both facts: data is shared/not per-account, and unsigned exploration is available. Verified one body-text line at1024/1280/1440, natural wrapping at narrower widths; no forced nowrap or clipping.

## Verification

Production build PASS; six related browser suites PASS: landing_anchor_polish, landing_page, landing_motion, landing_readability, login_finishing, toast_notifications. No full-project or hosted-deployment claim. All API calls mocked, no real authentication/student mutations.

Dedicated test checks actual native smooth behavior and intermediate scroll position, destination focus/hash, both header links, inline link, keyboard, back-to-top, mid-navigation pause, reduced/off instant routing, unmount during navigation, zero chip rotation at rest and while drifting, requested typography/dark colors,1024+ single-line disclosure,320–1440 light/dark no overflow and no student reads/writes/errors.

Screenshots reviewed in `/home/user/pwtest/landing-anchor/`: hero-dark.png, steps-dark.png, steps-mobile-dark.png (light companions available). Real browser recording of click navigation: `/home/user/pwtest/landing-anchor-preview/Buddy-navigation.webm`.
