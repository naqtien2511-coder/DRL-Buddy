# ĐRL Buddy UI contract

User-approved rules, implemented centrally in `src/ui-system.css` (loaded last), `PageHeader.jsx`, and `SummaryStats.jsx`. Apply to new or modified components unless explicitly superseded by the user.

## Tokens

- Default theme: dark for a fresh visitor; preserve saved light/dark/system preferences.
- Dark: page #0B1120, cards #111827, border #1E293B, headings #F8FAFC, body #E2E8F0, metadata no dimmer than #94A3B8.
- Light: page #F8FAFC, cards #FFFFFF, border #E2E8F0, headings #0F172A, body #1E293B, metadata #64748B or darker.
- Primary button dark: #2DD4BF background, #020617 text. Light: #0D9488 background, #FFFFFF text. Semibold; visible focus; readable disabled state. No royal blue primary actions.
- Dark badges: 15% category tint, 30% matching border, bright category text. Never solid light pastel fills on dark cards.

## Components

- Overview pages use PageHeader: rounded gradient hero with title, concise subtitle and mascot. Detail views omit it and start with a back button.
- Three-summary pages use SummaryStats: each stat in its own bordered rounded card, 40px icon left, label above bold 24px value. One column below 768px, three above. Four-result reports retain all four actual metrics with the same card structure and responsive two/four columns.
- Dashboard retains six real full-card navigation buttons, all with label/value stacks and their actual progress/counter logic.
- Completed participation: standard clean surface plus thin persistent teal left accent. Footer metadata and independent action buttons share one row, wrapping on small screens; never nest links/buttons inside another button.
- Accordion: inline right metric/chevron, down/up state, keyboard support, reversible expansion/collapse and reduced-motion support.
- Explanatory edge cases belong in a keyboard/touch-accessible info disclosure, not stacked alert banners. Do not hide errors or critical guest-data scope information.

## Behavior and data

- Status save succeeds before the 150ms bloom / 700ms fade runs. Unmark drains down. Honor settings and OS reduced motion.
- No success toast for ordinary participation toggles. If unmarking removes a card from the participated-only filter, animate exit and show Undo. Error toasts remain.
- Subject palette is assigned by first unique normalized course name across the whole current schedule: cyan, purple, emerald, pink, amber. Personal events do not consume subject hues; they are amber with dashed borders. Reuse mapping across month, week and saved-list badges.
- All same-scope counters must agree with backend values. Valid participation and all-warehouse verification are different scopes; explain differences rather than falsely setting equal counts. Never invent official points, verification states or records.
- Preserve back-scroll/focus, filters, pagination and existing extraction/optimizer behavior. No page/header translations. No new global loading bar.

## Checks

`npm run build`

Browser contract: `/home/user/pwtest/ui_system_contract_test.js` covers 10 pages, both themes, five viewport widths, shared stats, strict CTA colors, fresh-default theme and detail hero omission. Additional existing tests cover criterion motion, bubble intro and truthful GROSS/NET explanations.
