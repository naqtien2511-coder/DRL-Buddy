# Guided account workspace and personal character studio

## Account redesign
- Keep Buddy's original ocean/stationery identity and the shared section banner. No Duolingo art, logo, colors or character assets were copied.
- A mission card exposes exactly one next action, based on actual dashboard evidence: student ID + semester, successful JSON import count, then an explicitly saved valid target. It does not mark a step complete from the default form value or a local checkbox.
- CTA navigates to the real profile/import surface; target-setting focuses and reveals the actual target input. Existing shortcuts, deep links, scrollspy and import guidance remain.
- Student profile and HCMUS sync remain before account security. Account summary is moved below the two work surfaces; optional character creation is separate from academic setup.
- Mobile shows the single next action rather than another large hero/list, preserving the beginning of the profile in the 320×568 viewport. The shared-data disclosure remains visible.

## Skeleton correction
The loading profile is the real `ProfileCard` markup with a loading modifier, not an unrelated narrow `.card` with a fixed-width placeholder. It uses the same grid item, card padding/border, field rows, goal panel, controls and footer dimensions. Loading controls are inert, inaccessible to keyboard input and cannot submit. Content becomes real only after data arrives; the outer dimensions do not jump.

## Character creator
- Original inline vector human and whale art. Human editor: 8 skin tones; 6 hairstyles; 6 hair colors; 3 eye expressions; 3 smiles; 3 outfits; 6 clothing colors; 5 accessories; 5 backgrounds. Whale: 5 colors, 3 patterns, shared expressions/backgrounds and 5 accessories.
- Live preview, independent remembered human/whale options in the recipe, randomize and revert-to-saved draft. No network write on choice, category change, randomize or editor open.
- Open directly from the mission portrait or the optional character studio card. Native modal handles focus containment/background inertness; explicit Escape/cancel handling confirms discarding dirty changes. Return focus to the actual initiating button. Background scroll is restored after closing/unmount.
- Explicit save only; pending lock prevents double saves/closing during a write. Failures preserve the draft for retry. Refresh protection when dirty. Motion-off and OS reduced-motion respected.
- Guest can preview but not save; login is required. The UI explicitly warns that a guest preview resets when opening login, rather than pretending it is already stored.
- Saved character immediately updates mission portrait, studio card, account dropdown identity and top-right account chip. Existing Google photo/initial fallback remains until a custom character has actually been saved.

## Server storage and ownership
- Additive, idempotent SQLite migration adds `users.avatar_config` without recreating users, touching passwords or invalidating sessions.
- `PUT /api/v1/auth/character` accepts a version-1 finite recipe and returns the updated public user envelope. Ownership is derived only from the existing authenticated session; no client-supplied user ID is accepted.
- Only allowlisted choice IDs are stored. No uploads, arbitrary URLs, custom SVG/HTML/CSS or executable markup. Unknown fields, unsupported versions, malformed or out-of-range values are rejected without overwriting a previously saved character. Public serialization exposes `character`, not the raw DB column.
- Recipe is returned by `/auth/me` and other existing public user serialization, so another authenticated device/session sees the same saved character. User A cannot update User B through this endpoint.
- Existing profile/name changes and Google-linking do not replace the recipe. Academic/student data remains shared as disclosed; personal characters do not imply academic-data isolation.
- Production `backend.start` already invokes `init_auth`, so startup runs the additive migration. Both backend and frontend must be updated together. Existing hosting persistence limits still apply: the free Render demo uses an ephemeral filesystem and may reset on redeploy; durable storage is needed for long-term account retention (see `docs/DEPLOY.md`). No hosted deployment or physical cross-device verification is claimed.

## Validation
- Production frontend build PASS (existing >500kB bundle advisory; ~524kB JS uncompressed).
- 46 browser suites: initial 43 PASS; compact-mobile layout corrected, motion test now waits for the loaded rather than skeleton form; both reruns PASS. Aggregate after reruns: 45/46 PASS. Sole remaining pre-existing pagination-transparency assertion in `floating_glass_test.cjs` is unchanged.
- New `account_character_test.cjs`: exact loading/loaded card width+height, equal left/right widths, inert loading, next real action, live human/whale previews/no autosave, dirty close cancel, failed-save retry, single-flight save, toolbar/reload recipe, preserved human choices after whale switch, light/dark 320–1440, native dialog focus/scroll/Escape, guest cannot save, no unintended writes/runtime errors.
- `tests/test_account_character.py`: isolated temporary SQLite persistence across a fresh session, account isolation, expired/unauthenticated session rejection, forged account IDs/unsafe values/unknown versions rejected, all finite choices accepted, frontend/server catalog parity, additive migration repeated safely with password/session preserved, corrupt stored recipe falls back safely. 14 tests PASS.
- Related backend auth/Google config/target/import tests also PASS: 34 tests total including the above.
- Screenshots inspected in desktop/mobile light/dark. `Buddy-account-character.webm` shows the actual local UI using synthetic fixtures only; no live accounts/student data/crawler writes were performed.
