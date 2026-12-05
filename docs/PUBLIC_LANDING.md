# Buddy public landing

## Behavior

- Default for unsigned visitors on every fresh load, not a first-visit dismissal. Explicit guest exploration lasts in memory for the current application session; reload returns unsigned visitors to the public page.
- Wait for `/auth/me` before choosing public entry or workspace. Signed-in visitors bypass landing. Successful logout returns to landing.
- Start opens existing registration mode; existing-account actions open login. Preserve configured Google priority, local disclosure, recovery, finite login enter/exit, Escape, and trigger focus restoration. Closing returns to landing or the prior guest workspace as appropriate.
- Both guest actions enter the real dashboard. Login's existing guest action opens Account. Footer guest exploration resets scroll to the workspace top.
- No dashboard/inventory/student read or automatic collection bootstrap merely from viewing the public page. Global file-drop import listeners are attached only in the workspace. Previously initiated collection jobs are not cancelled by entering login; existing single-flight/cooldown coordination remains unchanged.

## Design and content

Original inline Buddy whale, teal palette, large mascot hero with three real entry paths, a benefits strip, alternating feature illustrations, three-step onboarding, shared-server disclosure, closing CTA, footer, skip link, valid section anchors, theme switch, responsive320–1568 layouts. Inspired by the broad mascot-first/stacked-CTA/alternating-section composition requested by the user, not Duolingo branding or assets. No network image/font dependency added.

Illustrated cards, calendar and goals explicitly say they are illustrations, not live student records. No fabricated research, testimonials, app-store badges or native-export/bookmarklet claims. Copy states JSON import, unofficial score planning, original source verification, and current shared-server data behavior. No new authentication providers.

Dark/light styling is scoped to `.buddy-landing`; the existing app, account and login finishing styles are preserved. Arrival is finite and respects OS reduce and UI motion-off. No perpetual whale animation or scroll listener.

## Verification

- Production Vite build: PASS.
-40 browser suites:39 PASS after independent reruns; one known baseline failure remains (`floating_glass_test.cjs:47`, opaque warehouse pagination expectation), already reproduced on earlier pristine public revision. Not introduced by landing.
- Six suites initially failed during the four-worker run: welcome_refinements, auto_collection, compact_reading, toast_notifications, activity_morph and landing_page. All PASS independently. Timing-sensitive animation/auto-dismiss checks are load-sensitive; do not describe the parallel run as entirely green. Landing's finite-animation assertion now waits on animation completion rather than a wall-clock sleep.
- Final post-scroll-fix build, landing_page and login_finishing reruns: PASS.
- Dedicated landing test covers delayed auth/no workspace flash, zero pre-entry reads except auth and zero writes, register/login/close focus, real anchors, header theme control, guest exploration and reload, fixture login/bypass/logout, existing login guest entry,320–1568 widths, light/dark, reduced/UI-off motion and finite normal arrival.
- Existing workspace suites explicitly enter via the real guest CTA using `devtests/enter_workspace.cjs`; public default is not disabled in production or via test-only application flags. Typography/account test now asserts landing after successful logout before explicitly re-entering guest chat.
- Screenshots reviewed: `/home/user/pwtest/landing-final/landing-dark.png`, `landing-full-light.png`, `landing-mobile-dark.png`; companion light/dark desktop/full/mobile captures available in that directory.
- Fixtures only for auth and all mutations. No live Google/student authentication, Safari, or hosted deployment verification claimed.
