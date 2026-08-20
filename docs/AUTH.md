# VocaForge Authentication Guide

## 1. Current Architecture

Authentication library: **Better Auth**.

Current verified foundation:

- Better Auth is installed.
- Email/password authentication is enabled.
- Better Auth uses the Prisma adapter.
- Authentication IDs use UUIDs.
- The catch-all auth API route is served through `/api/auth/[...auth]`.
- `GET /api/auth/get-session` has already been tested successfully.
- An unauthenticated request returning `null` is expected and confirms that the auth API
  route is reachable.

Known important files to inspect before auth changes:

- `src/lib/prisma.ts`
- `src/lib/auth.ts`
- `src/lib/auth-client.ts`
- `src/app/api/auth/[...auth]/route.ts`
- `prisma/schema.prisma`

Do not recreate this foundation before checking the existing implementation.

## 2. Auth Data Model

The current Prisma schema uses Better Auth-compatible core models:

- `User` -> `users`
- `Session` -> `sessions`
- `Account` -> `accounts`
- `Verification` -> `verifications`

Older project references used tables such as `oauth_accounts` and `auth_tokens`. Those
are historical/reference designs and must not replace the live Better Auth schema.

### User

The VocaForge `User` is the Better Auth user extended with product fields such as role,
status, onboarding state, and leaderboard visibility.

Default role is `LEARNER`.

### Account and passwords

Email/password credentials are managed by Better Auth through its account model.
Passwords must be hashed by the authentication library. Never:

- store plaintext passwords;
- put a password field on the domain `User` merely for convenience;
- manually compare plaintext credentials in application code;
- print password/hash values during debugging.

### Session

Sessions are Better Auth sessions. Application code should use Better Auth server/client
APIs rather than creating a second JWT/session system alongside it.

### Verification

Use Better Auth's verification mechanisms for email verification and password recovery
when those features are scheduled. Do not add a parallel legacy token table.

## 3. Current Authentication Milestone

The completed base milestone is:

`Register -> Login -> Authenticated Session -> Protected Dashboard -> Logout`

Backlog item G-05 extends that flow with required email verification:

`Register -> Check email -> Verify email -> Login -> Protected Dashboard -> Logout`

Backlog items G-08 and G-09 add password recovery through Better Auth's core email and
password APIs:

`Forgot password -> Check email -> Reset password -> Login`

Sprint 2 item L-11 adds authenticated password changes:

`Authenticated user -> Security settings -> Change password -> Continue current session`

### Implemented scope

- Register page/form.
- Login page/form.
- Email/password sign-up/sign-in through the existing Better Auth setup.
- Session-aware UI/redirect behavior.
- Protected dashboard route/page.
- Server-side protection where appropriate.
- Logout current session.
- Useful validation, loading, and error states.
- Responsive styling consistent with the existing application.
- Verification email delivery through Resend.
- One-time, expiring Better Auth verification records.
- Accessible check-inbox, verifying, success, invalid, expired, and resend states.
- Server-enforced denial of protected learner features until `emailVerified` is true.
- Enumeration-resistant password-reset requests.
- One-time, expiring password-reset links delivered through Resend.
- Password reset with all existing sessions revoked after success.
- Authenticated password changes that verify the current password.
- Revocation of other sessions while rotating and retaining the current session.

### Not in the current milestone

- Google OAuth.
- Logout all devices.
- Account deletion.
- Auth schema redesign.

Those features remain valid broader requirements but are implemented only when a later
task explicitly schedules them.

## 4. Expected Flow

### Registration

1. Guest opens the register page.
2. User enters the fields required by the existing Better Auth email sign-up API,
   normally including display name, email, and password.
3. Client-side validation improves UX, but server/auth-library validation remains
   authoritative.
4. Duplicate/invalid email and invalid password/input errors are displayed without
   leaking sensitive internal details.
5. Successful registration sends a verification email and does not create a session.
6. User is routed to `/verify-email` to check their inbox or request a new link.

Do not invent required profile fields that are not required by the auth API or current
product task.

### Login

1. Guest enters email and password.
2. Use the existing Better Auth email/password sign-in API.
3. Show a non-sensitive failure message for invalid credentials/auth failures.
4. An unverified account is routed to the verification flow and cannot create a normal
   email/password session.
5. On success, route the authenticated user to the dashboard or intended protected
   destination.

The intended destination is accepted only when it is a same-origin internal path. URLs
with another origin, protocol-relative paths, backslashes, or control characters fall
back to `/dashboard`.

Do not build a custom password-query endpoint beside Better Auth.

### Session

- Server-protected pages should read/validate the Better Auth session using the existing
  server integration.
- Client session state can be used for interactive UI, but it must not be the only access
  control for protected data/routes.
