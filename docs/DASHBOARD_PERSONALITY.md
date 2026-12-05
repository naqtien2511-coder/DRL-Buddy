# Weekly cartoons, greeting reveal and allocation visibility

Follow-up to the reversible Bento trial (`6732e9c`). This is another isolated, reversible change; revert its dedicated commit to remove these refinements without undoing the Bento layout or prior chat fix. No production/student data is modified.

## Original artwork and hierarchy

`WeeklyCartoonIcon.jsx` draws the fire and goal directly as original inline SVG paths: warm outlines, pastel fills, highlights and a friendly face, inspired by the user's supplied reference. These two symbols contain no emoji, external image/font, icon-library import or stock asset. The existing navigation arrow and unrelated functional icons are not redesigned by this patch.

Weekly Pulse now uses 14px medium labels, bold 700 title/values/link, a restrained cream/dark-sage paper and 27–30px cartoon drawings. The responsive layout still avoids page overflow at 320px. The featured score surface explicitly centers its contents vertically; the browser regression measures the content group's center, not just the CSS property.

The real account/time greeting gains a static teal/blue/violet text gradient in light mode and a brighter mint/sky/lavender gradient in dark mode. A single 560ms fade/up reveal runs on mount when both UI and OS motion preferences allow it. There is no infinite shimmer or moving gradient. Motion-off/reduced-motion shows the complete greeting immediately; text-color and forced-colors fallbacks remain.

## Investigating participation counts

The existing predictor already allocates activities to their saved criterion code and adds unknown-code activities as explicit uncapped rows. No production screenshot/database was used to diagnose a live defect. New temporary-database tests verify that TC1 + TC5 + blank/unknown codes reconcile across **all** groups, including estimated score sums and existing participation/verification counts. No backend calculation change was necessary for the tested cases.

The UI now exposes occupied groups as small links above the breakdown (for example `Tiêu chí 5 · 1 hoạt động`). Clicking scrolls to the actual group and focuses its summary, obeying motion preferences. This makes a valid fifth-group allocation visible even when its card is below the fold. Unknown-code rows remain separate rather than being assigned a made-up known criterion.

`forecastAllocation.mjs` checks the existing row counts against the returned total without changing either. If valid counts disagree, a nonblocking message reports both values and offers an actual refresh. Missing/unreadable counters are treated as unknown, not silently repaired. Multiple unknown rows sharing one code are aggregated only in the navigation chip; their original rows and numbers remain unchanged.

## Verification

- Production Vite build passed.
- 13 relevant browser regression suites passed, including the new personality suite, Bento layout, interrupted chat exit, account glass pixels, typography, welcome/entrance, collection synchronization, chat, motion, section banners and opt-in tutorial.
- All 40 Node tests passed (three new allocation tests).
- 10 targeted Python tests passed for participation/allocation/verification, including the added TC5 + unknown-code sum invariant.
- Light/dark at 320–1568px; original SVG presence/no emoji; font hierarchy; actual vertical center; one-shot gradient entrance and both motion-off modes; fifth/unknown group links; and mismatch reporting without fabricated repair are covered.
- All mutations in the new browser tests are blocked; backend checks use temporary databases. No actual crawl, AI or auth mutation was performed. Full Python baseline was not rerun and its known failures are not claimed fixed.

Reviewed screenshots in `/home/user/pwtest/dashboard-personality-{light,dark}-{1568,390}.png` use test fixtures. The visible example deliberately puts the one completed activity in criterion five; it is not the user's production inventory.
