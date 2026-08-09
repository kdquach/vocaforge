# VocaForge - Codex Project Instructions

## Project

VocaForge is a web-based English vocabulary learning platform.

Before changing code, inspect the existing implementation and the relevant project
documentation. Do not assume a feature is missing only because it appears in a task or
document.

## Required Context

For every implementation task:

1. Read this `AGENTS.md`.
2. Read `docs/PROJECT_CONTEXT.md`.
3. Read only the additional focused documentation relevant to the task.
4. Inspect the existing implementation before modifying it.
5. Inspect `package.json` before adding/replacing dependencies or choosing verification
   commands.

Task-specific documentation:

- Authentication work -> `docs/AUTH.md`
- Database/data-model work -> `docs/DATABASE.md`
- Business rules/features -> `docs/REQUIREMENTS.md`
- Original project sources -> `docs/references/`

For database work, always inspect:

- `prisma/schema.prisma`
- relevant files under `prisma/migrations/`

For auth work, inspect at minimum when present:

- `src/lib/prisma.ts`
- `src/lib/auth.ts`
- `src/lib/auth-client.ts`
- `src/app/api/auth/[...all]/route.ts`
- `prisma/schema.prisma`

If documentation and the current verified implementation conflict in a way that changes
business behavior or database design, do not silently choose a new architecture. Explain
the material conflict before making schema-level or destructive changes.

## Source Hierarchy

Use sources in this order:

1. Explicit current task from the user.
2. Current verified implementation and `prisma/schema.prisma` for working runtime/schema
   details.
3. `docs/PROJECT_CONTEXT.md`.
4. Relevant focused docs: `docs/REQUIREMENTS.md`, `docs/DATABASE.md`, `docs/AUTH.md`.
5. Original documents under `docs/references/`.

The original Functional Specification remains authoritative for the intended product
scope and function priorities. The current Prisma schema is authoritative for the
runtime database structure already adapted to Better Auth.

## Technology Stack

- Next.js
- TypeScript
- App Router
- Tailwind CSS
- shadcn/ui
- Better Auth
- Prisma 7.9.1
- PostgreSQL on Neon
- Zod
- Vercel target deployment

Do not replace these technologies unless explicitly requested.

## Product Priorities

The Functional Specification uses:

- MVP: core end-to-end product.
- Phase 2: enhancements after MVP.
- Advanced: optional AI/automation/anti-abuse capabilities.

Keep implementation scoped to the current task. Do not implement Phase 2/Advanced work
merely because related schema/models already exist.

## Authentication

VocaForge uses Better Auth.

Current decisions:

- Email/password authentication is enabled.
- Better Auth uses the Prisma adapter.
- IDs use UUID.
- Better Auth API is served through `/api/auth/[...all]`.
- `/api/auth/get-session` has already been verified.
- The live auth schema uses `User`, `Session`, `Account`, and `Verification`.
- Google OAuth is deferred.

Do not:

- replace Better Auth;
- build a second custom JWT/session system;
- regenerate the authentication schema casually;
- run `npx auth generate` unless explicitly requested and justified;
- store plaintext passwords;
- add Google OAuth unless the task explicitly requests it.

Use `docs/AUTH.md` for current auth milestone boundaries and expected flow.

## Database

The live schema is `prisma/schema.prisma` and currently contains 29 models.

Important database facts:

- Initial migration has already been applied.
- Prisma Client has already been generated.
- `DATABASE_URL` is the pooled Neon runtime connection.
- `DIRECT_URL` is the direct Neon migration connection.
- Older ERD/SQL references use `oauth_accounts` and `auth_tokens`; the current Better
  Auth-adapted Prisma schema instead uses `users`, `sessions`, `accounts`, and
  `verifications`.

Never expose, print, copy, or commit secret values from environment files.

Do not:

- run `prisma migrate reset`;
- drop/recreate the database;
- delete existing migrations;
- rewrite working Prisma auth models to match the older ERD/SQL;
- make unrelated schema changes as part of a UI/feature task.

