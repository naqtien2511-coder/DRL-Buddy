# Dashboard refinement: one text axis and a distinct Buddy visual language

Follow-up to `02f3562`. Published separately so the visual refinement can be reverted without removing the Bento layout, allocation validation or chat fix. This patch does not change stored student data or backend calculations.

## Original symbols, not reference-like silhouettes

The first cartoon pass was too close in visual concept to the supplied example. Both drawings have been replaced, rather than merely recolored:

- `buddy-tide-flame-v2`: a coral flame curling into a turquoise ocean wave with a small tail and sea-spark.
- `buddy-star-chart-v2`: a folded mint sea chart with a dotted route leading to a gold destination star, not an archery target.

They are original inline SVG paths with no imported icon package, emoji, stock image or external font. The unrelated functional navigation icons are unchanged.

## One criterion text axis

The actual detail indentation problem combined a legacy `margin-left` with the Bento layer's newer left padding. The footer also changed its offset independently on mobile.

`pages/dashboard-alignment.css` uses shared custom properties for card inset, fixed 36px icon and 12px gap. Title, meter, expanded paragraphs and footer caption all start at `card inset + 36px + 12px` (68px desktop and 64px mobile, including the outer content inset, before the border). Old detail/footer margins are explicitly cleared so offsets cannot accumulate. Both detail paragraphs use 13.5px/1.65 and remain selectable/readable; disclosure and Explore actions are unchanged.

## Quieter greeting and less persistent guest chrome

Light greeting gradient now uses closely related muted teal/slate colors (#245E67, #365E77, #4A5C79), replacing saturated blue/violet. Dark gradient and the finite reveal/motion-preference behavior remain unchanged.

Guest notice has 8px vertical padding and an accessible close control. Dismissal reclaims real layout space, restores focus to the semester overview heading without scrolling, and is remembered only in this tab via sessionStorage. Storage-disabled environments still permit local dismissal. Shared-server disclosure is initially shown; dismissing it does not hide account navigation or change authentication/data behavior.

## Verification

- Vite production build passed.
- 13 relevant browser suites passed, including the new alignment suite and existing Bento/personality/gradient/preferences, chat-exit, glass, typography, welcome, inventory, tutorial and activity/readability regressions.
- All 40 Node tests passed. No backend code changed; Python was not rerun for this frontend-only patch.
- New coverage measures the actual x coordinates of title, meter, both expanded paragraphs and footer caption: less than 1px variation at 320,390,768,1024,1440px in both themes. It also checks unclipped text, fixed icon width, new artwork identities, muted light palette, guest dismissal/space reclaim/focus, reload persistence and storage-error fallback.
- The new browser test blocks all mutations; screenshots use fixtures, not production inventory. The full Python baseline is not claimed fixed or rerun.

Reviewed screenshots: `dashboard-original-art-{light,dark}.png` (top section) and `dashboard-alignment-{light,dark}-{1440,390}.png` (expanded criterion) in `/home/user/pwtest`.
