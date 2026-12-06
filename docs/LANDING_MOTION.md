# Public landing: richer Buddy motion

This supersedes the finite-only/no-loop design note in PUBLIC_LANDING.md. Public entry/auth behavior and content are unchanged.

## Changes

- Hero whale swims with a slow vertical arc and small rotation; its fin waves, tail swishes and eyes blink using the existing inline SVG parts. Local mascot only, no borrowed assets.
- Hero chips drift at offset phases, bubbles rise, sparkles turn and the wave path drifts gently. Footer Buddy bobs when visible.
- Section headings and feature rows reveal on first intersection. Illustration details play when scrolled into view: staggered activity tickets, calendar blocks and goal steps. Text is never hidden waiting for an observer; unsupported IntersectionObserver falls back to static visible content.
- Buttons lift/press and arrows nudge; icons give a short hop on hover. No pointer-tracking or scroll-event handler.
- Header pause/play button has an accessible dynamic label and pressed state, works by keyboard, and disables all landing animation/transition rules. Pause is local to the mounted landing, not a persistent app-wide preference.
- App motion-off and OS reduced-motion take priority. Loop rules require an intersecting scene; leaving the viewport removes them. Document visibility also suspends motion. IntersectionObserver and visibility listeners clean up on unmount. No timer/animation-frame JS loop, new dependency, remote asset, audio or data read added.
- CSS transforms/opacity only for animations; no animated page geometry or blocking overlay.

## Verification

Production build PASS. Six browser suites PASS on this change:
1. landing_motion_test: actual changing whale transform, SVG part/bubble/chip animation names, scroll reveal/stagger, offscreen loop removal, pause/resume by keyboard, app off/OS reduce, hidden-document suspend/resume,320–1440 light/dark header fit/no overflow, login unmount/return, no student reads/writes.
2. landing_page_test: existing full entry/auth/focus/responsive contract. Updated finite test is specifically for `landing-arrive`, since decorative loops are now intentional.
3. login_finishing_test.
4. buddy_identity_test.
5. mobile_navigation_test.
6. character_settings_test.

All auth and writes mocked. Did not rerun all41 suites or live authentication/deployment/Safari. Prior known pagination-glass test mismatch remains outside this change.

Motion preview recorded from the actual browser at1440×900: `/home/user/pwtest/buddy-motion-preview/Buddy-home-animated.webm` (hero then smooth scroll through features and final CTA). Additional automated-test capture in `/home/user/pwtest/landing-motion/`.