Before changing `prisma/schema.prisma`, determine whether the requested behavior truly
requires a schema change. If a material/destructive schema change is necessary, explain
it before performing destructive actions.

## Core Business Rules

- Vocabulary lifecycle: `NEW -> LEARNING -> REVIEWING -> MASTERED`.
- `MASTERED` may return to a denser review schedule after a lapse.
- `UserVocabulary` is the source of truth for current learner-specific SRS state.
- `ReviewLog` is historical review data and should be append-oriented.
- `Total Learned Vocabulary = LEARNING + REVIEWING + MASTERED`.
- Browsing/searching/opening vocabulary detail does not increment Total Learned.
- Vocabulary <-> Topic is many-to-many through `VocabularyTopic`.
- Deck <-> Vocabulary is many-to-many through `DeckVocabulary`.
- Removing vocabulary from a deck must not erase independent learner progress/history.
- Shared content with learner history should normally be deactivated rather than
  hard-deleted.
- Weekly/monthly leaderboard ranking is derived from time-windowed activity/XP rather
  than stored as permanent rank on `User`.
- `UserDailyStat` is derived/cache-style data; underlying events/history remain the
  authoritative activity records.

Read `docs/REQUIREMENTS.md` and `docs/DATABASE.md` before changing these rules.

## Engineering Rules

- Use TypeScript properly; avoid `any` unless there is a justified reason.
- Follow existing project structure, naming, formatting, and component conventions.
- Reuse existing utilities/components before creating duplicates.
- Prefer server-side authentication/authorization for protected routes/data when
  appropriate; client state alone is not access control.
- Validate untrusted input.
- Do not expose server secrets to client components or logs.
- Do not add dependencies when the existing stack already provides the capability.
- Keep changes scoped to the requested feature.
- Do not rewrite unrelated working code.
- Preserve user-owned/private-resource authorization boundaries.
- For admin features, enforce role checks server-side.

## Dependency Rules

Before adding a dependency:

1. Inspect `package.json` and existing code.
2. Confirm the capability is not already available.
3. Prefer existing project dependencies and conventions.
4. Avoid broad dependency upgrades during a scoped feature task unless required.

## Git Safety

Preserve existing user changes.

Never run destructive Git commands over user work, including:

- `git reset --hard`
- destructive checkout/restore operations

Do not create commits unless explicitly requested.

Inspect the final diff and ensure unrelated files were not modified.

## Database and Secret Safety

Never expose `.env` secret values in output, documentation, test fixtures, screenshots,
or committed code.

Do not use destructive database actions simply to make tests or local development easier.
Prefer non-destructive verification against the existing project setup.

## Verification

After implementation:

1. Identify the repository's actual scripts from `package.json`.
2. Run the relevant available lint/type/build/test checks for the changed area.
3. Fix problems caused by the implementation.
4. Inspect the final diff.
5. If a check cannot run because of an external/manual prerequisite, report the exact
   blocker without pretending the check passed.

Do not invent script names that are not present in `package.json`.

## Definition of Done

A task is complete only when:

1. Requested behavior is implemented end-to-end within the agreed scope.
2. Existing architecture and product rules are respected.
3. Relevant validation, loading, empty, and error states are handled where applicable.
4. Authentication/authorization is enforced at the correct boundary.
5. Relevant checks pass, or remaining failures are clearly explained.
6. No unrelated working code or user changes were overwritten.
7. The final response reports:
   - what was implemented;
   - files created/modified;
   - verification performed;
   - any remaining/manual steps.

## Current Milestone

At the time these instructions were prepared, the next engineering milestone is:

`Register -> Login -> Authenticated Session -> Protected Dashboard -> Logout`

For that milestone:

- reuse the existing Better Auth foundation;
- do not redesign the database;
- do not add Google OAuth;
- do not bundle email verification or password recovery unless explicitly requested;
- implement useful validation/loading/error states;
- prefer server-side route/data protection where appropriate;
- verify the complete login/logout/protected-route behavior.
