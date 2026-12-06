# Collection countdown/exit smoothing and reversible setup fold

## Collection completion receipt

The pictured line is the5.5-second completion-notice lifetime indicator, not crawler/source progress. Source counts, committed inventory, active-scan progress and error/partial retention rules are unchanged.

Previously, React updated the line's `width` every50ms, while dismissal animated the decorated notice's height, padding, border widths and margin. The ready notice also has a64px min-height, preventing that node from actually reaching zero before removal. Those constraints could produce stepwise line movement, squeezed content and a final layout snap.

- New isolated `CollectionCountdown` drives the visual line with a native linear WAAPI `scaleX` animation over5500ms. React's small time-state updates stay in this leaf component for progressbar ARIA and reduced-motion/no-WAAPI fallback; they no longer rerender the full receipt or animate layout width.
- Hover/focus pause retained; hidden-document time is not consumed and the visual animation pauses. Motion preferences read OS, app DOM and persisted settings. Preference changes cancel/recreate native motion from the remaining fraction, with one deferred sync after React commits the DOM setting. No requestAnimationFrame loop.
- A separate undecorated flow-root slot with min-height0 wraps the receipt and contains its margin. Only the slot height animates to0 over240ms. The inner receipt fades and translates upward6px over180ms, staying at its natural dimensions throughout. No shrinking padding/borders or min-height clamp on the animated slot.
- Both animations use cubic-bezier(.16,1,.3,1). Closing slot becomes inert and blocks duplicate interaction. New job/phase, component unmount and reduced/off motion clean up or bypass animations. All timers, event listeners and the one deferred settings frame are cleaned up.
- Existing single-flight collection coordination,5.5s duration, source-error behavior and actions preserved.

## Quick Start / above the fold

- Added explicit `Thu gọn` action. Folding hides the entire checklist rather than leaving a second large header card. `Mở Bắt đầu nhanh` appears in the existing Semester Overview heading row, restores the checklist and focus, and the fold action moves focus to that restore control.
- Preference is session-scoped under `drl_quick_start_collapsed_v1`; storage failure does not prevent local folding. No account/student record writes, and folding never marks a setup task complete.
- Existing server-evidence3/3 behavior is preserved: authenticated account + imported sync evidence + valid target remove the checklist entirely and omit the restore button.
- Folded desktop dashboard>=1280px uses16px between sections and slightly reduced hero vertical padding; score typography, forecast dial and all four metric cards are unchanged. Guest shared-data disclosure is retained.
- After the collection receipt has dismissed, verified the complete forecast card, zero-score profile prompt and both metric rows fit at1440×900,1568×900,1280×900 and1440×1000. Shorter/narrower viewports can still scroll; no clipping or forced scaling to promise a universal single-screen layout.
- Login return-focus fallback now uses the exact Quick Start action data marker, rather than selecting the new fold button by accident.

## QA

Production build PASS (Vite now emits its advisory chunk-size warning at approximately500kB JS; not a build failure).44 browser suites run with3 workers:42 PASS initially; the new smooth/fold test had a timing-sensitive native-resume assertion and PASSed after waiting for animation advancement rather than sleeping80ms. Final result43/44 PASS; only the previously known `floating_glass_test` warehouse-pagination opacity mismatch remains. This mismatch was already established against the older pristine public revision and is outside this task.

Final post-preference-sync build + collection_smooth_fold, collection_autodismiss and collection_motion_catalog reruns PASS. Motion-catalog test now checks clipping/min-height on the actual outer slot, while still asserting inner fade and slot animations.

Dedicated new test verifies actual5500ms native transform keyframes, absence of width animation, real hover pause/resume, runtime motion off/on, every sampled collapse height down to<1px, invariant inner receipt height, no padding/border keyframes, actual layout reclaim, fold/restore focus, exact login return target, persisted session fold, server3/3 removal and all four overview cards at the tested desktop sizes. All API/auth fixtures; no live crawl, auth or student writes. No Safari/hosted/low-end-hardware performance claim.

Reviewed dark/light folded screenshots: `/home/user/pwtest/collection-smooth/overview-folded-dark.png`, `overview-folded-light.png`. Actual browser video with the real5.5s countdown/automatic dismissal followed by setup fold: `/home/user/pwtest/collection-smooth-preview/Collection-smooth-fold.webm`.
