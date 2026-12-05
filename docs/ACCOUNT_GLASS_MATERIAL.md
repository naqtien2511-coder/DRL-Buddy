# Account dropdown: actual translucent material

Follow-up to OVERVIEW_CHAT_EXIT.md. Only the account dropdown material and the short forecast caption change; chat/sticky glass settings, account actions and score calculations remain unchanged.

## Investigation

The dropdown was already compiled with a valid standard backdrop-filter. Browser checks found no opacity/filter/backdrop-filter/transform/will-change/clipping blocker on its current ancestor chain, so a portal or authentication/keyboard refactor was not warranted. A stacking context alone is not proof that backdrop filtering is broken.

The previous material was 75% opaque. More importantly, the historical keyboard-focused account action used an opaque `--ui-inset` background over part of the menu. The result could read as a solid dark panel even while the outer blur property was present.

## Change

- Dedicated dark dropdown background: rgba(15,23,42,.62), 20px blur, saturate(160%), 14% white border, shadow 0 16px 40px rgba(0,0,0,.5).
- Light equivalent: 72% white, slate border and 12% slate shadow. Standard and WebKit-prefixed declarations are both provided in the scoped CSS, rather than inline styles that would complicate accessibility overrides.
- Identity/text/icon layout wrappers and idle menu actions are transparent. Hover/keyboard focus uses a 10% teal tint (rose for sign-out), retaining the visible focus outline. Avatars and separator lines retain their semantic colors.
- Opaque fallback and reduced-transparency/forced-colors preferences remain authoritative. The toolbar remains above page content; actual ancestor checks found no reason to change its placement.
- Forecast caption is now `Điểm ước tính tạm thời`, verified to fit one line without clipping at 320,390,768,1024,1568px. The existing accessible label and detailed distribution still explain that this is not an official score.

## Verification

Production build passed; 12 relevant browser suites and all 33 Node tests passed. No backend files changed, and Python was not rerun for this frontend-only patch.

`devtests/account_glass_material_test.cjs` checks computed material, transparent children/focus tint, both themes, keyboard navigation/Escape/focus restoration, menu bounds and ancestor compositing styles. It also renders a synthetic striped sibling OUTSIDE the toolbar beneath the menu and compares real screenshot edge detail with and without blur: this verifies visible backdrop sampling, not merely a computed CSS string. Chromium does not expose the prefixed computed property on all versions, so the prefixed declaration is also checked in source; Safari itself was not tested.

Reduced transparency returns an opaque background with no blur. All API writes are mocked/blocked, and screenshot identities/counts are test fixtures, not production data. The change is copy-only exported into an isolated reversible public commit; private Git history and local/student data are not modified.
