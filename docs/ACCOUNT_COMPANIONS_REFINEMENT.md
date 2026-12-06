# Account companions and navigation refinement

## Changes

- Human avatar: fixed shoulder/upper arm overlaps the torso; forearm rotates around an invariant elbow at SVG coordinate 234,238, with a round shared elbow cap. Hand overlaps the cuff. Tee uses skin for exposed arm, hoodie/jacket use the selected shirt color. Existing recipe IDs, motion settings and save API are unchanged.
- Creator: all option captions are 12px; dark captions are #CBD5E1. Live preview subtitle is 12px and dark #94A3B8.
- Google name assistance: compact “Gợi ý” button at 12px; shorter placeholder omits a trailing parenthetical alias, with the complete suggestion in its accessible label and input title. Accepting always restores the COMPLETE Google name to the local draft. No automatic save; imported/saved names retain priority.
- Removed the redundant AccountShortcuts instance. The three hero tiles are native fragment anchors, visible at mobile widths too. A small security link sits alongside section 01 (wraps on narrow screens).
- Added account navigation hook preserving smooth scrolling, keyboard activation, target focus, hash/history, active section, motion preferences, interruption and cleanup. Goal has its own anchor and focuses `.profile-goal-input`, not the current-score field.
- Hero shows BOTH a 72×72 rounded personal avatar with pencil and interactive Buddy immediately to its right. Mobile uses compact three-column step links instead of repeating the large next-action CTA. Desktop hero remains under 310px in test fixtures.
- Topbar avatar is 36px including mobile (removed an overriding 30px mobile rule); subtitle is “Tài khoản ĐRL Buddy”, without email truncation. At 320px the caption uses 12px and a slightly smaller gap to keep it complete.

## Validation

- Production frontend build: PASS (existing bundle-size warning remains).
- 12 targeted browser suites passed: `account_companions`, `avatar_hero_login`, `account_security_motion`, `buddy_identity`, `welcome_refinements`, `account_onboarding`, `account_tutorial`, `mobile_content`, `section_banners`, `character_settings`, `account_character`, `liquid_polish`.
- New companion regression checks light/dark 320–1440px, actual 72px/36px bounding boxes, nonclipped short subtitle, all three visible hero anchors, keyboard activation and exact goal-input focus, security link, complete suggested-name acceptance without writes, computed creator caption sizes/colors, and three outfits at -10/0/+7 degree wave poses. Elbow's transformed position stays invariant and hand stays inside portrait bounds.
- Visual review of jacket's two extreme wave angles confirmed continuous shoulder/sleeve/hand attachment. Account hero screenshots reviewed at mobile and desktop sizes.
- Eight simultaneous Chromium suites overloaded local resources, causing navigation/click timeouts in three suites. Those three passed sequential reruns. Counts above are targeted suite passes, not a simultaneous full-project suite run.
- All browser authentication/profile fixtures were synthetic; tests blocked writes or explicitly mocked them. No real Google login, account/student changes, hosted deployment, Safari or physical-device verification. No backend changes in this refinement.
