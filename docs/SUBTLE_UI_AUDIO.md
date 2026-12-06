# Entrance-only bubble audio

This policy supersedes the former contextual UI sound design.

- Only the initial welcome bubble animation may produce interface audio.
- All sidebar, button, participation, toggle, chat and other operation cues have been removed, not merely muted by default. Legacy `uiSound:true` cannot enable them.
- The participation wave remains visual.
- Settings has **Tiếng bong bóng chào mừng**, backed by independent `introSound`; it is enabled unless explicitly false.
- Automatic entrance audio is limited to one initial entry per tab session using `drl_buddy_intro_sound_entry_v1` and an in-memory guard. React StrictMode does not duplicate it.
- Browser activation restrictions are respected. The explicit bubble sound control is a fallback if the browser blocks automatic audio. Unavailable AudioContext and reduced motion degrade safely.
- Settings visual replay is automatically silent. Closing/unmounting releases audio resources.

Validation: `devtests/ui_sound_test.cjs` instruments native AudioContext and checks initial bubbles, StrictMode/cleanup, once-per-session behavior, silent interactions even with old opt-in, opt-out, reduced motion, unsupported audio and browser-gesture fallback. This does not claim physical-speaker listening tests.