- Do not expose session tokens to logs or client code beyond what Better Auth requires.

### Protected Dashboard

- Unauthenticated access must not render protected learner data.
- Redirect unauthenticated users to the login flow, ideally preserving a safe intended
  return destination if the existing app architecture supports it.
- Authenticated users can access the dashboard.
- Role/account-status rules remain server-enforced for protected behavior.

### Login/Register redirects

When appropriate for the existing routing design, an already-authenticated user should
not remain on login/register pages and should be redirected to the authenticated area.

Avoid client-only redirect flicker when the route can be handled server-side.

### Logout

1. Call Better Auth's existing sign-out mechanism.
2. End the current session.
3. Redirect to an appropriate public/login page.
4. A subsequent direct request to the protected dashboard must no longer succeed with
   that logged-out session.

### Forgot and reset password

1. Guest submits an email address on `/forgot-password`.
2. The client calls Better Auth's core `requestPasswordReset` API with a fixed internal
   callback path, `/reset-password`.
3. The public result is generic whether or not the address belongs to an account.
4. For an active account, Better Auth creates a one-time verification record and the
   application sends the generated reset link through Resend.
5. Better Auth validates the token before redirecting to `/reset-password?token=...`.
6. The reset form calls Better Auth's core `resetPassword` API. The token is consumed
   atomically and cannot be reused.
7. A successful reset revokes all of that user's existing sessions and returns the user
   to the login flow.

Reset links expire after one hour. Malformed, expired, or reused links show the same
non-sensitive invalid-link state. Suspended or deactivated accounts do not receive a
reset message, without disclosing their status publicly.

### Change password

1. An authenticated, active, email-verified user opens `/settings/security`.
2. The page checks the Better Auth session and VocaForge account state on the server
   before rendering private content.
3. The user enters the current password, a new password, and confirmation.
4. The client validates the shared 8–128 character policy, matching confirmation, and
   that the new password differs from the current password.
5. The form calls Better Auth's core `changePassword` client API with
   `revokeOtherSessions: true`; application code never reads or writes password hashes.
6. A narrow Better Auth `before` hook also rejects reuse of the current password on the
   server without storing or logging either password.
7. Better Auth verifies the current password, hashes and stores the new password, removes
   the user's existing sessions, creates a replacement session for this device, and
   updates its session cookie.
8. The form clears all password fields and confirms that the current device remains
   signed in while other sessions have been revoked.

Expired or invalid sessions return to `/login` with the safe intended destination. An
incorrect current password is reported beside that field without exposing provider or
database details.

## 5. Validation and Error Handling

- Validate untrusted form input.
- Reuse Zod if it is already the project validation convention.
- Do not rely exclusively on browser HTML validation.
- Keep loading/submitting state visible and prevent accidental duplicate submissions.
- Do not reveal whether internal DB records, account-provider rows, hashes, or session
  tokens exist.
- Do not log secrets or raw credentials.

Before introducing a new validation/form dependency, inspect `package.json` and existing
components. Reuse the current stack whenever possible.

## 6. Authorization and Account State

Authentication answers who the user is; VocaForge authorization additionally considers
domain fields such as:

- `role`: `LEARNER | ADMIN`
- `status`: `ACTIVE | SUSPENDED | DEACTIVATED`

Do not treat hiding a client-side button as authorization.

Admin operations must be checked server-side. Personal learner resources must be scoped
to the authenticated learner.

If the current Better Auth configuration does not yet enforce suspended/deactivated
account policy at sign-in/session time, report that as an authorization gap and implement
it only within the task's scope; do not redesign the auth schema to solve it.

## 7. Email Verification Requirement

The Functional Specification marks Verify Email as MVP. G-05 implements it using the
installed Better Auth `1.6.26` email OTP plugin in link mode:

- `overrideDefaultEmailVerification: true` stores hashed tokens in the existing Better
  Auth `Verification` model instead of adding an auth token table.
- Tokens are generated from 32 cryptographically random bytes, expire after one hour,
  rotate on resend, and can be consumed only once.
- Verification permits at most three failed token attempts.
- Registration and resend use a server action that asks Better Auth's server-only API to
  create the OTP, then awaits Resend directly. The UI only reports success after Resend
  accepts the request instead of relying on the background email callback.
- Sending is limited to three requests per 60 seconds by the server action; the UI also
  blocks rapid duplicate submission for 60 seconds.
- The public resend response is deliberately generic so it does not reveal whether an
  account exists.
- Unused email OTP sign-in, password-reset, and email-change routes remain disabled.

Verification policy: learners must verify before protected learner features are
available. Email/password sign-in requires verification, and `/dashboard` independently
checks `emailVerified` on the server. This is authorization behavior, not merely a client
redirect.

