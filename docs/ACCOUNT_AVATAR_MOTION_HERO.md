# Animated portraits, one account hero, identity assistance and login welcome

## Changes
- The account banner now contains its next action, real `0/3` progress, CTA and three setup steps. The previous standalone mission card is removed. One `Góc riêng của bạn` label, sentence case. The old account-card illustration is replaced by the editable personal portrait.
- Desktop form start moved from approximately y=726 to y=557 at 1440px wide (~169px reclaimed); measured with synthetic fixtures. The account banner is intentionally an exception to the old identical-height room template because it now contains the checklist too. Other room banners are unchanged.
- Compact mobile keeps one action and the shared-data disclosure. Shortcut labels stack under their icons rather than crowding one line.
- Format label is `hcmus_sync_*.json`, dark color `#CBD5E1`. Dropzone secondary hint is `#94A3B8`. Desktop scope note and three step descriptions use 12px / `#94A3B8` on dark, retaining darker accessible text on light.

## Featured avatar motion
- Original human: subtle breathing/sway, real eye blink, finite greeting wave and repeat on hover/keyboard focus. Whale: gentle bob/rotation, tail, greeting fin and spout motion. Recipe changes have a short compositor-driven settling motion.
- Only featured portraits are animated (hero, studio preview and optional character card). Toolbar avatars, dropdown identity and option thumbnails remain still so a grid does not start dozens of animation loops.
- IntersectionObserver stops offscreen portraits; hidden-document and OS reduced-motion / app motion-off stop animations. Listeners, observer, rAF and preview WAAPI effects are cleaned up. Feature-detected WAAPI and IntersectionObserver have static/CSS fallbacks. No per-frame React update, network write or new audio.

## HCMUS and Google identity
- Existing HCMUS JSON `student_profile.full_name` and `faculty` already flow through the sync service into the academic profile and form. A new isolated regression proves these survive the Pydantic sync contract and a later JSON omitting or blanking those fields does not erase them. No claim is made that every portal page/extension export contains those fields.
- When Google is linked and the form name is empty, its display name is a visible placeholder suggestion with an explicit `Dùng gợi ý` button. Accepting fills only the local editable form; no write until `Lưu hồ sơ` is pressed.
- Existing imported, saved or typed name always wins. Faculty is never guessed from Google; the UI explains it can be entered if absent from JSON.
- Field assistance is included in the real-form loading layout; loading controls remain inert. Academic data is still shared as clearly disclosed, unlike the account-private character recipe.

## Post-login welcome
- Successful login/registration originating on the public homepage (or Overview) now navigates to Overview, not Account. It re-arms the existing 42-bubble welcome, including when it was already viewed in the current tab session.
- Returning from an account-origin login still goes to Account. Failure does not navigate or start the welcome.
- Existing bubble Skip/Escape, finite 3.2s lifetime, nonblocking pointer behavior, audio controls and cleanup remain. Normal route changes do not replay it. Reduced-motion / motion-off still suppress it, even following a successful login.

## Validation
- Production build PASS; existing >500kB JS bundle advisory (~528kB uncompressed) remains.
- New `avatar_hero_login_test.cjs` PASS: one hero/forms raised; exact caption colors/sizes; Google suggestion acceptance without autosave; HCMUS name/faculty priority; actual blink matrix; human/whale motion; static thumbnails; offscreen, hidden-tab, app-off and OS-reduce cleanup; light/dark 320–1440; local and simulated Google success → Overview + 42 bubbles with prior-session flag; no ordinary-navigation replay or unintended writes.
- Full 47-suite browser run initially 42 PASS. Updated tests for the intentional registration destination and caption floor; reruns PASS. Two parallel timing failures in unrelated morph/toast tests passed unchanged sequentially. Aggregate after reruns: 46/47 PASS. Known pre-existing `floating_glass_test.cjs` pagination-transparency assertion remains unchanged.
- Dedicated final runs PASS: new avatar/hero/login suite, mobile content, shared banners, glass/help/progress, welcome motion, character settings, account creator, workspace stationery, identity, morph and toast.
- Related isolated backend tests: 35 PASS (sync identity, character ownership/persistence, auth migration, Google config, target and import guidance).
- `Buddy-avatar-welcome.webm` records the actual local UI with synthetic fixtures, including simulated Google success, Overview bubbles, merged hero, name suggestion and human/whale animation. No live Google/account/academic/crawler mutations, physical cross-device/Safari/low-end performance or hosted deployment verification.
