# Floating materials, sync help and motion polish

## Changes
- `Cách lấy file?` is directly adjacent to Schema 2, in a compact badge group. It reveals the existing HCMUS export guide, scrolls it into view and focuses its summary. The real extension ZIP and three existing steps are retained; no invented portal-native export.
- Account snapshot captions use sentence case, 12px, brighter slate in light/dark. The login-management note is also 12px. Student profile/JSON remain before security; shared-server privacy disclosures are unchanged.
- Floating-only regular-glass approximation: toast, Hỏi Sóng shell/header/launcher, top-right account/theme controls and account dropdown. 24px backdrop blur, saturation, static specular sheen and inset edge. Reading cards remain legible rather than becoming fully transparent. Toast keeps its 10% edge, existing 220ms entry/180ms exit, 3800ms timer and interaction pauses. Reduced-transparency/increased-contrast/forced-colors and no-backdrop-filter fallbacks are retained.
- Crawler source progress is now a rounded 8px themed track with compositor scaleX; it follows clamped `job.completed/job.total`, not a timer. Accessible source counts are preserved.
- Quick Start uses a 280ms height-slot collapse and separate 160/220ms opacity/translation face, without scaling/reflowing its text. The ending margin absorbs the grid gap, avoiding a tail snap. Inert while closing; final hidden state, focus handoff/restore, rapid reversal, unmount/resize/preference cleanup and session preference remain. Actual 3/3 completion still uses server/auth evidence. Login return focus waits briefly for an asynchronously remounted trigger, with observer cleanup and cancellation on a new user action.
- Activity morph uses one clipped surface, not separately named title/score. 340ms open / 280ms reverse; intrinsic-size snapshots crossfade quickly rather than stretching full text. Without View Transitions, only an empty decorative shell transforms for 320ms; no DOM text clone. Existing single-flight, scroll/focus restoration, Escape/resize/settings/unmount cleanup and save semantics remain.
- Nine section banners use the crawler's approximately 206px desktop template (subpixel content differences <=0.25px). At <=1023px the existing compact content-first design stays intact, with full explanatory copy available in its disclosure. No fixed height that clips enlarged text.

## Design references
- Apple HIG — Materials: https://developer.apple.com/design/human-interface-guidelines/materials
  - Put glass on floating controls/navigation, not all document content. Prefer a regular, legible tint; support reduced transparency and contrast alternatives.
- Chrome — Motion: https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion
  - Prefer transform/opacity, use View Transitions for state/layout changes and respect reduced motion. Layout-slot height animation is intentionally limited to the short fold; its reading content is not scaled.

This is a web visual approximation, not Apple's native Liquid Glass renderer. No refraction filter is applied to text.

## Validation
- Production Vite build: PASS; existing >500kB bundle advisory remains (~503kB JS uncompressed).
- Full 45-suite Playwright run: initially 42 pass. Two regressions were corrected (tablet banner size and asynchronous focus restoration); their targeted suites and related login/landing/morph suites then passed. Aggregate after reruns: 44/45 pass.
- Remaining known pre-existing failure: `floating_glass_test.cjs` expects translucent `.warehouse-pagination`; existing stationery styling makes that reading/pagination surface opaque. Not changed as part of floating-control glass work.
- New `liquid_polish_test.cjs`: direct help/real ZIP/three steps/focus; 12px sentence case; light/dark glass; real mocked progress 1/6→5/6; frozen collapse geometry/no text squeeze/inert/rapid reversal/reduced motion; equal banner heights in nine rooms at 320,390,768,1024,1440px; no runtime errors/writes.
- Dedicated reruns PASS: `collection_smooth_fold`, `account_glass_material` (actual outside-toolbar backdrop pixel probe), `toast_notifications`, `mobile_content`, `login_finishing`, `landing_page`, `activity_morph`.
- Visual screenshots inspected in light/dark; local recording `Buddy-liquid-motion.webm` uses explicitly synthetic fixture data and blocks mutations.
- No live student data/auth/crawler mutations, Safari/native-device or low-end performance testing. No hosted deployment verification.
