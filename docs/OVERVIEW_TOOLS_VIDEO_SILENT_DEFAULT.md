# Reliable saved-text overview, useful participation tools, tutorial and silent default

## Sound

- `uiSoundEnabled` and Settings now require **explicit** `uiSound:true`. Missing, corrupt or inaccessible preferences default to OFF. Existing explicit opt-in/out is preserved.
- Sidebar/link navigation no longer uses the rising two-bubble sequence: one 55ms low soft touch, lower source level .050, no turbulent water layer or pitch bend. Other opt-in interaction cues remain available.
- Intro bubble audio cannot auto-start merely because a browser gesture happened: its optional autoplay also requires sound opt-in. The explicit intro “Bật tiếng bong bóng” button still works on request.
- Native Web Audio tests verify silence before opt-in and navigation waveforms. No physical-speaker/subjective-listening claim.

## Why summaries disappeared or missed useful information

1. A nonempty but short `description` masked a much fuller `raw_text` source post. Extraction now chooses the fuller cleaned saved source and reports `source_field`.
2. Heading handling was too narrow. HTML list boundaries, inline colon/fullwidth-colon sections, numeric headings, compatibility Unicode and common English/Vietnamese sections now work. Metadata/deadlines/participation constraints terminate abstract handling instead of being swallowed as content.
3. Unfamiliar prose needed a hardcoded topic keyword to become a fallback highlight. General substantive original sentences can now be extracted without that vocabulary gate, avoiding exact intro duplication.
4. The client trusted `has_content` even when actual excerpts were present. A defensive presentation model derives availability from real strings/arrays/source text, tolerates older/partial shapes and excludes invalid values.
5. The client had no preview fallback or finite timeout. It now immediately labels any saved list excerpt as a list fallback, keeps it during failures, has retry and an 8-second UI timeout, and ignores stale activity responses. It never invents a description from a title.

Extraction is literal and local, not remote AI paraphrasing. No inferred eligibility, score, benefits or evidence requirement. Missing source still says missing and links to the original. HTML scripts/styles are stripped from saved HTML. Full cleaned source is preserved, not replaced by a generated summary.

`preparation` contains only important source lines (deadlines, attendance, evidence, costs/requirements/registration where stated). The compact “Cần chuẩn bị” tile replaces generic warning copy. “+N ý” is now a real accessible button opening all extracted highlights/audience/registration/preparation above the full source. Full-source markers apply per line; quoted source-title terms can be highlighted with regex escaping, alongside literal dates, quantities and evidence/attendance terms.

## Notes and useful tools

The always-open freeform textarea is now an optional disclosure, accurately named **Ghi chú xác minh**. Its existing server behavior is unchanged: it appends to verification history; it is NOT represented as private personal storage. No schema migration, backfilled personal notes or new persistence claims.

Two non-saving participation utilities are visible in its place:

- **Sao chép thông tin**: title, known times/deadline/location, safe registration and source links. If clipboard permission is unavailable, a focused, selected read-only textarea allows manual copy.
- **Tải lịch .ics**: local standards-oriented calendar file, enabled only with a validated ISO event date. Explicit UTC/offset timestamps are normalized; naive local times use Asia/Ho_Chi_Minh with ICT timezone definition. Date-only events use VALUE=DATE. Unknown duration stays unknown; no invented timed end, alarm, attendees or score. Text is escaped and folded at 75 UTF8 octets. A download does not automatically write to any calendar or register attendance.

The brief stays compact at rest; additional notes and long source details expand only on request. Text remains >=12px as checked by the existing readability suite.

## User-provided tutorial

Account → Cách lấy file? → **Xem video hướng dẫn lấy file JSON** embeds:

`https://drive.google.com/file/d/1Dkv6CNLLC1w9XgYQ3ZkHoR48X-Hqql2p/preview`

Click-to-load only; no iframe/third-party request before the click, no autoplay URL parameter. Closing the video or guide unmounts the player. Responsive 16:9, fullscreen permission and an always-available “Mở riêng” fallback to the original view page. A public metadata check returned HTTP 200 with title `json tutorial.mp4 - Google Drive`, not a permissions screen. Browser playback tests use a mocked player and are not a claim of verified actual video playback on every browser/network.

## Workspace maintenance

Removed 235 generated PNG test captures (64.6 MiB) only from `/home/user/pwtest`, excluding node_modules. Code, Git, databases, uploads, videos/tutorials and delivered previews retained. Fresh regression captures can be regenerated. No user attachments or database rows removed.

## Verification

Production frontend build PASS (existing large-chunk advisory remains). Python: **53 PASS** across activity overview, buddy chat and registration-link tests. Node: **12 PASS** for overview model/tools and literal markers. Playwright **12 suites PASS**:

- overview_tools_video
- ui_sound
- liquid_context_refinement
- welcome_refinements
- character_settings
- mobile_navigation
- account_onboarding
- sync_drop_recovery
- activity_morph
- activity_readability_map
- activity_brief
- activity_blank_exit

One concurrent activity_morph run failed its existing fallback scroll-restoration assertion; two subsequent unchanged isolated runs passed. No assertion was relaxed. The note disclosure tests explicitly open the new disclosure before editing; all original save/unsaved-edit assertions remain.

All API/browser fixtures intercept real writes; Python database tests use temporary DBs. No real student/crawler/AI mutations or paid services. Local preview backend restarted to load the revised extractor. No claim of hosted deployment, manual OS drag, Safari, physical-speaker or actual cross-browser Drive playback verification.
