# Completion receipt, countdown, weekly dividers and quick semester goal

Follow-up to `bb047e5`; isolated, reversible change. No schema migrations or forecast-calculation changes. Unlike the preceding visual patches, this includes a small target-only persistence endpoint so editing a goal cannot overwrite the rest of a profile.

## Completion notice

- Restyled as a compact completion receipt: original verified-shell artwork in a rounded tile, 14px bold heading, separate readable summary, discreet auto-hide label and retained details/warehouse/close controls. Dark uses a muted teal/slate surface, Light a pale teal surface.
- A 4px bottom progress line fills from 0 to 100 during the 5500ms display interval. The progress bar and dismissal share the same elapsed-time state, not independent decorative CSS animations. Accessible progressbar describes remaining time without live-announcing every tick.
- Hover and keyboard focus pause both elapsed time and the line, preserving the remaining reading time. Cleanup cancels timers on unmount/job or eligibility changes. Existing 280ms collapse is retained; app-motion-off and OS reduced motion dismiss immediately.
- Running, partial-source failure, job error and failed inventory-refresh notices have no countdown and remain visible. Clean zero-result completion can auto-hide; no data is removed or collection restarted.
- Warehouse/mobile variant stays compact with icon-only details action and a two-line visual summary clamp (full text remains in the accessibility tree), preserving the first activity above the fold at 320px.

## Weekly strip and inline goal

- Two explicit aria-hidden 1px by 16px vertical dividers, Light #E2E8F0 / Dark #334155, with 20px gaps on either side on desktop. Wrapped tablet/mobile layout hides the divider after the heading and keeps one between the two metrics. An open mobile editor gets its own full-width row rather than squeezing controls beside the streak.
- Goal is a real inline edit control with dotted underline and an original small pen path. Input autofocus/select, explicit Save/Cancel, Enter, Escape and focus return are supported.
- Values must be finite, greater than zero and at most 100. Blank/invalid values never write. Pending saves are single-flight; failures retain the entered value and show an inline error. The displayed goal only changes after a confirmed server response.
- Saves use `PATCH /api/v1/profile/target` with existing student_id, semester and target_score. An atomic database UPDATE changes only target_score and updated_at for that identity/semester: not names, current score, score type, detailed criteria or other profiles. No migration.
- If no student identity/semester exists, the inline form explicitly requests completing the profile once and offers an account shortcut. It does not invent a student, semester or local-only success. Guests see the shared-server disclosure next to the form.

## Criterion alignment

The prior shared 36px-icon + 12px-gap axis was already correct in the built source; adding another pl-10 would double-indent it. Retained that shared title/meter/details/footer axis, explicitly cleared meter margin and kept it at 100% of the title-text column. Expanded browser coverage now measures all five criteria (not just TC1), including zero progress and expanded descriptions, in both themes at 320,390,768,1024,1440px. Each measured element starts within 1px of its title.

## Verification

- Vite production build passed.
- 17 browser suites passed: dashboard_quick_goal, dashboard_stickers, dashboard_bento, dashboard_personality, dashboard_alignment, overview_chat_exit, soft_hierarchy, typography_account, welcome_refinements, collection_autodismiss, collection_polish, auto_collection, account_glass_material, final_polish, buddy_chat_discovery, motion_trial, account_tutorial.
- All 40 Node tests passed.
- 11 targeted Python tests passed: tests/test_profile_target.py (8) and tests/test_dashboard_participation_counts.py (3). SQLite and API tests use temporary databases, not shared production data. Full historical Python suite was not rerun or claimed fixed.
- Quick-goal browser test covers both themes/320–1568, new/existing goals, validation/no automatic writes, cancellation/Escape/focus, explicit save/reload, API failure and retry, pending single-flight, missing-profile fallback, unchanged current/forecast scores, and divider dimensions/colors. All browser mutations are blocked or fulfilled by fixtures.
- Countdown browser test now checks half-filled line at half-time, 5499/5500ms dismissal boundary, true pause/resume synchronization, retained error notices, space reclaim, reduced-motion dismissal, unmount cleanup and no repeated collection.
- Reviewed desktop completion notice, mobile Dark inline editor and desktop Light editor screenshots. Fixed an initial mobile Warehouse receipt expansion that put the first activity below the fold; existing onboarding regression passes again.

QA artifacts in /home/user/pwtest: quick-controls-dashboard.txt, quick-controls-collection.txt, quick-controls-node.txt, collection-polish-ready-{light,dark}.png, dashboard-quick-goal-{light,dark}-{1568,390}.png and expanded dashboard-alignment screenshots. Safari and Render live deployment remain unverified.
