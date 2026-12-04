# Section banner identities

Presentation-only update, baseline `00be38e` (tag `ui-before-section-banners-20261130`).

The nine overview headers now have explicit PageHeader variants, unique light and
 dark palettes, and original local SVG vignettes. They use the existing interactive
whale rather than a third-party character or remotely hosted illustration.

| Variant | Scene |
| --- | --- |
| warehouse | Event cards in a mint archive tray |
| crawler | Sky-blue radar and incoming signal |
| ingest | Lavender source document transformed into a structured card |
| schedule | Cream-orange calendar and clock |
| pathway | Green route with milestones and a destination flag |
| criteria | Indigo-violet library, open rulebook and checklist seal; ambient glow and subtle dots |
| ml | Periwinkle graph board and data note |
| settings | Teal control desk with sliders |
| account | Rose identity badge and privacy shield |

The Dashboard retains its unique existing ocean-wave greeting, projected-score
ring, actions and statistics. Decorative charts/checkmarks in the other banners
are illustrations, not real measurements, verification or security guarantees.

- Component: `frontend/src/components/BannerScene.jsx`
- Shared layout: `frontend/src/components/PageHeader.jsx`
- Styles: `frontend/src/section-banners.css`
- Tests: `devtests/section_banners_test.cjs` (Playwright Core + Chromium)
- No backend/data changes or new dependencies.
- Mobile shows a compact vignette above the title; subtitles are not truncated.
- Respects OS reduced-motion and Settings animation switch.

Rollback: revert the isolated section-banner commit, push main and let Render
redeploy. Reverting does not remove the prior light-background or motion commits.
Keep the authoritative source in sync with reverted files before future exports.

## Shared typography template

All nine section headers now use the rulebook-approved hierarchy: pill eyebrow,
icon and title on one row, then a full 15px description. Desktop titles are 30px,
with responsive 28/26px sizing. Dark titles fade from white toward each room's
accent, descriptions use #E2E8F0; light descriptions use #334155. Dot texture and
static ambient glow are shared, but room palettes/costumes/animations stay unique.
The special Dashboard greeting/forecast/actions are intentionally unchanged.
