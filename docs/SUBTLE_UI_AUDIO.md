# Subtle UI interaction audio

- Single delegated capture listener in `useUiSounds`, mounted once in App. Native trusted pointer/touch/keyboard clicks only; no hover, typing, mount, synthetic-click or timer playback. Skips disabled/inert controls, modified clicks, explicit sound opt-outs and the existing BubbleEntrance scene.
- Sidebar/mobile navigation: short two-tone soft tick; other buttons/links/disclosures: one quieter tick. Rate limited at 65 ms, max three active effects. All synthesis is local Web Audio, with a shared master gain of 0.12; no audio downloads or new dependencies.
- Activity list participation control unlocks audio in the initiating gesture, but makes no generic click sound. After the POST succeeds, plays a short water swish/plop alongside the enter/leave wave. Unmarking has a gentler drain cue. Failed POSTs remain silent. Detail-form checkbox and participated filter do not masquerade as a successful participation cue.
- Water cues use the original gesture's context/generation ticket; mute, hidden tab or teardown invalidates pending sounds, even after returning. Synthetic participation actions do not play success sounds. No attempt to unlock audio after an asynchronous save.
- Settings → Buddy → “Âm thanh thao tác” is on by default, persisted on this browser in `drl_settings.uiSound`. Muting closes the shared interaction AudioContext and disposes active nodes immediately; toggling motion preserves sound preference. The sound switch itself is silent.
- Motion and audio are independent: reduced motion / motion off suppresses the visual wave but still permits the enabled water confirmation. Existing explicit intro-bubble audio controls remain independent and do not double-play generic clicks.
- Hidden/pagehide/unmount stops and cleans audio. Unsupported, blocked or rejected Web Audio never blocks navigation or saving. No promise of identical playback level across devices; system volume also applies.

## Validation

Production frontend build PASS. Playwright: `ui_sound_test.cjs`, `welcome_refinements_test.cjs`, `activity_morph_test.cjs`, `character_settings_test.cjs`, `mobile_navigation_test.cjs`, `activity_brief_test.cjs` PASS.

New test uses mocked APIs only. Checks no autoplay, trusted and keyboard navigation, no synthetic-click sound, delayed success vs failure, separate entry/leave water, wave presence, persisted mute, motion independence, mute/hidden cancellation while POST pending, missing/rejected audio support. Real OfflineAudioContext render checks nonempty bounded quiet waveforms and silent tails: approximate peaks tap .0113, nav .0168, water .0204, drain .0140 (full scale = 1). Intro regression is explicitly isolated with interaction sounds disabled, retaining its existing twenty-oscillator and context cleanup assertions.

Native browser Web Audio and offline waveform checks are not a physical-speaker listening test. No hosted/Safari/device playback verification or real student writes performed.
