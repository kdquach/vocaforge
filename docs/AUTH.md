# VocaForge Authentication Guide

## 1. Current Architecture

Authentication library: **Better Auth**.

Current verified foundation:

- Better Auth is installed.
- Email/password authentication is enabled.
- Better Auth uses the Prisma adapter.
- Authentication IDs use UUIDs.
- The catch-all auth API route is served through `/api/auth/[...all]`.
- `GET /api/auth/get-session` has already been tested successfully.
- An unauthenticated request returning `null` is expected and confirms that the auth API
  route is reachable.

Known important files to inspect before auth changes:

- `src/lib/prisma.ts`
- `src/lib/auth.ts`
- `src/lib/auth-client.ts`
- `src/app/api/auth/[...all]/route.ts`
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

The immediate implementation milestone is:

`Register -> Login -> Authenticated Session -> Protected Dashboard -> Logout`

This is deliberately smaller than the complete authentication MVP.

### In scope now

- Register page/form.
- Login page/form.
- Email/password sign-up/sign-in through the existing Better Auth setup.
- Session-aware UI/redirect behavior.
- Protected dashboard route/page.
- Server-side protection where appropriate.
- Logout current session.
- Useful validation, loading, and error states.
- Responsive styling consistent with the existing application.

### Not in the current milestone

- Google OAuth.
- Email verification UX/workflow.
- Forgot password.
- Reset password.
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
5. Successful registration establishes or transitions into the session behavior
   supported by the configured Better Auth flow.
6. User is routed to the intended authenticated destination.

Do not invent required profile fields that are not required by the auth API or current
product task.

### Login

1. Guest enters email and password.
2. Use the existing Better Auth email/password sign-in API.
3. Show a non-sensitive failure message for invalid credentials/auth failures.
4. On success, route the authenticated user to the dashboard or intended protected
   destination.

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

The Functional Specification marks Verify Email as MVP, and the Prisma `User` includes
`emailVerified`.

However, email verification is **not** part of the first Register/Login/Dashboard/Logout
milestone. Do not block the current milestone by inventing a mail provider or verification
workflow unless the task explicitly expands scope.

When email verification is later implemented, use Better Auth-supported mechanisms and
the configured email service rather than the older `auth_tokens` reference design.

## 8. Google OAuth

Google sign-in is Phase 2 in the Functional Specification and is intentionally deferred.

Do not:

- add Google provider credentials;
- edit environment files for Google OAuth;
- add OAuth UI;
- run auth schema generation;
- alter working email/password auth in preparation for Google;

unless the task explicitly requests Google OAuth.

## 9. Secrets and Environment

- Never print or copy secret values from `.env*`.
- Never commit auth secrets, database URLs, OAuth secrets, session tokens, or password
  material.
- `DATABASE_URL` is the pooled Neon runtime connection.
- `DIRECT_URL` is for Prisma migration access.
- Use the environment conventions already present in the repository.

## 10. Database Safety

Auth work must not:

- run `prisma migrate reset`;
- drop/recreate the database;
- delete migrations;
- run `npx auth generate` unless explicitly requested for a justified future change;
- recreate old `oauth_accounts`/`auth_tokens` tables;
- modify unrelated domain models.

The current auth milestone should work with the existing schema.

## 11. Verification Checklist

For the first auth milestone, verify at minimum:

- Register rejects invalid input appropriately.
- A valid new user can register.
- Password storage is handled by Better Auth rather than plaintext application logic.
- Valid credentials can log in.
- Invalid credentials fail safely.
- Authenticated session is recognized.
- Unauthenticated dashboard access is denied/redirected.
- Authenticated dashboard access succeeds.
- Authenticated users are redirected away from login/register when appropriate.
- Logout ends the current session.
- Dashboard access fails again after logout.
- Relevant lint/type/build/tests pass, or remaining failures are explained.

## 12. Later Authentication Roadmap

After the basic flow is stable, later tasks may add:

1. Email verification.
2. Forgot/reset password.
3. Change password if not already covered by the account area.
4. Google OAuth.
5. Advanced session/account controls when prioritized.

Do not bundle these into the current milestone without instruction.
