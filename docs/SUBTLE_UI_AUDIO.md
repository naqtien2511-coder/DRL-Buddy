# Contextual liquid UI audio

Replaces the first electronic tick/downward sine sweep pass after user feedback. Chosen direction: water and soft bubbles, with different sounds appropriate to each action.

## Palette and coverage

`uiSound.js` contains fifteen locally synthesized interaction gestures: tap, navigation, open, close, toggle-on, toggle-off, selection, back, next, save, send, refresh, delete, participation water and draining water. There are no downloads, external sound libraries or sustained UI notification notes. Short damped cavity resonances, rounded attacks and low-passed aerated flow replace the original oscillator ticks. After further user feedback, navigation alone uses a single 55 ms low, quiet touch (.050 source gain, zero flow, no rising bubble sequence).

`uiSoundIntent.js` resolves explicit annotations, native switches/disclosures, navigation, accessible labels and icon semantics, then a soft generic fallback. `useUiSounds` delegates across all buttons, button roles, menu buttons, links, tabs, switches, native checkboxes/radios and summaries. Each control has a stable, locally hashed small pitch/turbulence variation, so different sidebar items and same-family controls do not all sound identical. No label or hash leaves the browser. The hash is a timbre seed, not a unique identity or persistent record.

- Opening bubbles rise; closing bubbles settle. On/off and previous/next use paired but different gestures.
- Save is a quiet liquid action cue, not an assertion that persistence succeeded. Send, refresh and delete have their own gestures. Disabled controls remain silent.
- Activity participation suppresses the generic click cue. The initiating trusted gesture unlocks audio; successful POST triggers the entry/leave water sound alongside the visual wave. Failed POSTs do not play water. Detail-form unsaved checkbox is a switch cue, not a participation-success cue.
- Trusted pointer/touch/keyboard clicks only. No hover, typing, mount, synthetic-click, timer or unsolicited response sounds. Native checkbox preactivation and disclosure pre-toggle state are handled separately.
- Existing BubbleEntrance manual audio controls stay separate; its controls do not double-play generic audio. Its optional gesture-qualified autoplay now also requires the persisted sound opt-in, so default-off remains silent.

## Lifecycle and preferences

Master gain remains .12, with per-cue levels .050–.150: output peaks approximately .0060–.0180 full scale. Cues last .055–.460 seconds, end at zero, and are rate limited to one initiating sound per 65 ms, at most three active voices. The longer cue is only participation water. Actual perceived loudness depends on hardware/system volume.

Settings → Buddy → “Âm thanh thao tác” is **disabled by default** (only literal `uiSound:true` opts in) and persisted in this browser via `drl_settings.uiSound`. Its switch is silent. Muting stops/disconnects voices and closes the context immediately. Motion preferences preserve audio preferences; reduced motion disables the visual wave but not an independently enabled confirmation cue.

Mute, hidden/pagehide or unmount invalidates the original gesture's context ticket, cancelling pending POST audio even after returning. Unsupported/rejected audio never blocks navigation or saving. No asynchronous attempt to create/unlock a context.

## Verification

Production build PASS. Updated `ui_sound_test.cjs` checks gesture-only playback, no oscillator tick nodes, keyboard, delayed successful water, failed-save silence, entry/leave differences, mute persistence, motion independence, hidden/mute pending cancellation, missing/rejected audio, and all fifteen real OfflineAudioContext waveforms (quiet, nonempty, silent tails).

`liquid_context_refinement_test.cjs` checks actual per-action buffer durations for menu open/close, navigation, switch on/off, chat scope/prompt, send, delete, expansion/collapse and native checkboxes; also semantic classification and distinct stable navigation seeds. Other passing UI suites are recorded in `LIGHT_GLASS_CONTEXT_AUDIO.md`.

All API tests use fixtures only. Browser graph/waveform checks are not a physical-speaker listening test; no hosted/Safari/device playback claim and no real student writes.