Resend delivers the message through its HTTPS API. Verification links are built from
`BETTER_AUTH_URL`; production must use HTTPS. No development-only mail transport or fake
production sender is configured.

## 8. Password Recovery Configuration

Password recovery uses the installed Better Auth `1.6.26` core email/password support:

- `emailAndPassword.sendResetPassword` handles delivery with the existing Resend helper.
- `emailAndPassword.resetPasswordTokenExpiresIn` is 3,600 seconds.
- `emailAndPassword.revokeSessionsOnPasswordReset` is enabled.
- Better Auth's `/request-password-reset` rate limit permits three requests per 60
  seconds; the form also blocks rapid duplicate submissions for 60 seconds.
- Better Auth stores reset records in the existing `Verification` model using its
  `reset-password:` identifier convention. No parallel token table is used.

The email link origin is validated against `BETTER_AUTH_URL`, and the application never
accepts a user-supplied external reset callback. Delivery failures are not returned in a
way that reveals whether an account exists.

## 9. Authenticated Password Change

L-11 uses the installed Better Auth `1.6.26` `/change-password` endpoint through
`authClient.changePassword`. The official request includes `currentPassword`,
`newPassword`, and `revokeOtherSessions: true`.

Password policy remains consistent across registration, recovery, and authenticated
change flows: a password must contain 8–128 characters. Client validation improves
feedback, while Better Auth remains authoritative for current-password verification and
server-side length limits. A scoped Better Auth request hook enforces that the new
password differs from the current password even when the client is bypassed. The endpoint
is protected by Better Auth's authoritative session middleware and its default
change-password rate limit of three requests per ten seconds.

With `revokeOtherSessions: true`, Better Auth revokes all stored sessions and immediately
creates a replacement session/cookie for the current device. This is the library's
official behavior and is not a separate logout-all-devices feature or a direct Prisma
session mutation.

## 10. Google OAuth

Google sign-in is Phase 2 in the Functional Specification and is intentionally deferred.

Do not:

- add Google provider credentials;
- edit environment files for Google OAuth;
- add OAuth UI;
- run auth schema generation;
- alter working email/password auth in preparation for Google;

unless the task explicitly requests Google OAuth.

## 11. Secrets and Environment

- Never print or copy secret values from `.env*`.
- Never commit auth secrets, database URLs, OAuth secrets, session tokens, or password
  material.
- `DATABASE_URL` is the pooled Neon runtime connection.
- `DIRECT_URL` is for Prisma migration access.
- Use the environment conventions already present in the repository.
- Email verification requires `RESEND_API_KEY` and `AUTH_EMAIL_FROM` in addition to
  `BETTER_AUTH_URL`. `AUTH_EMAIL_FROM` must use a sender/domain verified in Resend.
- Password recovery reuses those same variables. `AUTH_EMAIL_REPLY_TO` is optional and,
  when set, is applied to authentication emails.

## 12. Database Safety

Auth work must not:

- run `prisma migrate reset`;
- drop/recreate the database;
- delete migrations;
- run `npx auth generate` unless explicitly requested for a justified future change;
- recreate old `oauth_accounts`/`auth_tokens` tables;
- modify unrelated domain models.

The current auth milestone should work with the existing schema.

## 13. Verification Checklist

For the current auth milestone, verify at minimum:

- Register rejects invalid input appropriately.
- A valid new user can register.
- Registration triggers delivery of a verification link without creating a session.
- A valid, unused link sets `emailVerified` and permits login.
- Expired, malformed, and reused links fail safely.
- Resend rotates the token, suppresses rapid duplicates, and uses enumeration-resistant
  response copy.
- Password storage is handled by Better Auth rather than plaintext application logic.
- Valid credentials can log in.
- Invalid credentials fail safely.
- Authenticated session is recognized.
- Unauthenticated dashboard access is denied/redirected.
- Authenticated dashboard access succeeds.
- Authenticated users are redirected away from login/register when appropriate.
- Logout ends the current session.
- Dashboard access fails again after logout.
- Forgot-password rejects invalid input and returns generic copy for valid requests.
- A valid reset link changes the password and revokes prior sessions.
- Expired, malformed, and reused reset links fail safely.
- Reset requests are rate-limited and guarded against accidental duplicate submission.
- Unauthenticated users cannot render `/settings/security`.
- Change-password requires the correct current password and enforces the shared password
  policy.
- A successful change clears password fields, keeps the current device signed in, and
  revokes other sessions.
- The old password can no longer sign in and the new password can.
- Relevant lint/type/build/tests pass, or remaining failures are explained.

## 14. Later Authentication Roadmap

After the basic flow is stable, later tasks may add:

1. Google OAuth.
2. Advanced session/account controls when prioritized.

Do not bundle these into the current milestone without instruction.
