# Overview score card, readable labels, and stable chat exit

Supersedes the Hero-score placement and 13px/500 Dashboard-label decisions in earlier typography/glass notes. Existing inventory synchronization, collection completion UI and server-managed AI are unchanged.

## Layout

- Hero contains the real greeting, next-action links and interactive Buddy, with no numerical forecast inset.
- `dashboard-overview-grid` puts the existing forecast component first, to the left of the six saved-data tiles at desktop/tablet widths. On mobile, the forecast is a full-width horizontal card before the six tiles.
- The forecast is an opaque highlighted statistics card, not another glass surface. It retains actual estimate ranges and `totals.max_score`, its unofficial-estimate explanation and the working anchor to the detailed distribution. Missing maximums are not replaced with a hardcoded 100.
- Six metric labels are now 14px/600, #1E293B light and #E2E8F0 dark. Values are 30px/700 with tabular numerals; captions retain 12.5px Slate roles. The six original navigation actions remain intact.
- Layout overrides live in the isolated `pages/dashboard-overview.css` layer. No source/history resets are needed to revert.

## Chat exit fix

The previous Web Animations finish handler scheduled `setOpen(false)` but immediately cancelled the filled exit animation. React could still have the panel mounted until the commit, exposing its fully opaque CSS state for a frame.

- Keep the finished exit filled until a layout effect observes React's completed close commit; only then cancel the animation and restore launcher focus without page scrolling.
- Snapshot the current opacity, transform and layout size before closing. An interrupted entrance/resize does not jump to a forced opacity of 1 or resize to a different target.
- `.is-closing` prevents competing entry/resize CSS animations and pointer interactions. Repeated close requests share one player. Pending initial-focus animation frames are cancelled on close/unmount.
- UI motion-off and OS reduced-motion still close immediately; closing chat does not abort a pending AI request or discard the conversation/draft.

## Glass material

- Floating chat shell/launcher, account dropdown and tutorial popover use 75% white/light or 75% #0F172A/dark, 20px backdrop blur, thin slate/white borders, a 1px inset ring and 0 8px 32px shadow (.08 light, .45 dark).
- Sticky Warehouse/Criteria tools use the same 75% material and 20px blur. The existing responsive sticky offsets/scroll clearance and pagination remain functional.
- Mobile chat shell blur stays at 12px for lower rendering cost. Opaque fallback/reduced-transparency/forced-colors rules remain.
- Chat reading/privacy/scope cards and all statistics/activity reading surfaces remain opaque. This change does not glass entire content sections.

## Verification

Production Vite build and all 25 browser regression suites passed, including the new `overview_chat_exit_test.cjs`. All API writes were mocked or blocked: no production inventory/auth/AI operations.

New coverage includes 320–1568px, both themes, score left-column/mobile-first placement, actual score range/cap, exact label hierarchy, whale/copy clearance, no metric clipping, monotonic exit opacity, interrupted opening/resizing, repeated close, cancellation only after DOM removal, focus restoration and motion preferences. Existing account/tutorial/activities/chat/inventory suites also passed. All 33 Node tests passed. Python was not rerun for this frontend-only change; no claim about the known full-suite baseline failures is made.

Reviewed screenshots in the workspace use test fixtures, not the user's production identity or inventory.
