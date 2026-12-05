# Ocean motion trial — reversible UI-only change

Baseline: `2630933`, tagged `ui-before-motion-trial-20261130`.

- Unified 150/240/280 ms motion tokens, maximum 65 ms section stagger.
- Shared hero greeting, clickable-card lift (fine pointers only), button press,
  focus feedback, disclosure entrance and toast feedback.
- Originally this trial removed the startup bubble entrance. A later explicit
  user request restores it as a once-per-tab, nonblocking 3.2s scene, with Skip,
  Escape and optional browser-permitted audio. See `WELCOME_REFINEMENTS.md`.
- Existing theme transition and interactive mascot remain available.
- No new dependencies, backend or database changes. Audio respects browser
  activation requirements; a first visit exposes an explicit sound button.
- Existing Settings animation switch disables motion. OS reduced-motion takes
  priority, including legacy CSS animations. Content is never scroll-gated.

## Roll back

Find this isolated commit with `git log --oneline --grep='Trial unified ocean motion'`.
Revert that commit with `git revert <actual-trial-commit>` and push main.
Do not reset/force-push main: revert preserves subsequent work and data.
If further fixes to this trial are committed, revert those first, newest first.
After reverting in the public clone, copy the reverted files into the authoritative
working source too, so a later export does not reintroduce the trial.
Render still needs to deploy the revert. No database restoration is needed.

For an immediate personal preference (not a full visual rollback), switch off
animations in Settings. This preserves the rest of the trial's visual styling.
