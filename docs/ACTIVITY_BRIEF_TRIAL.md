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

## Selected-card morph follow-up

Baseline for this isolated follow-up: `4d24244` (the approved compact brief).

- Native same-document View Transitions share exactly one selected card surface,
  title and score. The card expands over 520 ms; return contracts over 450 ms.
  Unrelated list cards do not get shared names. Brief content fades in without
  delaying network requests. No new dependencies or data writes.
- The React update, focus and scroll restoration occur before capturing the new
  state. List scroll, current page and existing filter state are retained.
- A noninteractive, aria-hidden geometric shell is the fallback when the API is
  unavailable. OS reduced-motion or Settings motion-off bypasses both versions.
- Re-entry is single-flight. Escape, resizing, preference changes and navigating
  away skip/cancel the transient effect and clean up names, shells and locks.
- Existing details, full-source dialog, registration links and Save are unchanged.
- Regression: `devtests/activity_morph_test.cjs` plus the compact-brief and existing
  Account/Crawler UI suites. Test activity writes are intercepted (zero writes
  expected for navigation). Native ready/finished and shared names are verified.

Rollback only this animation via `git log --oneline --grep='Morph selected activity'`
and `git revert <that-commit>`. This keeps the compact brief redesign intact.
Synchronize reverted files back to the authoritative source before exporting.

## Header registration action refinement

Move the external registration link from the footer into the header, below the
page eyebrow and beside the full title. Save remains inside the personal form;
the footer now contains only source/verification attribution. On mobile the same
single registration link stacks below the title at full width. Its URL, new-tab
behavior and security attributes are unchanged. Desktop fit (including the
1366×768 fixture), long title wrapping and the shared-element morph are retested.

## Blank-background exit

A primary click that starts and ends in the main page's blank background returns
to the list through the existing reverse morph. The main backdrop has real
full-viewport height, not just a decorative fixed background. Inside-card clicks,
interactive controls, dialogs, selection/drag gestures and sidebar/account toolbar
navigation are excluded. The explicit Back button remains available for keyboard
and assistive technology users.

Back and blank exit both ask before discarding changed label/status/note/done
fields. A native dialog defaults to continuing edits and supports Escape. Pending
saves block exit; successful saves update the comparison baseline. No draft is
auto-saved and a discard performs no write. Tests live in
`devtests/activity_blank_exit_test.cjs` (all writes mocked).
