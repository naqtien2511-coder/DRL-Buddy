> **Superseded toast policy:** the current toast is top-center, 2500ms for every type, with 320ms vertical entrance / 220ms exit and friendly Vietnamese errors. See `TOAST_TOP_CENTER_FRIENDLY_ERRORS.md`. Other unrelated refinements below remain.

# Unified toast receipts and the duplicate forecast underline fix

Follow-up to `2f21710`, isolated frontend-only patch. No backend/auth logic, database, collection coordination or score calculation changes.

## “Xem chi tiết” root cause

The legacy theme rule underlined the entire forecast hint on hover, while the newer micro-interaction drew another line with `.buddy-action-label::after`. This produced two visible lines and an underline under the diagonal arrow.

Removed the legacy rule in theme.css. The dashboard scan-refinements stylesheet now explicitly leaves the hint/arrow undecorated; only the label's existing pseudo-element draws one animated underline. Anchor scrolling, keyboard focus, reduced-motion behavior and the 2px arrow movement remain intact.

## All toast callers, one design

`ToastProvider` keeps the same `toast(message, type, action)` interface used by authentication, ingestion, profile, schedule, crawler, criteria, warehouse and ML screens. No individual caller needs new markup.

- Opaque notification surfaces, not glass reading panels: white Light / #142536 Dark, thin full border, soft shadow, rounded corners and a tinted 36px status icon tile.
- Three semantic tones: teal success, rose error, sky information. Vietnamese status heading is 12.5px bold; message 14px/1.55 with safe wrapping and literal text rendering.
- 44px close target, visible keyboard focus and action button on its own line. Toast stack sits below the account toolbar, respects mobile safe-area insets and remains within 320px viewports. Very long notifications can scroll within the bounded region instead of widening the page.
- Real 200ms occupied-height exit collapse and a 220ms entry; app motion-off and OS reduced motion make dismissal immediate. The arrival does not move keyboard focus. Closing a focused toast restores its still-connected opener when possible.

## Timers, queue and actions

- Success/info display for 5 seconds, errors 7 seconds, actionable notices 9 seconds. A thin remaining-time line communicates expiry without live-announcing every timer tick.
- Hover, keyboard focus, pending actions and hidden-document state pause elapsed time. Per-item timers/listeners/animations are cleaned up when removed or the provider unmounts.
- At most three visible notices. Queued items start their lifetime only when mounted/visible; they do not silently expire in the queue.
- Identical non-action notices are grouped with a repeat count and renewed duration. Items already closing are excluded from deduplication so a new message is not swallowed by an old exit.
- Action callbacks are single-flight. A pending action keeps its notice alive and disables close/repeated activation. Success dismisses; rejection is caught, displayed inline and permits retry instead of producing an unhandled promise or removing the error context.
- Empty messages are ignored; unknown types fall back to info. Message text is never inserted as HTML.

## Validation

- Vite production build passed.
- 21 browser suites passed: toast_notifications, dashboard_scan_hover, dashboard_quick_goal, dashboard_stickers, dashboard_bento, dashboard_personality, dashboard_alignment, overview_chat_exit, soft_hierarchy, typography_account, welcome_refinements, collection_autodismiss, collection_polish, auto_collection, collection_motion_catalog, account_glass_material, final_polish, buddy_chat_discovery, motion_trial, account_tutorial, account_security_motion.
- All 40 Node tests passed. Python not rerun for this frontend-only patch; the full historical Python suite is not claimed fixed. Safari and Render deployment remain unverified.
- New toast test compiles the actual provider into a temporary local harness using the built production CSS. Covers all tones/roles, opaque theme backgrounds, close target, long text/HTML escaping, viewport bounds 320–1440, one label-only forecast underline, actual exit height reduction, reduced/app-off behavior, queue timing, hover/focus pause, repeat reset, pending/failure/retry actions, single-flight and unmount cleanup.
- Also exercises the real application's Google sign-in callback with a mocked Google SDK and intercepted auth endpoint, confirming the exact “Đăng nhập Google thành công” message and screenshots in the actual dashboard. No real account, credential, data write or external Google call is used.
- Visually reviewed standalone tone examples in both themes and the actual dashboard Google-success toast at desktop/mobile widths.

QA artifacts in /home/user/pwtest: toast-build.txt, toast-dashboard-regressions.txt, toast-content-regressions.txt, toast-node-tests.txt, toast-notifications-{light,dark}-{1440,390}.png and toast-google-app-dark-{1440,390}.png. Temporary harness source/bundle are removed by the browser test; no production debugging hook was added.
