# Activity detail: readable text + opt-in Google Maps

## Readability

Activity detail (including its full-source and map dialogs) uses a minimum 12px font, including uppercase metadata, form labels, score explanation, participation note and footer. Larger titles/body/score are retained. The scope is the activity scene, not a global font reset.

- Light secondary text uses `#475569`.
- Dark secondary text uses `#94A3B8`; organizer/end-time use brighter `#CBD5E1`.
- The participation warning uses 1.85 line height, including short desktop viewports.
- Short desktop layouts reclaim padding and align the collapsed full-address disclosure inline; they never shrink type, crop content or hide overflow. The existing default long-title/notes fixtures still fit 1366×768.

## Maps

The location fact includes **Bản đồ** plus a Google Maps search link for a usable saved venue. The modal offers an embedded map, the full literal venue, an external **Mở Google Maps** link and a **Chỉ đường** link.

- The query comes solely from the full saved location, not its shortened display text. No room/campus/coordinate is inferred.
- Empty/placeholder locations, room-only identifiers and online meeting venues/URLs do not get a guessed map. Mixed online/offline text is conservatively left to the source.
- Maps is a literal search, not a verified geocode. The dialog explicitly asks users to check room/floor against the source.
- No API key, account connector, OAuth or app geolocation is needed. External directions can request location in Google Maps itself, outside the app.
- No iframe or Google request is created until the user opens the map. Closing unloads the frame. Links are HTTPS with encoded query parameters and `noopener noreferrer`; the sandboxed iframe sends no referrer.
- Google may be unavailable or blocked by the browser/network; direct search/directions links remain available. An external map's own controls are not styled by the app.
- Native dialog supplies modal keyboard behavior, Escape dismissal and return focus. Its backdrop can dismiss it; it does not change the activity form or save data. Mobile controls have 44px touch height.

## Tests / rollback

```
npm --prefix frontend run build
node --test tests/*.test.mjs
PLAYWRIGHT_MODULE=/path/to/playwright-core node devtests/activity_readability_map_test.cjs
PLAYWRIGHT_MODULE=/path/to/playwright-core node devtests/activity_brief_test.cjs
```

Browser coverage checks computed font minimum, light/dark secondary colors and warning line height at 320–1440px, external link query/encoding, no pre-load, responsive dialog bounds, close/Escape/focus restoration, iframe unload and unchanged form. Google frame responses are mocked, so these tests do not assert a real geocode/map-service result. All API mutations are blocked or mocked. Existing activity brief/morph/blank-exit, mobile, tutorial and collection regressions must remain passing.

Isolated UI commit. Revert with `git revert` if needed; no history reset/force-push. No backend, authentication or stored activity data changes.
