# Reliable saved-text overview, native tutorial and entrance-only sound

## Sound — entrance only (current correction)

All operation/sidebar sounds and their hook/services have been removed, including when legacy settings contain `uiSound:true`. Only the initial bubble entrance may play sound, once per tab session, controlled independently by `introSound` (enabled unless explicitly false). Browser autoplay restrictions, reduced motion and unsupported audio remain respected. If autoplay is blocked, the bubble control provides an explicit gesture fallback. Replaying the visual entrance from Settings does not automatically replay sound.

## Why summaries disappeared or missed useful information

1. A nonempty but short `description` masked a much fuller `raw_text` source post. Extraction now chooses the fuller cleaned saved source and reports `source_field`.
2. Heading handling was too narrow. HTML list boundaries, inline colon/fullwidth-colon sections, numeric headings, compatibility Unicode and common English/Vietnamese sections now work. Metadata/deadlines/participation constraints terminate abstract handling instead of being swallowed as content.
3. Unfamiliar prose needed a hardcoded topic keyword to become a fallback highlight. General substantive original sentences can now be extracted without that vocabulary gate, avoiding exact intro duplication.
4. The client trusted `has_content` even when actual excerpts were present. A defensive presentation model derives availability from real strings/arrays/source text, tolerates older/partial shapes and excludes invalid values.
5. The client had no preview fallback or finite timeout. It now immediately labels any saved list excerpt as a list fallback, keeps it during failures, has retry and an 8-second UI timeout, and ignores stale activity responses. It never invents a description from a title.

Extraction is literal and local, not remote AI paraphrasing. No inferred eligibility, score, benefits or evidence requirement. Missing source still says missing and links to the original. HTML scripts/styles are stripped from saved HTML. Full cleaned source is preserved, not replaced by a generated summary.

`preparation` contains only important source lines (deadlines, attendance, evidence, costs/requirements/registration where stated). The compact “Cần chuẩn bị” tile replaces generic warning copy. “+N ý” is now a real accessible button opening all extracted highlights/audience/registration/preparation above the full source. Full-source markers apply per line; quoted source-title terms can be highlighted with regex escaping, alongside literal dates, quantities and evidence/attendance terms.

## Optional verification notes; rejected tools removed

**Ghi chú xác minh** remains collapsed and optional. Existing server behavior appends to shared verification history; these are not private notes.

The **Sao chép thông tin** and **Tải lịch .ics** buttons and their implementation have been deleted at the user's request. They must not be restored by tests or later refactoring.

## Native tutorial playback and download

Account → JSON instructions now uses a native HTML video player, not a Drive iframe. The bundled same-origin MP4 is Full HD (1920×1080), approximately 1:48, 6,849,166 bytes, with faststart metadata. A small extracted poster avoids a blank player before playback. Native controls support playback, seeking, volume and fullscreen; speed/download/picture-in-picture menus depend on the browser. The separate **Tải video** link reliably downloads the complete MP4 as `huong-dan-lay-file-json-hcmus.mp4`.

No autoplay. Metadata is requested only when the player is opened. Closing the player or instructions pauses and unloads it. The original Drive link remains a fallback, with error guidance. Existing backend file serving supports byte ranges (verified HTTP 206); no API/database changes or student-data writes are needed.

## Validation

Production build; entrance-only audio browser suite; native-video/overview browser suite with actual Full HD playback, byte-range seeking and exact-size download; silent interactions with legacy sound opt-in; both themes and 320–1440px layouts. Regression results are recorded with the delivery commit. No hosted deployment, Safari, physical-speaker or live database-write test is claimed.

Final local checks for this correction: production build PASS; 7 targeted Node cases PASS; 32 targeted Python cases PASS; 8 Playwright suites PASS (overview/native-video, entrance-only audio, light-glass/silent actions, drop recovery, activity brief, activity morph, hero geometry, immediate-hero readability). Activity morph's concurrent scroll assertion failed once and passed in isolation without code changes; this known timing-sensitive result is not hidden. Browser fixtures block real student-data writes.
