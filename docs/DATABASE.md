# VocaForge Database Guide

## 1. Source of Truth

The live application schema is:

`prisma/schema.prisma`

It is the source of truth for the current runtime database structure.

Reference database documents are kept under `docs/references/`, including the older
ERD and PostgreSQL DDL. They are valuable for domain intent, relationships, indexes, and
business rules, but they do not override intentional changes already made in the live
Prisma schema.

Most importantly, the older ERD/SQL authentication design used `oauth_accounts` and
`auth_tokens`. The live Prisma schema has already been adapted for Better Auth and uses
`users`, `sessions`, `accounts`, and `verifications` instead. Do not revert this change.

## 2. Platform

- Database: PostgreSQL hosted on Neon.
- ORM: Prisma 7.9.1.
- IDs: UUID for primary domain/auth entities.
- Initial migration has already been applied.
- Prisma Client has already been generated.
- Current schema contains 29 Prisma models.

Connection responsibilities:

- `DATABASE_URL`: pooled Neon connection used at application runtime.
- `DIRECT_URL`: direct Neon connection used for migration workflows.

Never copy, print, document, or commit actual secret values from environment files.

## 3. Current Model Inventory

### Identity / authentication

1. `User` -> `users`
2. `Session` -> `sessions`
3. `Account` -> `accounts`
4. `Verification` -> `verifications`

### Vocabulary content

5. `Topic`
6. `Vocabulary`
7. `VocabularySense`
8. `VocabularyExample`
9. `VocabularyCollocation`
10. `VocabularyRelation`
11. `VocabularyTopic`

### Learner profile / onboarding

12. `UserLearningPreference`
13. `UserInterestedTopic`
14. `PlacementTestAttempt`

### Personal learning / SRS

15. `UserVocabulary`
16. `Deck`
17. `DeckVocabulary`
18. `LearningSession`
19. `LearningSessionItem`
20. `ReviewLog`

### Quiz / writing

21. `QuizAttempt`
22. `QuizAttemptItem`
23. `WritingAttempt`

### Gamification / progress

24. `XpTransaction`
25. `Achievement`
26. `UserAchievement`
27. `UserDailyStat`

### Notifications / administration

28. `Notification`
29. `AdminAuditLog`

## 4. Authentication Schema

### User

`User` is both the Better Auth user record and the VocaForge domain user.

Important fields include:

- UUID `id`
- `name` mapped to `display_name`
- unique `email`
- `emailVerified`
- optional `image`
- `role`: `LEARNER | ADMIN`
- `status`: `ACTIVE | SUSPENDED | DEACTIVATED`
- onboarding/leaderboard/domain metadata

Do not create a separate application user table for authentication.

### Session

`Session` stores Better Auth session state, including a unique token, expiry, optional IP
address and user agent, and the owning user relation.

Session lifecycle should be managed through Better Auth APIs rather than custom token
tables added by application code.

### Account

`Account` stores Better Auth provider/account data. For email/password authentication,
the credential belongs to the auth account record. Passwords must be handled by Better
Auth and stored as hashes, never as plaintext or copied into `User`.

The pair `(providerId, accountId)` is unique.

### Verification

`Verification` stores Better Auth verification values with an identifier and expiry.
Use Better Auth mechanisms for verification/password-recovery workflows when those
features are implemented; do not recreate the older `auth_tokens` design beside it.

## 5. Domain Relationships and Invariants

### Vocabulary content versus learner state

`Vocabulary` stores shared or learner-owned vocabulary content. It must not contain a
learner's SRS/progress state.

`UserVocabulary` is the User <-> Vocabulary relationship and the source of truth for the
current learner-specific state, including:

- `status`
- favorite flag
- current SRS schedule
- interval/ease data
- learning/review counts

The lifecycle is:

`NEW -> LEARNING -> REVIEWING -> MASTERED`

### Review history

`ReviewLog` records historical review events and before/after scheduling values. It is
historical data, not the current-state replacement for `UserVocabulary`.

For a rating operation, update current SRS state and append the review history in a
single transaction when practical so they cannot diverge.

### Vocabulary structure

- A `Vocabulary` can have multiple senses, examples, collocations, and relations.
- Vocabulary <-> Topic is many-to-many through `VocabularyTopic`.
- `VocabularyRelation` models synonym, antonym, word-family, and related-word links.
- The internal Vocabulary catalog uses deterministic application-level identities for
  idempotent bootstrap because the current schema does not define a unique
  `word + partOfSpeech` constraint. Bootstrap conflicts must stop rather than overwrite
  SYSTEM or USER content silently; see `docs/VOCABULARY_CATALOG.md`.

