# First-drop overlay recovery and redesign

## Reproduced bug

`SyncCard` stops propagation of its drop event so its own handler can sync the file. The old page-wide App listener cleaned up drag depth/overlay only in the window bubble listener. Dropping over the card succeeded and showed a success toast, but never reached that cleanup. The visual layer remained on until another drop outside the card.

Before the fix, `sync_drop_recovery_test.cjs` reproduced exactly one successful mocked POST followed by `.drop-overlay.on` still present (expected 0, actual 1). The old overlay had `pointer-events:none`: this was a stale visual veil, not evidence of an actual main-thread/browser freeze.

## Event ownership

`useGlobalFileDrop` now owns all drag visual state. Capture-phase window listeners see a drop before a nested React handler can stop it. Every drop clears the session immediately, including an empty/protected DataTransfer. File default navigation is prevented; plain-text dragging is left alone.

The bubble listener still owns only the page-wide fallback import. SyncCard retains its local drop/picker/editor feedback and stops bubbling, so exactly one handler submits a file. There is no capture-phase import and thus no duplicate POST caused by two owners.

Cleanup also covers Escape during an active drag, external viewport leave, dragend, window blur/pagehide, hidden tab and hook teardown. Escape elsewhere does not suppress a later file drag. A 1.8-second dragover heartbeat expires external drag sessions that emit no terminal event. This timer only clears stale visuals; it never waits for, cancels or reports a sync result.

## Import lifecycle

`syncImport.js` shares one synchronous in-flight lock across the global drop, local drop, file picker and pasted text. Lock acquisition precedes `File.text()` as well as the POST. Duplicate attempts during reading or sending cannot create a second write. The lock always releases on invalid extension, unreadable/malformed JSON, schema rejection and network failure. It is not permanent deduplication: selecting the same file after completion still imports again.

Multiple files are explicitly rejected instead of silently discarding all but the first. Frontend extension validation is case-insensitive; backend schema validation remains authoritative. No new backend or DB behavior.

The full-screen drag affordance is removed on the FIRST drop, before file reading or network completion. A small noninteractive status notice shows only while a real import is pending; navigation remains usable. It does not fake success, lock scrolling, trap focus or cancel an in-flight request when Escape hides the drag prompt. Global success refreshes Account and opens its sync section; local success preserves its existing inline result and refresh callback.

## Visual redesign

`SyncDropOverlay.jsx` / `sync-drop-overlay.css`: rounded 464px card, JSON document illustration and download badge, mint/ice-white light material with a dark counterpart, clear single-file target, Schema 2 filename hint, Escape hint and short no-HCMUS-password reassurance. The existing account page privacy notice about shared server storage remains unchanged.

The drag layer never intercepts pointer events and never claims to be a modal. Reading/network progress is separate. Short finite entrance respects motion-off/reduced-motion. Reduced-transparency, higher-contrast and forced-colors fallbacks remain available. Layout checked at 320–1440px plus short 640×360 landscape without clipped card content.

## Verification

Production frontend build PASS (existing >500kB chunk advisory remains). Ten Playwright suites PASS:

- sync_drop_recovery
- account_onboarding
- account_security_motion
- typography_account
- dashboard_hero_geometry (48 geometry fixtures)
- ui_sound
- liquid_context_refinement
- account_glass_material
- mobile_navigation
- welcome_refinements

The new regression checks the originally failing first local drop; nested enters and stopped bubbling; global single POST; pending read/request duplicate suppression; navigation during pending sync; repeat file picker and pasted JSON; extension/parse/read/schema/network/multifile failures and recovery; Escape/blur/hidden/viewport-leave/dragend/stale/empty-drop cleanup; non-file drag defaults; focus/pointer behavior; light/dark responsive bounds and motion-off.

All APIs intercepted with synthetic fixtures; no real student/SQLite/crawler/AI mutations. File drags are DataTransfer/File simulations in Chromium, not a claim of manual OS drag or physical-device/Safari/hosted verification.
