# More transparent Warehouse filter dock

Only the filter shell shown by the user is changed. Effective overriding rules were in `experience-refinements.css`, not the older shared glass layer. Light tint alpha is now .44 (was .88), Dark .40 (was .80), retaining real 20px backdrop blur. Removed heavy outside shadow in favor of a quiet inset rim. Inputs, labels, buttons, reading cards, layout and sticky positioning remain unchanged.

Solid fallback without backdrop support; opaque/no-blur fallback for reduced transparency or increased contrast; system colors in forced-colors mode. Specificity covers both theme overrides. Other search panels/toasts/toolbar are not retinted.

Validation: production build PASS; new warehouse_filter_transparency browser test PASS in Light/Dark320–1440, actual pixel changes from underlying backgrounds, opaque search input, sticky16px, reduced-transparency fallback and working search (mocked API). activity_brief and overview_tools_video regressions PASS. No real writes/auth/AI calls. Screenshots: `/home/user/previews/Buddy-warehouse-filter-light.png` and `Buddy-warehouse-filter-dark.png`.
