# VocaForge Project Context

## 1. Product Overview

VocaForge is a web-based English vocabulary learning platform built as a full-stack portfolio project.

The product focuses on a complete learning loop rather than simple vocabulary browsing:

`Discover vocabulary -> Add to learning -> Learn -> Active Recall / Flashcard -> Spaced Repetition -> Quiz -> Progress`

Primary human actors:

- **Guest**: explores public content and uses authentication flows.
- **Learner**: the main actor; learns vocabulary, reviews due words, takes quizzes, and tracks progress.
- **Admin**: manages users, vocabulary content, topics, and platform operations.

Supporting services may include Dictionary API, Text-to-Speech, AI Service, Email Service, and Scheduler/Job Worker. These are supporting actors, not primary end users.

## 2. Product Priorities

The Functional Specification defines three priority levels:

- **MVP**: core functionality required for an end-to-end deployable portfolio product.
- **Phase 2**: UX, progress, social, and gamification enhancements after the MVP is stable.
- **Advanced**: AI, automation, anti-abuse, and other optional capabilities.

Implementation should prioritize the MVP learning loop before Phase 2 or Advanced work unless a task explicitly says otherwise.

### MVP direction

The intended MVP includes:

- Authentication, profile, and basic learning preferences.
- Vocabulary discovery/detail, Topic and CEFR filters, My Vocabulary, and Decks.
- Flashcards, Active Recall, and Spaced Repetition using Again/Hard/Good/Easy ratings.
- Basic quizzes and review of incorrect answers.
- Today Dashboard, daily goal, streak, and progress statistics.
- Admin management for users, vocabulary, and topics, using deactivation where history must be preserved.

Google sign-in, richer gamification, leaderboard, writing practice, and AI features are not part of the current authentication task unless explicitly requested.

## 3. Current Technology Stack

- Next.js
- TypeScript
- App Router
- Tailwind CSS
- shadcn/ui
- Better Auth
- Prisma 7.9.1
- PostgreSQL hosted on Neon
- Zod
- Vercel target deployment

Do not replace these technologies unless a task explicitly requests an architectural change.

## 4. Current Verified Development State

The following foundation has already been completed and should not be recreated:

- Next.js application initialized.
- Neon PostgreSQL project/database configured.
- Prisma configured.
- Current Prisma schema contains 29 models.
- Initial Prisma migration already applied successfully.
- Prisma Client generated successfully.
- Application -> Prisma -> Neon connection tested successfully.
- Better Auth installed and configured with the Prisma adapter.
- Better Auth IDs configured as UUIDs.
- Email/password authentication enabled.
- Better Auth catch-all API route configured at `/api/auth/[...all]`.
- `GET /api/auth/get-session` tested successfully.

Verified unauthenticated behavior:

```json
null
```

This `null` response is expected when no session exists and confirms that the Better Auth API route is reachable.

## 5. Current Authentication State

Authentication library: **Better Auth**.

Current authentication scope:

- Email/password is enabled.
- Prisma adapter is in use.
- IDs use UUID.
- Session handling is provided by Better Auth.
- Google OAuth is planned for a later phase and is not yet part of the current implementation.

Important implementation files should be inspected before auth changes:

- `src/lib/prisma.ts`
- `src/lib/auth.ts`
- `src/lib/auth-client.ts`
- `src/app/api/auth/[...all]/route.ts`
- `prisma/schema.prisma`

Current next milestone:

`Register -> Login -> Authenticated Session -> Protected Dashboard -> Logout`

Expected behavior for this milestone:

1. Guest can register with valid email/password data.
2. Guest can log in with valid credentials.
3. Successful authentication creates/uses a Better Auth session.
4. Unauthenticated users cannot access protected dashboard routes.
5. Authenticated users can access the protected dashboard.
6. Logout terminates the current session and protected routes become inaccessible again.

Features such as Google OAuth, forgot/reset password, and email verification belong to the broader functional scope, but they should only be implemented when specifically scheduled.

## 6. Database Source of Truth

The live application schema is:

`prisma/schema.prisma`

It is the source of truth for the current database structure used by the application.

The current Prisma schema contains **29 models**:

1. User
2. Session
3. Account
4. Verification
5. Topic
6. Vocabulary
7. VocabularySense
8. VocabularyExample
9. VocabularyCollocation
10. VocabularyRelation
11. VocabularyTopic
12. UserLearningPreference
13. UserInterestedTopic
14. PlacementTestAttempt
15. UserVocabulary
16. Deck
17. DeckVocabulary
18. LearningSession
19. LearningSessionItem
20. ReviewLog
21. QuizAttempt
22. QuizAttemptItem
23. WritingAttempt
24. XpTransaction
25. Achievement
26. UserAchievement
27. UserDailyStat
28. Notification
29. AdminAuditLog

### Important authentication-schema note

Older/reference database documents may describe authentication with tables such as `oauth_accounts` and `auth_tokens`.

The current Prisma implementation has already been adapted for Better Auth and uses the Better Auth-compatible core models/tables:

- `User` / `users`
- `Session` / `sessions`
- `Account` / `accounts`
- `Verification` / `verifications`

If the older SQL/ERD conflicts with the current Prisma schema on authentication structure, **do not change Prisma back to the older auth design**. Inspect the existing Better Auth implementation first. The current Prisma schema and working application implementation take precedence for runtime schema details.

