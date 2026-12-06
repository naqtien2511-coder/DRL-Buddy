# Clearer toast glass and registration breathing room

## User correction

- The username label on the registration screen was touching the Google provider block. Direct local forms now have an 18px top margin after that block. Login's existing collapsible local form is unaffected. No auth provider or credential flow changes.
- The dark rectangle around toast receipts came from the shared floating-material `--liquid-shadow`, which overrode the toast's own lighter shadow and was clipped by the notification viewport. Toast is no longer part of that shared visual rule; its **only shadows are inset highlights**. No outside black/drop shadow, including Dark mode.
- Toast owns a lightweight liquid-glass approximation: 54%-alpha pale tint in Light / deep-blue tint in Dark, real 20px backdrop blur with 155% saturation, restrained diagonal sheen, thin illuminated edge and translucent status-icon wash. `isolation:auto` keeps the actual page available to the backdrop material. Text remains opaque and legible.
- Top-center position, 2500ms progress, gentle entrance/exit, friendly errors, queue/dedup, close/focus/actions, and entrance-only bubble audio remain unchanged.
- Solid fallback without backdrop-filter. Reduced transparency / increased contrast use opaque surfaces and disable blur; forced colors use system colors. Account toolbar and Hỏi Sóng retain their own materials.

## Validation

Production build PASS; six Playwright suites PASS: toast_notifications, login_finishing, toast_friendly_profile, liquid_context_refinement, account_onboarding, ui_sound. Fixtures intercept all API mutations; no student-data writes or real authentication.

- Both themes, responsive widths 320–1568px; registration provider→form gap measured at 18px.
- Existing default login fits the desktop fold, keyboard order, long remembered Google name, reduced motion, real enter/exit and fallback checks pass.
- Real toast backdrop probe: mean pixel change between two backgrounds **58.13 Light / 68.35 Dark** (0–255 channels). Striped backdrop edge contrast falls from **21.67 to .38 Light**, **25.71 to .51 Dark** with blur. This verifies actual see-through/sampling, not merely CSS property declarations.
- All computed toast shadow layers checked to be inset only. Existing 2500ms lifecycle, animations, actions, queue, accessibility and friendly-profile tests still pass. Pixel/screenshot checks performed in Chromium; native Apple rendering, Safari and hosted deployment are not claimed.

Screenshots: `/home/user/previews/Buddy-toast-glass-light.png`, `Buddy-toast-glass-dark.png`, `Buddy-register-spacing-light.png`, `Buddy-register-spacing-dark.png`.
