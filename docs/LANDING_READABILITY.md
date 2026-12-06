# Landing readability finishing

Three requested refinements, preserving the approved layout and Buddy animation system:

1. Both activity illustration tickets are horizontal at rest. Removed opposing rotations from base styles and entrance keyframes; entrance remains a short staggered translation. Entrance uses backwards fill only so the finished ticket releases its transform entirely (computed `none`) for crisp small text.
2. Brightened the feature-introduction subtitle and descriptions of01/02 in dark mode to `#b8c6d6`. The existing muted token was already `#a0b7c3`, lighter than the user's suggested `#94a3b8`; the chosen value actually increases brightness rather than inadvertently dimming it. Light-mode descriptions retain `#58707b` for readability on the pale background. Other secondary text is unchanged.
3. Added `Bắt đầu ngay →` and `Xem thử bản demo` immediately below the exact requested sentence, `Một góc nhỏ để bạn nhìn rõ việc cần làm trong học kỳ.` This sentence is in the feature-section introduction, not the initial mascot hero; the existing hero entry actions remain intact. Start uses existing registration; demo explicitly enters the existing guest dashboard, not a new fake/demo data mode. Controls sit together on desktop and stack on narrow mobile screens.

Verification: production build PASS; landing_readability, landing_page, landing_motion and login_finishing browser suites PASS (four suites, not a full-project regression claim). Final post-fill-change landing_readability, landing_motion and landing_page checks PASS. Auth and all data APIs mocked; no live writes or deployment verification. Readability test covers ticket transforms/keyframes/reduced mode, requested dark text colors, preserved light contrast,320–1440 layout, CTA placement and both real destinations, close/return focus, guest scroll reset/reload and no writes/errors.

Reviewed screenshots: `/home/user/pwtest/landing-readability/landing-refined-dark.png` and `landing-refined-mobile-dark.png`; corresponding light captures available alongside them.
