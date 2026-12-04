# Character rooms, Settings redesign, and retirement of Firebase Auth

Baseline: `4ec22e7`, tag `ui-before-character-settings-20261130`.

## Original character costumes

Each section passes an explicit role to the existing interactive whale. Local SVG
costumes and body gradients make the mascot itself different, in addition to the
existing room illustration. Idle movement and tap poses vary by role. The main
Dashboard retains its original blue ocean Buddy. No external character artwork,
SDK, audio download or new UI dependency is required.

Settings offers a nine-role preview, theme controls, a persistent motion switch,
Google connection status, and the existing locally stored AI configuration.
Role preview is temporary: it does not override other pages' assigned characters.
OS reduced-motion and the application's motion-off setting remain authoritative.

## Firebase removed, not just hidden

- Removed frontend Firebase SDK dependency, service and error messages.
- Removed Firebase configuration schema, configuration routes, token verifier,
  sign-in route and related Settings forms.
- Existing SQLite users, app settings, sessions and activity data are NOT deleted.
  A stored old Firebase configuration is inert; it is never loaded or sent out.
- Username/password auth and direct Google Identity Services remain.
- Linking Google now requires a real Google credential, not an email-only form.
- Direct Google login rejects an unverified email. A verified Google account with
  a matching email can reuse an existing legacy identity through the existing
  email-match flow, retaining the user's ID, username and profile.
- Legacy `fb_` subjects are not advertised as a real direct-Google connection.

## Existing users — deployment consideration

A password created at Firebase is NOT a local DRL Buddy password and cannot be
copied automatically. Accounts using a non-Google email may not have a matching
Google account. Removing this integration can therefore remove their former
login method; do not promise seamless login for every old account.

Before deployment, back up the existing database via the hosting provider and
notify affected users while they still have a session. In Account > Password,
authenticated users without a local password can set one and retain the same
username/account ID. The endpoint requires a session and refuses to overwrite
an existing password. Existing local passwords must be changed with the old one.

After session expiry, users with the corresponding verified Google account can
try direct Google login. Others need owner-assisted recovery after independent
identity verification. There is intentionally no unauthenticated email-based
password reset or automatic account merge by client-supplied email. Never ask
users to send their password. This release does not implement a recovery inbox.

Direct Google login still requires a real Web OAuth client:
`GOOGLE_CLIENT_ID` in Render Environment, with the public website origin
registered in Google Cloud. No Client Secret is needed for this GIS flow.

## Validation and rollback

- `tests/test_auth_without_firebase.py`: isolated SQLite; legacy session,
  first-password protection, verified Google migration, unverified rejection,
  retired routes, local register/login/password change.
- `devtests/character_settings_test.cjs`: mock writes; nine costumes/skins/moves,
  real-token Google-linking UI, Settings forms, reduced motion, both themes/mobile.
- Existing banner, motion, account menu and profile/sync regression tests retained.

The change is an isolated commit. Revert it and redeploy to restore the old UI and
Firebase integration; do not reset/force-push main. Dependencies will be restored
by the normal npm ci build. No schema/data deletion needs reversing. A user who
already migrated to direct Google or set a local password should keep using that
method even after a UI rollback. Keep the authoritative source synchronized with
reverted public files to avoid reintroducing the change on a future export.

## Linked-email and shortcut polish

Direct-Google-linked users now see a read-only email field with a lock and
explanation. The profile API also rejects changing that email while linked;
display name updates and unchanged-email submissions continue to work. Local
accounts (and unmigrated legacy external identities) retain editable email.
The three native security disclosures have rotating chevrons. Account shortcut
anchors have a wrapping-safe moving selection pill, motion-aware smooth scrolling,
keyboard focus transfer, and immediate navigation when reduced motion is enabled.
