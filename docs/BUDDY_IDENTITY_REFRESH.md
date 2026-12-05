# Buddy identity, login and account refresh

Separate follow-up to c47e8a8. UI-only; no schema, scoring, server auth, extension,
API endpoint or stored-data changes. No new dependencies or external artwork.

## Requested changes

- **Joined activities become green:** both themes use a whole-card green surface,
  matching border, edge, score/category accents and title. Unjoining restores the
  literal category colors. Participation labels and finite wave feedback remain;
  failure rolls back honestly. This supersedes the previous purple-edge decision.
- **Quick start:** three small launch cards, role icons, quiet step numbers, next
  incomplete step emphasis, separate action row and a compact real progress meter.
  The three short titles remain single-line at tested 320–1568px widths. A step is
  complete only from real auth, successful sync metadata or saved target evidence.
  The shared-server-data disclosure remains visible.
- **Focused login page:** inspired by the reference's focus and clear hierarchy,
  but drawn in Buddy's own ocean/sea-glass palette, whale artwork, target/data tags
  and friendly Vietnamese copy. Light/dark and single-column mobile layouts.
  No copied third-party logos/artwork except the existing Google sign-in mark.
  Guest dock and dashboard login action open this page; Account has launch links.
- The login/register forms reuse **AuthCard and the existing endpoints**. The local
  form is immediately visible. Proper labels, username/name/email/password
  autocomplete, semantic submit/Enter, busy guards, errors and success feedback
  remain. Google appears only when configured on the dedicated page. There are no
  fake Facebook/Apple buttons and no fabricated password-reset function. Recovery
  guidance remains available. Explicit guest access to profile/JSON remains.
- Back/Escape returns to the originating section and restores focus to its entry
  control. Successful auth refreshes the real session then opens Account. Existing
  signed-in account security, Google linking, password and deletion panels remain.
  The account tutorial retains its embedded auth demonstration and focus trap.
- **Account is data-first:** student profile/target and HCMUS JSON appear before
  sign-in/security in DOM order, mobile order and shortcut order. Reordered section
  spy retains explicit choices and correctly tracks the lower security section.
  The profile is not stretched into a tall empty panel to match the initially open
  first-import guide. Phone shortcuts wrap within a three-column rail; duplicate
  preambles are omitted so the profile begins above the 320×568 fold.
- **Activity details:** the whole detail scene (Back + card) is centered vertically
  in the desktop viewport. Short content moves down into the user's reading area;
  longer/default examples still fit at 1280×720. Facts, source, registration, map,
  Save and footer remain reachable. Expanded/exceptional content grows naturally,
  and mobile keeps ordinary page scrolling. No clipped-overflow centering trick.

## Implementation boundaries

`buddy-identity.css` is scoped to the relevant new page/components and imported
last. `Login.jsx` owns the focused page shell, while AuthCard still owns all auth
requests. Account keeps its original data-loading, retry, explicit save/import,
1.5-second sync highlight and truthful shared-data semantics. No automatic profile
save or pretend per-account isolation was introduced.

## QA

Production Vite build passed. **37 Chromium browser suites passed**:

account_crawler_feedback, account_glass_material, account_onboarding,
account_security_motion, account_tutorial, activity_blank_exit, activity_brief,
activity_morph, activity_readability_map, ai_error_feedback, auto_collection,
buddy_chat_discovery, buddy_identity, character_settings, collection_autodismiss,
collection_motion_catalog, collection_polish, compact_reading, dashboard_alignment,
dashboard_bento, dashboard_personality, dashboard_quick_goal, dashboard_scan_hover,
dashboard_stickers, experience_refinements, final_polish, mobile_content,
mobile_navigation, motion_trial, overview_chat_exit, section_banners,
settings_scrollspy, soft_hierarchy, toast_notifications, typography_account,
welcome_refinements, workspace_stationery.

- New `buddy_identity_test.cjs`: login/register validation and payloads, delayed
  busy/error/retry/success, Enter submit, Google availability, no unsupported
  providers, focus return, real-data disclosures, data-before-security, responsive
  no-overflow and checklist readability. All auth writes are intercepted; the
  existing automatic crawler bootstrap is also intercepted, never executed.
- Updated compact regression checks actual green card backgrounds plus the edge,
  join/leave/hover/failure/reduced motion, motion cleanup and source preservation.
- Detail regression now also measures the **whole scene's vertical center**, in
  addition to strict no-page-scroll and visible Save/footer/facts/registration.
- Existing tests were updated only for requested navigation, changed ordering,
  data-first mobile content and the new green state. Existing authentication,
  security, sync, source, map, unsaved/save, tutorial and motion checks remain.
- `auto_collection` had a transient notice-detachment timeout during four-way
  parallel QA. It passed on its isolated rerun; no production changes for that.
- **One pre-existing failure remains:** `floating_glass_test.cjs` expects translucent
  warehouse pagination, but the prior stationery stylesheet makes it opaque. The
  same exact assertion was reproduced against an independently built c47e8a8
  baseline. This refresh does not touch pagination. Do not describe all 38 suites
  as passing.
- Screenshots inspected for login, checklist, green activity and reordered account
  in both themes, plus mobile and centered detail.
- No real accounts, student records, sync, crawl or AI calls were mutated in tests.
  Hosted deployment, Safari and live external authentication remain unverified.

Rollback: revert this one UI follow-up commit; do not reset the private source.

## Subsequent finishing pass

`LOGIN_FINISHING.md` documents the latest user-requested refinements. In particular,
the initial always-visible local form is now collapsed **when Google is configured**,
Google is the first action, and login has finite enter/exit transitions. Without
Google the local form remains visible. The account overview/workspace has another
visual refresh, and quick-start secondary copy is brighter in dark mode. The new
pass has 38 passing browser suites and the same known pagination-glass failure.
