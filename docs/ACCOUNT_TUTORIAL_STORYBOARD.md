# Account tutorial GIF — standalone prototype

A roughly 19-second, four-scene recording of the actual interface, with numbered
captions and a spotlight around each relevant control. Not an auto-start tour,
not an authentication test and not an assertion that login is mandatory.

1. From Dashboard, open **Đăng nhập** in the upper-right corner to reach Account.
2. **Google** is one login option. The real user must complete the provider's
   verification themselves. No Google popup or successful login is faked.
3. Alternatively expand **Đăng nhập bằng tài khoản cục bộ** and use credentials
   created at ĐRL Buddy, never HCMUS portal credentials.
4. If there is no local account, choose **Đăng ký**. This is an alternative to
   Google, not an extra required step after using Google.

Recording source: `devtests/record_account_tutorial.cjs`. All application API data
is empty fixture data; third-party GIS is stubbed. All non-GET requests are blocked
and asserted absent. No real names, emails, student records or passwords are
recorded. The recording visibly says it does not perform authentication.

To regenerate frames, run against a local preview with Playwright available:

```
PLAYWRIGHT_MODULE=/path/to/playwright-core TUTORIAL_FRAMES=/path/to/frames \
  node devtests/record_account_tutorial.cjs
```

The sample GIF is delivered separately, not bundled into the website or Git
history. The production page does not show these recording-only captions.
A future tutorial should be opt-in/replayable, skippable, motion-aware, with a
text transcript; it must not imply account-level isolation of shared server data.