### Learner interests

User <-> Topic interest is many-to-many through `UserInterestedTopic`.

### Decks

- A learner owns decks.
- Deck <-> Vocabulary is many-to-many through `DeckVocabulary`.
- Removing a word from a deck must not implicitly delete its `UserVocabulary` progress.
- Deleting a deck must not imply deleting the learner's vocabulary history.

### Sessions and history

`LearningSession` and `LearningSessionItem` capture a learn/review/flashcard/quiz-oriented
study session and its selected vocabulary items.

Historical records should not be mutated merely to reproduce current UI state.

### Quizzes

`QuizAttempt` owns `QuizAttemptItem` records. Attempt data stores the user's submitted
answers and result data so prior quiz history can be reviewed.

### XP

`XpTransaction` is an auditable event ledger. `eventKey` is unique and is intended to
prevent duplicate XP awards for the same logical event.

Weekly/monthly ranking should query XP/activity by time window. Do not add a permanent
weekly/monthly rank field to `User`.

### Daily statistics

`UserDailyStat` is a derived/cache-style daily summary. Underlying learning/review/quiz/
XP event history remains authoritative for the events that produced it.

## 6. Important Enums

- `UserRole`: `LEARNER`, `ADMIN`
- `UserStatus`: `ACTIVE`, `SUSPENDED`, `DEACTIVATED`
- `CefrLevel`: `A1` through `C2`
- `VocabularySource`: `SYSTEM`, `USER`
- `LearningStatus`: `NEW`, `LEARNING`, `REVIEWING`, `MASTERED`
- `SessionType`: `LEARN`, `REVIEW`, `FLASHCARD`, `QUIZ`
- `SessionStatus`: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`
- `SessionSource`: `TODAY`, `TOPIC`, `DECK`, `MANUAL`
- `ReviewRating`: `AGAIN`, `HARD`, `GOOD`, `EASY`

The full enum definitions in `prisma/schema.prisma` are authoritative.

## 7. Deletion and Data Preservation

- Shared vocabulary/topic content with existing learning history should normally be
  deactivated using its active/status field rather than hard-deleted.
- Admin user suspension/deactivation should preserve data required for restoration and
  historical integrity.
- User-owned resources may use cascading relations where intentionally defined by the
  live Prisma schema.
- Do not alter `onDelete` behavior without inspecting all dependent models and the
  associated product requirement.

## 8. Query and Index Expectations

The schema already contains indexes/constraints for common operations including:

- user role/status filtering;
- session user/expiry lookup;
- vocabulary word and CEFR/POS filtering;
- Topic/Vocabulary joins;
- learner status/due/favorite vocabulary lookup;
- learning/review/quiz history by learner/time;
- XP time-window queries;
- unread notification queries.

Before adding a new index, inspect the current schema and the actual query pattern.

## 9. Migration Safety

The database is already initialized. Do not:

- run `prisma migrate reset`;
- drop or recreate the database;
- delete existing migrations;
- run destructive SQL to make the reference ERD match Prisma;
- run an auth schema generator that overwrites the integrated domain schema;
- change the schema merely because an older reference file differs.

Before changing `prisma/schema.prisma`:

1. Confirm the requested feature genuinely requires a data-model change.
2. Inspect affected relations and existing migrations.
3. Determine whether the change is backward-compatible.
4. Explain any material/destructive migration before performing it.

For the current Register/Login/Session/Dashboard/Logout milestone, no database redesign
is expected.

## 10. Derived Metrics

`Total Learned Vocabulary = LEARNING + REVIEWING + MASTERED`

Browsing, searching, filtering, or opening a vocabulary detail page must not increment
this metric.

Leaderboard, streak, dashboard, and daily summaries should be computed from the intended
state/event sources rather than introducing redundant mutable counters without a clear
consistency strategy.

## 11. Reference Hierarchy

For database implementation details:

1. Explicit current task.
2. Current `prisma/schema.prisma` and verified migrations.
3. `docs/PROJECT_CONTEXT.md` and this file.
4. `docs/references/Vocabulary_Learning_Platform_ERD.md`.
5. `docs/references/vocabulary_learning_platform_postgresql.sql`.

If older ERD/SQL auth tables conflict with Better Auth models in Prisma, Prisma wins for
the current runtime schema.
