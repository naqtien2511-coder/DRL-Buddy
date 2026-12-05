# Reversible collection/banner and tutorial popover trial

## Presentation changes

- The collection banner, Hero and semester overview use the same max-width/padded Dashboard parent. The existing desktop offset is applied once to that shared parent rather than separately to a sibling banner.
- Student-facing copy distinguishes completed sources, newly saved records/activities and committed inventory. It does not display filtered counts as saved totals.
- A small SVG whale travels with the native progress bar. Completion waves its fin, then pops away once. A deliberate close collapses/fades the notice over 280ms and reclaims its space. Nothing closes the running job automatically.
- Animation respects `data-buddy-motion` and OS reduced motion. No new animation dependency or autoplay sound.
- Replace the bottom tutorial dock with a 370px popover (viewport-limited on narrow screens), a directional arrow and a 16px gap from the padded spotlight.
- Prefer below the top-right login control and right of central/left-side targets; flip and clamp to viewport bounds. Oversized targets may have a clipped visible spotlight above the controls on narrow/short screens. If a target is temporarily missing, controls remain available in a centered fallback.
- Preserve opt-in/replay, Skip/Previous/Next/Finish, arrow keys/Escape, focus trapping/return, signed-in and unavailable-Google paths. Underlying forms remain inert during the view-only guide.

## Checks

- Vite production build, 24 Node tests passed.
- 14 browser suites passed, including the new collection motion/catalog suite and existing collection, tutorial, Account, activity detail/map/morph, mobile navigation/content, scrollspy and security regressions.
- Banner edges asserted against both Hero and summary at 320, 390, 768, 1024, 1366, 1568px, light/dark.
- New motion suite exercises progress position, farewell/pop, animated close, motion off and reduced motion, plus catalog labels and URL fallback. Browser writes are mocked/blocked.
- Full Python-suite caveat is recorded in `CRAWLER_SOURCE_CATALOG.md`; do not claim all Python tests pass.

## Rollback

This presentation trial is committed separately from the crawler source/timeout correction. Use `git revert <presentation-commit>` on public main to undo it without resetting history or undoing the crawler correction. No force-push, DB migration or source-data deletion is needed.
