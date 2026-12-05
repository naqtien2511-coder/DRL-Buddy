# Plus Jakarta Sans + account corner trial

## Scope

User-approved scope: one default reading/display family, detailed dark chat type
scale, quieter stats/sidebar typography, and the **top-right account corner**
(not a redesign of the floating chat launcher). No AI provider/model/key changes.

## Fonts

- Google Fonts request used:
  `https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap&subset=vietnamese`
- Downloaded original variable WOFF2 files from the returned Google Fonts CSS,
  self-hosted as `frontend/public/fonts/plus-jakarta-sans-{latin,vietnamese,latin-ext,cyrillic-ext}.woff2`.
- Font metadata verified: family Plus Jakarta Sans, `wght` axis 200–800. The
  `@font-face` range 400–800 supplies requested 400/500/600/700 and existing
  legacy 800 accents without synthetic bold. Vietnamese subset has 115 mapped
  codepoints; Latin/Latin-ext supplement the full Vietnamese text.
- License: `frontend/public/fonts/PlusJakartaSans-OFL.txt`, SIL Open Font License,
  downloaded from `google/fonts/ofl/plusjakartasans/OFL.txt`.
- Latin and Vietnamese preloaded; `font-display: swap`; no Google Fonts network
  request needed at runtime. Third-party Google authentication script is unrelated
  and unchanged. Old hashed/Be Vietnam files retained for cached-client safety,
  but no active Be Vietnam font-face or font-family reference remains.
- Body and standard buttons/inputs/selects/textareas use Jakarta. Deliberate
  `.font-mono` code/JSON editors and decorative mascot Zzz artwork keep their
  semantic purpose, not a fallback for normal Vietnamese copy.

## Type scale

`frontend/src/typography.css` is imported after legacy UI style layers:

- Main headings/wordmark: 700; h1/greeting/wordmark tracking -0.02em.
- Sidebar navigation and dashboard stat labels/section title: 14px, 500.
- Stat values: 700 with `font-variant-numeric: tabular-nums`.
- Semantic captions/notes: 12.5px / 1.4. Dark #94A3B8; light #52677D to retain
  contrast. Error, warning, article body and semantic status colors preserved.
- Chat bubbles: 14.5px / 1.55, 400; dark text #F1F5F9. User bubble uses muted dark
  teal instead of black text on bright teal. Inline emphasis uses 600.
- Genuine paragraphs rendered using React text nodes + allowlisted inline bold;
  blank lines become separate p elements, adjacent paragraphs have 10px top
  spacing; single line breaks remain visible. No HTML/Markdown injection or
  provider changes. Source links/sources and cancellation behavior preserved.

## Account dock

`frontend/src/account-toolbar.css` + App markup:

- Rounded, lightly bordered ocean surfaces with matched theme/account heights,
  compact 36px rounded avatar, 14px/600 name, 12.5px subtitle.
- Guest action genuinely navigates to sign-in/profile; northeast arrow instead
  of a misleading dropdown chevron. Subtitle says profile/sync, not a plan claim.
- Signed-in profile button and independent 44px menu trigger with divider.
  Name/email truncate in chip; full identity lives in dropdown/profile.
- Menu: quiet flat identity header, true signed-in indicator, separated profile
  and sign-out actions, theme-aware shadow, 336px/max viewport width, bounded
  vertical scroll for short displays.
- Broken avatar photo falls back to initial. No invented subscriptions, account
  switching or permissions. Native/direct Google authentication unchanged.
- Arrow/Home/End/Escape/outside-click/focus behavior unchanged. Motion-off and OS
  reduced-motion respected. Dock remains clear of page headers on mobile.

## Verification

- Production build PASS.
- 52 targeted Python tests PASS; 27 Node tests PASS. Full Python suite was not
  rerun for this frontend-only patch; prior 7 known baseline core failures remain
  unaddressed (do not describe the whole Python suite as green).
- All **21 browser suites PASS**, including new `typography_account_test.cjs`.
  Tests mock AI/auth/data writes; no real provider call/key used.
- New test verifies 400/500/600/700 font loading, actual custom Jakarta rendered
  glyphs via Chromium platform-font inspection (not just computed CSS), local
  Vietnamese font request and zero Be Vietnam/external font loads, exact type
  sizes/weights/tracking/numerics/colors, safe three-paragraph chat and 10px gap,
  guest/signed dock, 44px target, image fallback, long identity truncation,
  keyboard/menu/profile/logout failure+success, 320/390/768/1440px light+dark.
- Existing onboarding viewport loop now waits for fonts and two rendering frames
  after resizing before measuring, preventing transient font/resize reads under
  parallel browser-test load. Assertions unchanged.
- Existing tests cover source summaries/full text, literal location/Maps,
  above-fold/mobile controls, collection/tutorial, scrollspy, chat diagnostics,
  panel shadow, reduced motion, clearances and absence of unintended writes.

Screenshot fixtures (synthetic identities, not real accounts) are produced under
`/home/user/pwtest/jakarta-{dashboard,account,account-mobile,chat}-{light,dark}.png`.

## Revert

Changes will be published in a dedicated visual commit; `git revert <commit>` is
preferred to reset/force-push. This trial does not alter the prior safe AI error
classification, server-managed AI, backend config, database or authentication
protocol. Source workspace is preserved; public export is copy-only.

## Later hierarchy refinement

`SOFT_HIERARCHY.md` supersedes the initial stat/chat scale above: sentence-case
13px stat labels, 14px/1.6 chat, tinted description/caption roles, 1.5 caption
leading, white Light Mode scope/privacy cards and stronger floating shadow.
The font files, heading/numeric treatment, account behavior and safe paragraph
rendering described here remain in place.
