# Activity discovery and Sóng chat

## Source-summary correction

The reported seminar exposed two extractive-preview issues: an English title embedded inside a longer Vietnamese title was accepted as the intro, while `Tóm tắt báo cáo` was not recognized as an abstract section. University/address metadata could also be selected before the actual content.

The preview now skips repeated title fragments and common source metadata, recognizes Vietnamese/English abstract headings, joins hard-wrapped abstract lines, and separates literal registration instructions/deadline lines. It never translates or invents benefits, eligibility, scores or dates. The full saved source remains available in its native dialog. A body without a usable extract gets an honest fallback rather than a blank preview.

The list API exposes a bounded `preview` derived from the same extractive function. This is read-only; **existing stored descriptions, dates, locations and scores are not rewritten or backfilled**. If a stored start date or deadline is wrong/missing, this change does not silently replace it with a registration date. Literal deadline text in the source can still appear in the overview notes.

## Discovery cards

- Category accents/icons distinguish academic, career, skills, community and generic posts by literal title keywords. They are presentation categories, not verified eligibility or points.
- Clear title hierarchy, short source preview, saved event date, organizer and venue.
- Preserve registration, marking participation, filters/pagination, source links, detail morph and edit/save behavior.
- Light/dark palettes, mobile reflow and reduced-motion handling.

## Sóng assistant

Original small whale with a violet constellation scarf; floating bottom-right launcher and nonmodal chat panel. No automatic opening, sending or provider call on page load, opening, switching topic or clicking a suggestion.

Two explicit contexts:
1. **Làm quen ĐRL Buddy** sends application help, user question and recent conversation only. No activity query.
2. **Hỏi từ kho hoạt động** also retrieves up to five relevant public source excerpts (2,400 characters each) from at most 400 activity candidates. The server constructs an allowlist of title, time, location, deadline and source excerpt. It never serializes profile, verification notes, schedule, account or HCMUS sync records.

Uses the AI provider/key/model already saved under Settings (`drl_settings.ai`). Defaults match the existing provider choices: Gemini, OpenRouter or Local. Missing key produces a setup link and does not send a request. **Local is explicitly deterministic lookup, not generative AI**; it does not call an external provider and the client does not send an API key for it.

### Privacy and security

- A user send is explicit consent to submit that question/context to the selected provider using their API quota. The UI discloses this and that provider processing policies are separate.
- LocalStorage key storage is the existing Settings behavior, not a new server secret store. The chat endpoint uses the key for that request only; does not persist chat/key to DB and never returns the key.
- Conversation lives only in the current app/tab memory; refresh clears it. Closing/reopening preserves it, choosing another context or clearing chat resets it.
- Same-origin `/api/v1/chat`, fixed allowlisted provider endpoints, bounded message lengths/history/output, four concurrent provider slots, connect/read timeouts 4/35s. No automatic retries.
- Chat is read-only, has no executable tools, never registers/marks attendance/changes scores. Source material is treated as untrusted data in the provider prompt.
- Responses render as React text with a small safe bold formatter, never raw HTML. Only server-selected safe http(s) source URLs become links. Provider-generated URLs are not auto-linked.
- Source drawer is labeled **Tài liệu đã gửi kèm**, not a claim that every line of the answer was independently verified. AI can make errors; the source/rulebook warning remains visible.
- Abort/dismiss: Stop cancels browser waiting and ignores late responses; it cannot guarantee cancellation or zero charges at the provider. Closing alone preserves the pending request. Repeated submit is single-flight.
- Escape closes with focus return; expansion, draft preservation on errors, source links, topic switching, reset and mobile-safe layout are functional. Native dialogs elsewhere remain above the nonmodal chat.

### Configuration

Open **Cài đặt → AI**, select provider, enter your own API key and optionally the provider's model identifier, then Save. Never put a real key in Git or chat screenshots. The backend does not use a hidden platform key or fallback to simulated AI responses.

### Verification

- Production Vite build and 26 Node tests pass.
- 37 targeted Python tests pass, including overview/source/catalog/job/automatic-collection and ten chat tests with mocked providers/temp DBs.
- All 18 browser suites pass, including new discovery/chat coverage at 320–1440px in both themes and existing activity/map/morph/blank-exit, navigation, tutorial, collection, banners, settings and account regressions.
- New browser coverage includes no-key/no-send, explicit scope payload, single-flight, stopping/late-response rejection, source/HTML safety, error/draft preservation, close/reopen/reset, expand, focus and no unintended writes.
- Full Python suite: 183 pass, seven fail in pre-existing `tests/test_core.py` event extraction/date-sensitive/pathway cases. The identical seven failures were reproduced before these changes against the earlier public baseline. Do not describe the full suite as green.
- Real provider responses/charges and production deployment are **not** verified by fixture tests. No real keys or provider calls were used during development tests.

## Reversibility

The summary/API correction is committed separately from the new discovery/chat interface. Revert the discovery/chat feature commit to remove that trial while retaining the source-preview correction, without database migrations, resets or force-pushes.
