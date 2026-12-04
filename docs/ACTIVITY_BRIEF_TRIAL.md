# Activity detail — compact brief trial

Baseline: `1bb0a15`. UI-only change; no database migration, score calculation,
source fetching, registration destination or maintenance behavior change.

- Full, unclipped event title and source organizer in a compact accented header.
- Four colored fact tiles: time (including end time if known), deadline,
  location/campus with full-address disclosure, and explicitly provisional score.
- Wider desktop canvas and source-preserving highlighted excerpts. Short default
  previews are labeled as excerpts, not newly generated claims. The complete saved
  source remains in a native modal dialog (Escape, close button, focus restoration).
- All available summary categories are discoverable; additional items are counted.
- Side-by-side editing fields, note, participation checkbox and Save. The existing
  save request payload is unchanged. Registration remains a real external link.
- Desktop tested at 1366×768, 1440×900, 1568×787 with a two-line-capable title and
  both simple and audience/notice fixtures; all main facts, Save and registration
  visible on opening without page scrolling. Natural page growth is intentional
  for unusually long titles/addresses, extra dates, browser zoom and mobile.
  No global overflow hiding, fixed-height text clipping or transform scaling.
- Mobile stacks content naturally instead of making text illegibly small.
- Light/dark palettes and motion preferences are preserved.

Checks: `devtests/activity_brief_test.cjs`, existing Account/Crawler regression,
JS marker tests and focused activity-overview/registration/participation tests.
All test writes are mocked. Screenshot fixtures contain no user data.

## Rollback

Find the isolated commit via `git log --oneline --grep='Trial compact activity brief'`.
Use `git revert <that-commit>` and push; never reset or force-push main. Copy the
reverted files back into the authoritative working source before future exports.
Render must deploy the revert separately. No data restoration is required.
