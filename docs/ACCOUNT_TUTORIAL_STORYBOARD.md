# Account walkthrough — interactive guide + dark/light GIFs

Baseline: `9f73b1b`. The earlier standalone recording is now an **opt-in real
walkthrough**. It never auto-starts, never logs in for the user and does not add
new auth, data storage, subscriptions or third-party tour dependencies.

## Entry and controls

- Desktop: **Hướng dẫn bắt đầu** at the foot of the sidebar; replay starts at 1/4.
- Mobile/tablet: bottom navigation **Thêm → Hướng dẫn bắt đầu**. The menu
  closes before the guide opens; closing the guide restores focus to **Thêm**.
- Real **Bỏ qua**, **Trước**, **Tiếp theo**, and final **Hoàn tất** buttons.
- Left/right arrows move steps; Escape exits. Native dialog focus isolation plus
  cyclic Tab/Shift+Tab keeps the walkthrough accessible and restores entry focus.
- The dimmed underlying form is inert until Skip/Finish. Advancing only opens
  Account and changes visible auth tabs/disclosures: no typing or submission.
- 10px spotlight padding (4px more than the old 6px), requested 24px/.25 teal glow.
- The next button is exactly `#2DD4BF`, with dark readable ink in both themes.
- Preserve the 11px eyebrow / 26px title / 15px description hierarchy on desktop,
  responsive mobile text. Footer is a real navigation tip, not recording metadata.
- Dark theme keeps the original bright text; light theme uses white surfaces and
  dark text. OS reduced-motion and the existing motion switch stop ring animation.

## Guest story (4 steps)

1. Open Account using the upper-right account control. Login is not described as
   mandatory for public sections.
2. Google is one option when configured. When not configured, spotlight local
   login instead of telling students to edit owner-only Google Client ID settings.
   A loading state makes no promise of working Google authentication.
3. Alternatively use a local ĐRL Buddy account, never HCMUS portal credentials.
4. Register a local account if needed: an alternative to Google, not an extra
   required step after it. Finish closes the guide for direct form interaction.

Signed-in users instead see identity/security, student profile and JSON sync
instructions. They are not asked to sign out. Shared-server student data is
explicitly disclosed, not misrepresented as isolated per account.

## Recordings and reproducibility

`devtests/record_account_tutorial.cjs` records these actual controls against an
empty-data fixture. GIS is stubbed; all non-GET API requests are blocked and
asserted absent. No real names, emails, credentials or successful login is faked.
The GIF is a recording; the website is where the controls can actually be clicked.

```
PLAYWRIGHT_MODULE=/path/to/playwright-core TUTORIAL_THEME=light \
  TUTORIAL_FRAMES=/path/to/light-frames node devtests/record_account_tutorial.cjs
python scripts/compile_tutorial_gif.py /path/to/light-frames/frames.json /path/to/light.gif
```

Repeat with `TUTORIAL_THEME=dark` for the dark recording. The compiler uses Pillow
as an optional developer dependency and preserves UI colors with a shared palette.
GIF assets are delivered separately, not bundled into the website or Git history.

Checks: `devtests/account_tutorial_test.cjs`, `tests/account_tutorial.test.mjs`,
existing Account onboarding/security, activity brief/morph/blank-exit regressions.
Tour tests cover opt-in/replay, controls, keyboard/focus, config/signed-in variants,
light/dark, 320–1440px viewports and zero auth/data writes.

## Rollback

Find the isolated feature commit with `git log --oneline --grep='Add opt-in account tutorial'`
and `git revert <that-commit>`. Do not reset/force-push. Copy reverted files back
into the authoritative working source before later exports. No data restoration
is required; deployment must apply the revert separately.
