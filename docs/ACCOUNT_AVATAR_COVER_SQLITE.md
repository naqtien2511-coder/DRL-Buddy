# Large personal avatar cover + SQLite persistence tooling

## Requested visual change

Removed the decorative interactive Buddy whale from the Account hero only. Personal whale recipes remain a supported creator choice; no mascot was removed from other pages or the chat launcher.

Replaced the 72px portrait/Buddy pair with an original landscape personal cover: desktop 300×184px (280px wide at tablet sizes), with a 196px SVG character; mobile full-width cover 150px tall with a 160px SVG character. Color follows the chosen avatar background. Pencil at top-right opens the existing creator. Portrait sits at the bottom of its clipped cover; all hairstyles including the bun fit at rest.

The hero portrait jumps up from below over 820ms, overshoots slightly, lands softly, then starts its greeting wave after 850ms. Entrance runs once per mount, not every time scrolling brings it back onscreen. Existing torso/arm continuity is retained. Reduced motion, UI motion-off, hidden/offscreen cleanup and missing SVG Web Animations API keep a visible static fallback. Creator preview keeps its existing gentle entrance; thumbnails stay static.

The three native hero navigation tiles and security jump remain. On phones the intro disclosure shares the title row, and the redundant section-01 heading is hidden while its security link remains available. This keeps the beginning of the profile card above the fixed navigation even at 320×568. Desktop profile fields remain below 600px in the synthetic 1440×900 fixture.

## SQLite

The application already stored account, avatar and academic records in one SQLite file. This change does not create a parallel store or reset existing records:

- `drl/storage.py`: initializes both schemas at an explicit/default path; local count-only diagnostics; integrity-checked, atomic, mode-0600 no-overwrite snapshot via SQLite Backup API, including committed WAL pages.
- `drl/auth.py`: optional DB path in auth initialization, keeping old callers/default behavior intact.
- Production entrypoint uses the same whole-app initializer.
- `scripts/manage_database.py init/status/backup`: administrator-only CLI, no database download HTTP endpoint.
- `compose.yaml`: local/VPS named volume at `/var/data`, localhost web binding; no paid cloud resources.
- Git/Docker excludes private databases and backup files. CI includes new storage and account-character regressions.
- Detailed schema/deployment/backup instructions: `docs/SQLITE_STORAGE.md`.

Academic records remain shared as before; avatars remain account-owned. Browser UI preferences, unsaved drafts and transient chat/job state are not newly persisted. Render free filesystem remains ephemeral; persistent storage requires a suitable volume/disk and backup policy. No live database was changed and no hosting resources were created.

## QA

- Frontend production build PASS; existing bundle-size warning remains.
- Eight affected browser suites PASS: `avatar_cover_entrance`, `account_companions` (updated cover assertions), `avatar_hero_login`, `section_banners`, `account_character`, `account_security_motion`, `mobile_content`, `liquid_polish`.
- New entrance regression verifies actual WAAPI keyframes/geometry, 820ms rise/overshoot/settle before 850ms greeting delay, cancellation leaves a static visible character, no extra whale, settings-off/OS reduce/missing SVG WAAPI, and no bun clipping at 320–1440px.
- Initial mobile profile-fold check caught excessive whitespace from the enlarged cover. Fixed compact title/disclosure and duplicate mobile heading rather than relaxing the assertion; mobile-content suite passed unchanged.
- Storage/avatar/auth/profile/sync subset: 39 tests PASS. Exact updated CI backend selection: 66 tests PASS (overlapping selections, not additive).
- New SQLite tests operate only on temporary databases, verify every application table across a new Python process, password/session/avatar recovery, safe snapshot with an open WAL writer, no uncommitted writes, no clobber and no accidentally created missing source DB.
- Compose YAML and mount/path validated; Docker runtime is not installed here, so container recreate/persistent cloud deployment was not exercised.
- Preview video uses a synthetic account, blocked mutations, no real login or student writes. No live deployment, Safari or physical-device verification claimed.
