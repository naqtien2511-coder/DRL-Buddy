> **Current policy:** contextual operation sounds described below are historical and have been removed. Only initial entrance bubbles may sound. See `SUBTLE_UI_AUDIO.md`. Light-glass refinements remain.

# Light floating glass + contextual liquid audio

## User-selected direction

Water and soft bubbles instead of the previous tick sounds. Different action-appropriate sounds across controls. Light mode glass specifically like Dark mode's account corner and Hỏi Sóng, not a glass redesign of all reading cards.

## Light glass

Only Light mode's account toolbar and chat-root tokens change in `liquid-finishing.css`:

- Account chip/theme toggle: ice-white 58% surface, 62% dropdown.
- Chat launcher/panel: ice-white 60% surface, brighter directional sheen, subtle blue-green reflected edge and soft elevation.
- Chat history bed reduced to 28% tint; start choices remain 68% white for text contrast. Message bubbles, composer/privacy and document reading cards retain stable surfaces.
- Real 24 px backdrop blur / 160% saturation; standard and WebKit declarations. No SVG distortion, animated shader or extra fullscreen blur layers.
- Dark mode colors/material unchanged. Reduced transparency, higher contrast, forced colors and unsupported-filter fallback remain solid/readable.

The changed light alpha is intentionally reflected in `account_glass_material_test.cjs`; the actual outside-backdrop pixel, transparent identity wrappers, keyboard, bounds and fallback checks remain intact. Its synthetic stripe pixel test passes in both themes.

New chat external-backdrop pixel test: average adjacent-row edge difference approximately .26 blurred vs 10.67 with backdrop disabled, proving the panel samples the actual outside surface rather than merely reporting a filter string. Desktop/mobile bounds tested at 320, 390, 768 and 1440 px in light/dark; account menu existing tests cover 320–1568 px.

## Audio

See `SUBTLE_UI_AUDIO.md`: fifteen liquid action families with stable per-control micro-variation, no original oscillator ticks. Trusted clicks only, no autoplay; existing persisted mute and confirmed-participation semantics preserved. Settings copy now explains action-specific water/bubble sounds.

## Tests

Production frontend build PASS. Eleven Playwright suites PASS:

1. ui_sound
2. liquid_context_refinement
3. account_glass_material
4. buddy_chat_discovery
5. welcome_refinements
6. character_settings
7. mobile_navigation
8. activity_morph
9. activity_brief
10. settings_scrollspy
11. typography_account

Additional dashboard_hero_geometry PASS (48 fixture combinations; no hero layout regression).

No real student/API/AI writes; no new dependency. Local Chromium, real offline audio rendering and synthetic screenshots only, not hosted/Safari/physical-speaker verification.