Do not recreate, reset, or destructively migrate the database simply to make older reference documents match the current Better Auth schema.

## 7. Core Domain Rules

The following rules come from the current Functional Specification and ERD and must be preserved unless requirements are intentionally revised.

### Vocabulary lifecycle

Vocabulary learning state follows:

`NEW -> LEARNING -> REVIEWING -> MASTERED`

`MASTERED` is not necessarily permanent. If a learner forgets a word, the SRS policy may return it to a denser review schedule.

### User vocabulary is the SRS source of truth

`UserVocabulary` is the core User <-> Vocabulary relationship for a learner's current learning/SRS state.

It stores current state such as learning status and review scheduling information. Vocabulary content itself must not be used to store per-user learning progress.

### Review history

`ReviewLog` is append-oriented historical review data. It records review actions and should not replace the current state stored in `UserVocabulary`.

### Total Learned Vocabulary

`Total Learned Vocabulary = LEARNING + REVIEWING + MASTERED`

Simply viewing a vocabulary detail page or browsing vocabulary must **not** increase this metric.

### Topics and decks

- Vocabulary <-> Topic is many-to-many through `VocabularyTopic`.
- Deck <-> Vocabulary is many-to-many through `DeckVocabulary`.
- Removing a vocabulary from a deck must not automatically erase the learner's vocabulary learning history.

### Shared content deletion

Shared vocabulary/topic content with existing learning history should normally be deactivated rather than hard-deleted, so historical learner data is not broken.

### Leaderboard and XP

- Weekly/monthly ranking should be derived from time-windowed XP/activity rather than a permanent rank stored on `User`.
- All-time ranking may use cumulative learning metrics and XP.
- `UserDailyStat` is a derived/cache-style summary for dashboard, streak, and heatmap use; event/history tables remain authoritative for underlying activity.

Leaderboard is Phase 2 unless a task explicitly brings it forward.

## 8. Database Connections and Secrets

Database environment responsibilities:

- `DATABASE_URL` -> pooled Neon connection used at application runtime.
- `DIRECT_URL` -> direct Neon connection used for Prisma migration workflows.

Environment variable values are secrets.

Never print, copy into documentation, expose to client code, or commit secret values from `.env` or related environment files.

## 9. Documentation Hierarchy

Use project sources in this order when implementing code:

1. **Current task requirements** -- the explicit task being implemented.
2. **Current working implementation and `prisma/schema.prisma`** -- source of truth for code/runtime/schema details already verified to work.
3. **`docs/PROJECT_CONTEXT.md`** -- stable summary of project decisions and current progress.
4. **`docs/REQUIREMENTS.md`, `docs/DATABASE.md`, `docs/AUTH.md`** -- focused project documentation when present.
5. **Original documents under `docs/references/`** -- detailed product and historical design references.

Original/reference documents currently available include:

- Functional Specification for the Vocabulary Learning Platform.
- Vocabulary Learning Platform ERD.
- PostgreSQL DDL/reference schema.

If a reference document conflicts with verified current implementation, do not silently rewrite working code. Determine whether the difference is intentional/current (for example, the Better Auth schema adaptation) and report material ambiguities before making schema-level or destructive changes.

## 10. Current Roadmap

### Completed foundation

`Next.js -> Neon -> Prisma -> Initial Migration -> Prisma Client -> Better Auth API`

### Completed authentication milestones

Email/password registration, email verification, login/session handling, password
recovery, authenticated password change, protected Dashboard access, and logout are
implemented. Google OAuth remains deferred.

### Product development direction

After authentication, continue toward the MVP learning loop:

`Onboarding / Preferences -> Vocabulary Discovery -> My Vocabulary / Decks -> Learning / Flashcards -> SRS Reviews -> Quiz -> Today Dashboard / Progress -> Admin MVP`

The initial onboarding foundation is implemented on `/onboarding`: current CEFR level,
daily vocabulary goal, and active Topic interests are saved atomically before
`onboardingCompletedAt` is set. Completed learners can update those same values on
`/settings/learning`. Placement testing and later preference fields remain outside this
milestone. See `docs/ONBOARDING.md` and `docs/LEARNING_PREFERENCES.md`.

The initial Topic catalog is defined by the Functional Specification as Education,
Environment, Technology, Health, Work, and Society. A repository bootstrap command is
available in dry-run and explicit apply modes; it is non-destructive and is not part of
the production build.

The initial Vocabulary content baseline is stored as the VocaForge Internal Editorial
Catalog. Version 1 contains 120 SYSTEM Vocabulary entries, evenly assigned across the six
approved Topics, with original Vietnamese meanings and no invented IPA/audio metadata.
Its bootstrap command is dry-run by default and requires explicit reviewed approval
before production apply. See `docs/VOCABULARY_CATALOG.md`.

Phase 2 and Advanced features should follow only after the core MVP is stable or when explicitly prioritized.

## 11. Current Task Boundary

The Sprint 3 learner foundation includes onboarding plus L-08 View Profile and L-09 Edit
Profile. Profile routes reuse the existing authentication/session guards, derive metrics
from current learning data, and permit only display-name updates. L-116 adds separate
editing for CEFR level, daily vocabulary goal, and active Topic interests on
`/settings/learning`. Placement testing, IELTS targets, study-time preferences,
avatar/email changes, and the vocabulary-learning/SRS flow remain separate future
tasks. See `docs/PROFILE.md` and `docs/LEARNING_PREFERENCES.md`.
