# Softer labels, tinted slate and floating chat separation

UI-only refinement after the Jakarta/account and welcome animation changes.
No provider/model/key, backend, database, authentication, source article or
participation mutation changes. Startup bubbles/audio and opt-in tutorial kept.

## Changes

- Dashboard stat labels use their real sentence-case source strings (Hoạt động,
  Đã tham gia, Đã xác minh, Bài đăng, Tiêu chí, Tiết TKB), **13px/500/1.5**, normal
  tracking, no uppercase transformation. Other shared summary labels follow
  13px; 12.5px minimum for the most constrained existing 320px summary grid.
- Only dashboard's top classification eyebrow retains its small uppercase
  treatment. Forecast label, dashboard section heading, forecast title/badge
  and chat introductory eyebrow use sentence case. CTA button styling and
  acronyms such as ĐRL/TKB are not forced lowercase.
- Explicit shared roles in typography.css:
  - Light description #475569, caption #64748B.
  - Dark description #CBD5E1, caption #94A3B8.
  - Notes 12.5px/1.5; card descriptions 14px/1.6; chat descriptions/privacy
    13.5–14px/1.6. Main hero remains 15px desktop / 14px mobile with its existing
    12px/16px vertical spacing and now follows the description color role.
- Chat bubbles/input now **14px/1.6** (supersedes earlier 14.5px/1.55), genuine
  paragraph spacing stays 10px, safe React text + bold/source link behavior
  unchanged. Dark bubble text remains #F1F5F9.
- Light chat scope cards and privacy notice: pure white, 1px #E2E8F0 border;
  hover stays white and highlights the border. Pastel icon accents retained.
  Dark equivalents remain dark #101E30/#2A4057 rather than white rectangles.
- Floating panel uses stronger multi-layer shadows, including leftward shadow
  to separate it from dashboard annotations. Remains a nonmodal floating widget;
  content beneath may be covered, but opening does not resize/reflow dashboard.
  No dimming overlay or forced route change.

## Verification

- Production build PASS.
- **30 Node tests PASS**, **52 targeted Python tests PASS**.
- All **23 browser suites PASS**, including new `soft_hierarchy_test.cjs`:
  exact displayed casing/type/role colors, privacy/scope 13.5px, >=4.5 contrast
  for sampled description/caption surfaces, white cards including hover, dark
  surfaces, three-layer shadow, no dashboard reflow, 320px scroll reachability,
  composer bounds, safe 14px chat and preserved 10px paragraphs.
- Exact-style typography/welcome assertions updated for this user-requested scale.
- Existing suites still cover native Web Audio activation/cleanup, intro replay,
  account/menu/auth behavior, sources/maps, collection, tutorial, scrollspy,
  typography font files, chat/provider errors, mobile layouts and reduced motion.
- All writes/providers mocked; no real AI/key/payment call. Full Python suite
  not rerun for this UI patch; 7 known baseline core failures remain unaddressed.
- Reviewed screenshots `/home/user/pwtest/soft-hierarchy-{start,chat}-{light,dark}.png`.
  Synthetic account/test data, no private production screenshot export.

## Workspace housekeeping (not exported as product changes)

The workspace warning was about session artifact size, not Render hosting.
Removed 301 old generated screenshot/raw-frame paths under pwtest and tutorials,
freeing approximately **76.4 MiB**. Recent presented screenshots, completed GIFs,
source, private working changes, data and uploads were kept. No git reset/clean.
After rerunning all suites, an approximate walk with documented snapshot
exclusions counted **2652 files / 68.8 MiB**, before this small doc/commit addition;
platform's quota display may update on its next snapshot. This is an estimate,
not confirmation of the platform snapshot result. Detailed cleanup log remains
at `/home/user/pwtest/generated-artifact-cleanup.txt`.

## Rollback

Publish this visual trial as a dedicated commit; use `git revert <commit>` if the
new hierarchy is disliked. It does not remove the previous separately committed
welcome bubbles/audio or friendly account greeting. Never reset/force-push the
public repository or reset the authoritative private dirty source.
