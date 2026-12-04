# Mobile: main content before introductions

At widths below 1024px, section headers retain their own palette, whale scene and section identity in a smaller banner. The subtitle is available through the keyboard-operable **Giới thiệu mục này** disclosure. Desktop banners and the approved dashboard hero are unchanged.

- Account/theme controls use a compact 44px toolbar, with explicit clearance above page content.
- Shared stats use a single compact row, not a stack of full-height cards.
- Warehouse keeps search, refresh and **Lọc** visible. Classification, criterion and participated-only controls expand on request. The filter button shows the active advanced-filter count; the expanded panel has a clear button. Existing empty-state reset also clears search. No filters are silently reset by closing the panel.
- Warehouse's redundant result intro and top pagination no longer precede the first card on mobile. Result counts remain in stats; working pagination remains below the list. Desktop retains both pagination controls.
- Ingest's Extension/download/RSS tools are expandable on mobile, leaving the actual editor visible first. Desktop keeps them expanded in their original position.
- Criteria retains search and a horizontally scrollable group strip. Explicit reload/framework operations remain behind **Công cụ** on mobile; nothing is automatically loaded/written.
- Schedule's month/week, date and add-plan controls share a compact toolbar, leaving calendar cells visible.
- Crawler keeps the primary run button visible. Source scope and maintenance tools are expandable; progress, results and errors remain outside the maintenance disclosure.
- Settings section anchors use a horizontal scrollable strip and retain the existing real scrollspy.
- Other pages inherit compact headers; authentication, optimization and ML remain explicit user actions.

The persistent mobile navigation and safe-area bottom clearance are unchanged. Disclosures use React state, native buttons, `aria-expanded` and `aria-controls`; CSS restores all tools at desktop widths even if their mobile disclosure was closed.

## Verification

```
npm --prefix frontend run build
PLAYWRIGHT_MODULE=/path/to/playwright-core node devtests/mobile_content_test.cjs
```

The new browser test blocks all mutations and checks both themes at 320×568, 390×844, 768×900 and 1023×768 for first-activity visibility, toolbar clearance and no horizontal overflow; it also tests real filter/count/reset/search/empty-state behavior, primary content across the remaining sections, mobile disclosures and desktop restoration. Existing mobile-navigation, tutorial, onboarding, account security/scrollspy, crawler feedback, settings scrollspy, activity brief/morph/blank-exit regressions and all 10 Node tests pass.

## Scope / rollback

Frontend-only isolated UI change. No auth, backend, stored activity data, or deployment configuration changes. Revert this commit with `git revert` if the compact layout is not approved; do not reset history or force-push. A successful repository push is not confirmation of Render deployment.
