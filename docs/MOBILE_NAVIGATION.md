# Mobile navigation repair

Baseline: `7337106`. The desktop sidebar was hidden below 1024px without a
replacement, leaving mobile users unable to reach Dashboard from Account.

- Under 1024px, a persistent bottom bar provides **Trang chủ**, **Hoạt động**,
  **Lịch học**, **Tài khoản**, and **Thêm**. Home always opens Dashboard and
  scrolls to the top, even after visiting Account or an activity detail.
- More is a native modal bottom sheet with all ten sections and the tutorial
  entry. It closes after selection, on Escape, close, outside tap, or resizing
  into desktop. Focus is contained while open and restored to More on close.
- Tutorial is now **Thêm → Hướng dẫn bắt đầu** on mobile/tablet, removing the
  floating help control that would overlap the bottom bar. Desktop entry remains
  at the foot of the sidebar.
- Sidebar and mobile menu share `navigationItems.mjs` to keep route names aligned.
- Active page state, readable labels and >=44px targets; light/dark styles and
  reduced-motion preference. Reserved page-bottom space and safe-area insets keep
  final controls, including activity Save, clear of the bar. Small-height sheet
  content scrolls rather than disappearing offscreen.
- Uses existing App navigation only. No page reload, auth or data writes, new
  dependencies, account changes or new backend endpoints.

Regression: `devtests/mobile_navigation_test.cjs` covers home from Account,
Schedule and activity detail, all menu routes, selected states, focus/keyboard,
Escape/backdrop/tutorial, 320–1023px themes, desktop resize and zero writes.
Existing tutorial, brief/morph and Account/Settings scrollspy suites also run.

Rollback: locate `Fix mobile navigation` with `git log --oneline --grep`, then
`git revert <that-commit>`; never reset/force-push. Sync reverted source files
back to the authoritative workspace before exporting. Deployment is separate.
