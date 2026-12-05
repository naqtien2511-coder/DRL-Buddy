# Non-dashboard workspaces — stationery redesign

## Scope

A dedicated visual-only pass for Crawler, Ingest, Warehouse/list/details, Schedule,
Pathway, Criteria, ML, Account and Settings. The dashboard, sidebar, account dock,
glass dropdown, Buddy launcher/chat, scoring, authentication and API contracts are
not redesigned by this change.

`App.jsx` adds `.workspace-page` only on non-dashboard page roots.
`workspace-stationery.css` is loaded last and scoped to those roots. Shared
`PageHeader` and `SummaryStats` keep their existing APIs and gain decorative local
SVG artwork. `SummaryStats` accepts an optional `sticker` key and retains its
existing Lucide fallback. Existing BannerScene vignettes/interactive whales remain.

## Visual system

- Opaque white / deep-slate reading cards; existing sticky/glass material is not
  replaced with transparent reading surfaces.
- Room-specific tinted banners, original hand-drawn stationery illustrations,
  two decorative tide curves, consistent rounded-square icon tiles.
- Consistent title, label/value, section heading, field, disclosure and empty-state
  hierarchy. Desktop statistic labels are 14px bold; compact captions use 12.5px.
- Dark/light ink tokens, explicit focus rings, 44px main controls, tabular numbers.
- Forms retain explicit submit. No new autosave, training, crawler or AI calls.
- Short phones retain compact headers, hidden stat illustrations, tool disclosures,
  hidden top warehouse pagination and existing fixed-nav clearance. The Schedule
  add shortcut has a shorter mobile label with the full accessible name retained.
- Only finite control feedback is added. Existing UI motion setting and operating
  system reduced-motion behavior remain authoritative. No new looping animation.

## Regression verification

Production Vite build passes. 34 browser suites were exercised, covering:

- New `devtests/workspace_stationery_test.cjs`: nine rooms, light/dark, 320–1440px,
  original artwork, bold stat/form labels, caption floor, opaque cards, no horizontal
  overflow. Fixture-only Pathway/ML requests verify explicit submit, payloads,
  busy controls, result rendering, responsive tables and retained results on error.
- Section banners, mobile content/navigation, motion, settings scrollspy/wardrobe,
  account onboarding/security/tutorial, AI errors and account/crawler feedback.
- Activity detail/morph/reverse/blank-click/unsaved changes, readability/maps and
  above-fold brief; all dashboard suites; collection lifecycle; glass; toast queue;
  Buddy chat discovery and actual chat-close lifecycle.
- Latest final build rerun: workspace suite and 12 impacted mobile/banner/account/
  settings/collection/detail suites passed after the final caption adjustments.
- `NODE_PATH=/home/user/pwtest/node_modules node devtests/run_all.js` passes all
  extension suites. jsdom is a local QA dependency, not a product dependency.

Browser QA uses local Chromium. Mutations are blocked or intercepted with fixtures;
no real account edits, optimizer/training operations, sync or AI calls are performed
by the redesign test. Safari, real external authentication and Render deployment
are not verified. No new Python/backend changes; Python suites were not rerun.

## Rollback

This redesign is published as one separate commit. Revert that commit on the public
repository to restore the previous workspace appearance without reverting earlier
dashboard, toast or collection work. Do not reset or clean the private source tree.
Removing just the final CSS import is a useful visual diagnosis, but a full commit
revert also restores the preceding shared-header artwork and compact-label markup.
