> Material follow-up: toast now uses shadow-free, 54%-alpha glass with 20px blur in both themes. See `TOAST_GLASS_REGISTRATION_SPACING.md`. Position/timing/error behavior below is unchanged.

# Top-center toast and friendly, actionable errors

## Current policy

- Center relative to the **whole viewport**, not the sidebar-adjusted content: desktop top 12px, narrow-screen top 8px, plus safe-area inset; maximum width 440px with responsive margins. Stack remains pointer-transparent outside the cards, bounded/scrollable, three visible with queued lifetimes starting on mount.
- Every toast type, including action notices, has a **2500ms** progress countdown. Existing hover/focus, hidden-document and pending-action pauses remain for accessibility. Duplicate messages reset that countdown. No operation sounds are introduced.
- 320ms entrance from 12px above with subtle .98 scale/fade; 220ms height-collapsing exit with 6px lift/.98 scale. Ease-out `.22,1,.36,1`. Progress now scales a full-width layer with a 50ms linear interpolation instead of jumping its layout width. App motion-off and OS reduced motion disable the animations/interpolation.
- Light/dark glass, contrast, roles/status announcements, 44px logical close target, literal safe text, focus restoration, action single-flight/retry and cleanup remain.

## Error messages

`services/friendlyError.mjs` is shared by the API and toast boundary. It translates structured Pydantic validation into Vietnamese field names and specific guidance (missing fields, length, numeric ranges/type and selections). It ignores validation `input`, arbitrary raw fields, stack traces and technical messages. Known network/session/access/timeout/rate-limit/file-size/server failures explain the cause and suggest the next step; unknown failures do not pretend to know the cause. Existing useful Vietnamese guidance is preserved with a gentle tone. Error heading: **Sóng nhắc nhẹ nè**.

The screenshot example becomes:

> Bạn điền thêm mã số sinh viên và học kỳ giúp Sóng nhé.

Profile required values are checked/trimmed locally before a request. Both missing fields get persistent associated inline hints and `aria-invalid`, and focus goes to the first missing field. Hints remain after the short toast expires and clear when corrected. Other server-side validation remains authoritative. Placeholder examples do not count as entered data. JSON import rejection/read failures also use friendly messages inline, rather than raw schema keys.

No backend/auth flow/schema/database changes. Raw API response diagnostics still exist on the error object for application debugging, but are not rendered as user messages.

## Validation

- Production Vite build PASS (existing chunk-size advisory only).
- 12 targeted Node cases PASS: five error/API cases plus seven overview/source-marker cases.
- Eight Playwright suites PASS: toast_notifications, toast_friendly_profile, sync_drop_recovery, account_onboarding, ui_sound, overview_tools_video, instant_hero_readability, account_security_motion.
- Toast tests cover centering/top position at 320–1440px in both themes, exact 2500ms countdown/reset, progress pause, actual entry/exit, queue, pending/retry actions, reduced/off motion, literal text/XSS and Google callback integration. Profile test covers the screenshot's two missing fields, no empty submission, focus/ARIA, persistent inline hints, server422 numeric explanation and safe500 fallback, plus actual real-time expiry. All API writes are intercepted synthetic fixtures.
- Updated legacy tests to expect friendly schema/network wording; narrowed the onboarding extension-download selector now that a second (video) download exists, and wait for the loaded profile before opening its instructions.
- No hosted deployment, Safari, real credentials/student writes or full historical Python suite claimed for this frontend-only patch.

Preview: `/home/user/previews/Buddy-toast-top-center.png`.
