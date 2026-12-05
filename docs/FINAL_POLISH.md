# Banner, venue and chat polish

- Progress-to-action gap measured at **12px**, with a slightly shorter whale lane. Running-job behavior/counters are unchanged.
- Detail/list venue labels use only explicit saved campus/address evidence: `Phòng F207 · Cơ sở NVC`, `Hội trường B · Cơ sở ĐHQG`. A generic university affiliation, unknown venue or contradictory campus does not become a guessed address.
- Full source address stays available in the detail disclosure and the literal Maps query; no stored address/campus is rewritten.
- Four default desktop facts are equal-height (112px at wide desktop, 136px on narrower 1024–1199px layouts). An explicitly expanded full-address disclosure may grow the row so content remains readable, never clipped. Mobile uses naturally growing equal grid cells rather than forcing a fixed desktop height.
- Footer text is one explicit span with the sentence boundary `đã lưu. Điểm ĐRL...`.
- A larger shared bottom reserve keeps final-row registration/participation actions above the closed launcher at scroll bottom, including above mobile navigation.
- Stronger theme-aware chat shadow separates the floating layer from the dashboard.
- Launcher hover/focus lift + whale greeting; smooth chat entry/exit, resizing and message/context appearance. Exit is 170ms, with focus restored on completion. Everything respects app motion off and OS reduced motion; no recurring new whale animation.
- Server-only AI configuration is a separate functional change, documented in `SERVER_AI.md`. Presentation/motion changes are committed separately so they can be reverted without restoring personal-key UI.

## Verification

- Vite production build, 27 Node tests and 41 targeted Python tests pass.
- All 19 browser suites pass: new focused venue/footer/clearance/shadow/motion coverage plus existing chat, collection, account/tutorial/security, source feedback, activity detail/map/morph/blank-exit, mobile, settings and banners.
- Geometry assertions verify 12–14px gap, equal fact tiles, controls inside their default tile, and final-row launcher clearance at 320/390/1440px in light and dark.
- Full Python suite: 187 pass, seven pre-existing `tests/test_core.py` failures remain, matching the previously verified baseline. Do not report the full suite as green.
- Providers/browser writes use mocks/temp DB. No real AI key or paid provider call was used to test this update. Production deployment/server AI readiness is not confirmed by a Git push.
