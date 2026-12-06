# Follow-up: keep the Overview header geometry stable

## Cause missed in the previous change

The hero already rendered independently of data and retained DOM identity, but still changed layout after API resolution:

1. Its description changed from the short generic welcome to a longer completion-count sentence. Extra wrapping increased hero height and moved its text, buttons and mascot.
2. A desktop CSS rule applied 22px block padding only in `data-setup="collapsed"`. Arriving setup data could switch to `complete`, restoring a different padding. Expanding/collapsing Quick Start could likewise change the header.

## Fix

- Hero description is always “Bắt đầu với một hoạt động phù hợp lịch học của bạn.” Completion counts remain live in the data panels below, not the banner.
- Removed the completion-count prop from `DashboardHero` and its caller.
- The compact 22px desktop padding applies to all setup states, from first render onward. Responsive padding still adapts to viewport; only the data/state dependency was removed.
- No fixed height, clipped text or forced line clamp was introduced. Existing greeting/name, animation/replay, accessibility and CTA behavior remain.
- Gaps and folding for content BELOW the header are preserved. An initial removal of compact padding made the existing whole-overview-at-900px test fail by a few pixels; applying compact padding uniformly fixed both geometry and fold visibility without weakening the assertion.

## QA

- New `dashboard_hero_geometry_test.cjs` reproduced the pre-fix count-driven copy change.
- Regression gates API responses and compares banner, greeting, description, CTA row, both buttons and mascot x/y/width/height before data, after data, after a later inventory refresh and after folding/restoring Quick Start (where available), with 0.5px tolerance. DOM identity and no overflow are also checked.
- 48 combinations PASS: light/dark × 320/390/640/768/1024/1280/1440/1568px × partial data, saved-collapsed→complete, expanded→complete. Counts include a long numeric stress fixture. API fixtures are synthetic and all mutations are blocked.
- Frontend production build PASS, with existing bundle-size warning.
- Six relevant browser suites passed: geometry, instant hero/readability, collection smooth fold, mobile content, dashboard personality, welcome refinements.
- No backend/database/authentication changes, real student writes, hosted deployment or physical-device validation.
