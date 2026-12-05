# Dashboard: original metric stickers and forecast progress

Follow-up to `5afe2db`, isolated for straightforward rollback. Frontend-only: no backend, score calculations, schema or stored-data changes.

## Visual scope

- Five original inline SVG illustrations in DashboardStickerIcon: paper-filled ocean crate, checked participation ticket, verified shell with check pearl, calendar with clock, and forecast shell with star pearl. No stock images, emoji or imported icon library for these illustrations.
- Four summary tiles use a 52px illustration, aligned value/title area, contained corner wash, small navigation cue and separate metadata/progress area. Existing inventory, participation, verification and schedule actions are preserved.
- Forecast remains the featured first card at one-third desktop width, not in the greeting hero. Desktop has a two-tone score ring and horizontal range bar; mobile uses the compact horizontal layout. Exact caption remains “Điểm ước tính tạm thời”.
- Ring and bar encode the actual low/high estimate against the actual cap. Zero remains empty; an unknown cap does not invent a percentage or meter. Accessible meter exposes the actual upper bound and range text.
- Finite 850ms entrance and value-change transitions respect both app motion settings and OS reduced motion. No endless progress animation.
- Scoped last-imported dashboard-stickers.css leaves weekly artwork, criterion alignment, account glass, sidebar and chat lifecycle intact.

## Verification

- Vite production build passed.
- 14 browser suites passed: dashboard_stickers, dashboard_bento, dashboard_personality, dashboard_alignment, overview_chat_exit, soft_hierarchy, typography_account, welcome_refinements, account_glass_material, collection_polish, final_polish, buddy_chat_discovery, motion_trial, account_tutorial.
- All 40 Node tests passed. Python was not rerun for this frontend-only change.
- New browser coverage checks both themes at 320–1568px, unclipped metric cards, five custom illustration identities, real estimate values, range progress and updates including decreases, zero and unknown cap, all four navigation/filter actions and both motion preferences. API mutations are blocked; no production data, AI or authentication writes.
- Visually reviewed fixture screenshots at mobile light 390px and desktop dark 1568px. Screenshot data is synthetic, not live user inventory.

Logs and screenshots are local QA artifacts in /home/user/pwtest: stickers-regression-dashboard.txt, stickers-regression-content.txt, stickers-node-tests.txt, dashboard-stickers-{light,dark}-{1568,390}.png. Browser checks are Chromium; Safari and Render deployment are not verified here.

## Small consistency follow-up

- Removed the redundant visible “Khoảng điểm dự kiến” caption in both themes, retaining only “Điểm ước tính tạm thời” above the live progress bar. Accessible range/meter text and honest unknown-cap messaging remain intact.
- Relaxed greeting tracking from -0.03em to zero (about 0.84px more space per character at 28px), without changing font size, gradient or animation.
- All four illustrations now share a 52px rounded, lightly bordered icon tile with 44px original artwork inside. Verified shell retains its now stronger teal check.
- Navigation arrows use slate-400 at full opacity, changing to theme-appropriate teal on hover and keyboard focus.
- Production build, seven relevant browser suites (stickers, Bento, personality, alignment, chat-exit, typography/account, account glass) and all 40 Node tests passed. Updated the historical typography assertion to the explicitly requested zero tracking. Sticker tests now assert one visible caption, all four consistent icon surfaces, neutral/hover/keyboard arrow colors and relaxed greeting tracking, in addition to existing true-progress and navigation checks.
- Reviewed regenerated mobile Light and desktop Dark fixture screenshots. No backend or data changes; deployment not verified.
