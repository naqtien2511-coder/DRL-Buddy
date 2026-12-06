> **Superseded / intent corrected:** the user meant the outer top gap from the viewport, not the copy inside the banner. That copy change has been reverted. See `WORKSPACE_TOP_ALIGNMENT.md` for the actual shared-shell correction.

# Crawler banner aligned with OSA

At the same desktop viewport, the outer crawler and OSA banner frames were already the same height (206px). The visible discrepancy came from vertically centering the crawler's shorter, one-line subtitle block: its eyebrow and title sat approximately half a line lower than OSA's two-line copy.

Only the desktop crawler copy now uses `align-self:flex-start`, anchoring it to the existing shared top padding. The eyebrow/title match OSA's position, while the frame, illustration, palette and original text remain unchanged. No hardcoded height reduction, clipping, negative offsets, OSA changes or mobile layout changes.

Validation: production build PASS; `crawler_banner_alignment_test.cjs` PASS in Light/Dark at 320–1568px, measuring matching desktop eyebrow/title insets and frame heights at wide sizes, no clipped text or horizontal overflow. `instant_hero_readability` and `collection_smooth_fold` PASS. APIs intercepted for the new comparison test; no real writes. Screenshots: `/home/user/previews/Buddy-crawler-banner-dark.png` and Light/OSA counterparts.
