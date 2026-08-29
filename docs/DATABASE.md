# VocaForge Database Guide

**Architecture version:** 1.1 — Collections-first  
**Status:** CURRENT

## 1. Implemented Runtime Source of Truth

The repository schema currently implemented for the application is:

`prisma/schema.prisma`

It is the source of truth for application-level Prisma models. Applied
migrations remain the source of truth for what physically exists in a given
database environment.

Important: TECH-05B prepares the Collection domain in `prisma/schema.prisma`
and a local Prisma migration artifact. The configured Neon database is
**not migrated yet** until that migration is applied after environment approval.

Do not assume `Collection`, `CollectionVocabulary`, or `UserCollection` already
exist in Neon simply because they appear in this document or in the repository
schema.

## 2. Platform

- PostgreSQL hosted on Neon
- Prisma 7.9.1
- UUID domain/auth identifiers
- Better Auth with Prisma adapter
- existing migration history must be preserved

Connection responsibilities:

- `DATABASE_URL`: pooled runtime connection
- `DIRECT_URL`: direct migration connection

Never print, copy, document or commit actual secret values.

## 3. Current Implemented Model Inventory

The current repository schema still contains the pre-v1.1 Deck domain for
transitional compatibility and now includes the v1.1 Collection domain
foundation. The configured Neon database may still contain only the already
applied pre-TECH-05B schema until the prepared migration is explicitly applied.

Important current models include:

- `User`
- `Session`
- `Account`
- `Verification`
- `Topic`
- `Vocabulary`
- `VocabularySense`
- `VocabularyExample`
- `VocabularyTopic`
- `UserLearningPreference`
- `UserInterestedTopic`
- `UserVocabulary`
- `Collection`
- `CollectionVocabulary`
- `UserCollection`
- `Deck`
- `DeckVocabulary`
- `LearningSession`
- `LearningSessionItem`
- `ReviewLog`
- `QuizAttempt`
- `QuizAttemptItem`
- progress/gamification/admin models

`Deck` / `DeckVocabulary`, `SessionSource.DECK`, and Deck-scoped quiz/session
relations remain for compatibility. New Collection-compatible fields and enum
values are prepared beside them; legacy Deck removal is not part of TECH-05B.

## 4. Authentication Schema

The current working auth design uses Better Auth models:

- `User`
- `Session`
- `Account`
- `Verification`

Older reference ERD/SQL may describe `oauth_accounts` and `auth_tokens`. Do not rewrite the current Better Auth schema to match historical references.

## 5. Stable Domain Invariants

### Vocabulary content

`Vocabulary` stores canonical vocabulary content and must not contain learner-specific SRS state.

Meanings/definitions remain in `VocabularySense`; examples remain in `VocabularyExample`.

### UserVocabulary

`UserVocabulary` remains the User <-> Vocabulary source of truth for current learner learning/SRS state.

The lifecycle is:

`NEW -> LEARNING -> REVIEWING -> MASTERED`

A Vocabulary appearing in multiple Collections must still have only one `UserVocabulary(userId, vocabularyId)` state for that learner.

### Review history

`ReviewLog` is append-oriented historical review data. It must not replace current state stored in `UserVocabulary`.

### Topic metadata

Vocabulary <-> Topic remains many-to-many through `VocabularyTopic`.

Topic and CEFR are taxonomy/metadata, not substitutes for Collection.

## 6. Architecture v1.1 Collection Domain

The approved domain is prepared in the repository schema by TECH-05B:

### Collection

Purpose: curated learning-content unit.

Implemented repository fields include:

- id
- ownerUserId nullable
- source: SYSTEM | USER
- visibility: PRIVATE | UNLISTED | PUBLIC
- kind: GENERAL | IELTS | TOEIC | CEFR | TOPIC | CUSTOM
- title
- nullable slug
- description
- optional target CEFR metadata
- isActive
- optional publishedAt
- timestamps

Exact Prisma field/enum names are defined in `prisma/schema.prisma`. The
prepared migration includes the required source/owner invariant, but remote
database application remains pending environment approval.

### CollectionVocabulary

Purpose: Collection <-> Vocabulary many-to-many membership with deterministic ordering.

Required invariants:

- unique `(collectionId, vocabularyId)` membership;
- unique positive position per Collection;
- removing membership must not erase `UserVocabulary` or history.

### UserCollection

Purpose: User <-> Collection membership/status.

Implemented membership states are SAVED / ACTIVE / COMPLETED.

It must not duplicate per-word SRS state.

## 7. Collection Ownership Rules

- SYSTEM Collection is official VocaForge content.
- SYSTEM Collection requires `ownerUserId = null`.
- USER Collection requires a learner owner.
- MVP may default USER Collections to PRIVATE.
- PUBLIC/UNLISTED community behavior is later scope unless explicitly implemented.
- Ownership and learner enrollment are separate concepts; owning a Collection does not imply ACTIVE `UserCollection` membership.

## 8. Lazy UserVocabulary Creation

Joining/saving a Collection must not bulk-create `UserVocabulary` rows for every word.

Preferred target behavior:

`UserCollection -> eligible CollectionVocabulary -> selected for learning -> ensure UserVocabulary lazily -> LearningSessionItem`

This avoids creating thousands of unused learner-state rows for large Collections.

## 9. LearningSession Collection Compatibility

The repository schema now supports both legacy Deck context and Collection context:

- `SessionSource.DECK` is preserved;
- `SessionSource.COLLECTION` is added;
- nullable `deckId` is preserved;
- nullable `collectionId` is added;
- the Collection relation uses `onDelete: SetNull` so historical sessions remain readable if Collection content is later removed.

The prepared TECH-05B migration backfills `collectionId = deckId` only for legacy sessions whose Deck is migrated to a same-ID Collection. It intentionally preserves the historical `source = DECK` value.

A future TODAY session may still have `collectionId = null` when its candidates come from multiple active Collections.

No L-42 candidate-source refactor is included in TECH-05B.

## 10. Quiz Collection Compatibility

The repository schema now supports both legacy Deck quiz context and Collection context:

- `QuizType.DECK` is preserved;
- `QuizType.COLLECTION` is added;
- nullable `deckId` is preserved;
- nullable `collectionId` is added;
- the Collection relation uses `onDelete: SetNull` so historical attempts remain readable if Collection content is later removed.

The prepared migration backfills `collectionId = deckId` where a same-ID migrated Collection exists while keeping historical `quizType = DECK` unchanged.

Collection-specific quiz behavior is not implemented by TECH-05B.

## 11. Deck -> Collection Migration Policy

TECH-05A/TECH-05B approved **Strategy C — additive transitional compatibility**.

Current policy:

- create the Collection domain beside the legacy Deck domain;
- preserve `Deck`, `DeckVocabulary`, `deckId`, `SessionSource.DECK`, and `QuizType.DECK`;
- add Collection-compatible relations and enum values;
- migrate compatible legacy Deck rows into USER / PRIVATE / CUSTOM Collections using the same UUID where safe;
- migrate DeckVocabulary membership with deterministic positive positions;
- do not invent `UserCollection` enrollment merely because the learner owns a legacy Deck;
- keep historical DECK semantics readable;
- remove legacy Deck structures only in a later separately approved cleanup migration, if ever.

No destructive Deck removal is approved in TECH-05B.

## 12. Data Preservation Rules

Collection migration must preserve:

- Vocabulary catalog and senses/examples;
- UserVocabulary state;
- ReviewLog history;
- LearningSession / LearningSessionItem history;
- quiz history;
- XP transactions;
- existing users/auth data.

Removing a Vocabulary from a Collection must not delete independent learner progress/history.

Shared/system content referenced by history should normally be deactivated instead of hard-deleted.

## 13. Important Current Enums

Current `prisma/schema.prisma` is authoritative for implemented repository enum values.

Relevant current enums include:

- `VocabularySource`: SYSTEM, USER
- `LearningStatus`: NEW, LEARNING, REVIEWING, MASTERED
- `SessionType`: LEARN, REVIEW, FLASHCARD, QUIZ
- `SessionStatus`: IN_PROGRESS, COMPLETED, ABANDONED
- `SessionSource`: TODAY, TOPIC, DECK, COLLECTION, MANUAL
- `QuizType`: PRACTICE, TOPIC, DECK, COLLECTION, REVIEW
- `CollectionSource`: SYSTEM, USER
- `CollectionVisibility`: PRIVATE, UNLISTED, PUBLIC
- `CollectionKind`: GENERAL, IELTS, TOEIC, CEFR, TOPIC, CUSTOM
- `UserCollectionStatus`: SAVED, ACTIVE, COMPLETED

These values are prepared in repository schema/migration code. The configured Neon database does not have the new Collection enum/table changes until the TECH-05B migration is explicitly applied.

## 14. Migration Safety and Apply Gate

TECH-05B repository preparation is complete, but remote apply remains a separate gate.

Never:

- run `prisma migrate reset`;
- drop/recreate the database;
- delete existing migrations;
- execute historical/reference SQL directly against Neon;
- rewrite Better Auth models from historical ERD;
- perform destructive enum/table changes without reviewed compatibility.

Before applying `prisma/migrations/20260829234104_add_collection_domain/migration.sql` to Neon:

1. identify the exact target Neon environment/branch and confirm whether it is development, staging, or production;
2. verify `DATABASE_URL` / `DIRECT_URL` point to the intended project without printing secrets;
3. run a read-only migration-status/preflight check;
4. re-check relevant row counts and legacy Deck/session/quiz references if the environment differs from the one inspected during TECH-05A;
5. confirm the migration file on disk matches the reviewed Git commit;
6. apply using the approved Prisma migration workflow only after explicit authorization;
7. verify Collection tables, constraints, enum values, legacy data preservation, and application build/runtime compatibility after apply.

Until that gate succeeds, documentation and code must continue to distinguish **repository-prepared schema** from **physically applied Neon schema**.

## 15. Reference Files

Current architecture documentation:

- `docs/PROJECT_CONTEXT.md`
- `docs/REQUIREMENTS.md`
- `docs/COLLECTION_ARCHITECTURE.md`
- `docs/decisions/ADR-001-collections-first.md`

Target/reference schema files may live under `docs/references/v1.1/`. They are design references only and are **not executable migrations**.

Historical files under `docs/references/legacy/` or older reference paths must not override current v1.1 decisions.

## 16. Reference Hierarchy

For database implementation:

1. explicit current task;
2. current `prisma/schema.prisma` + verified migrations;
3. `docs/PROJECT_CONTEXT.md`;
4. this file;
5. `docs/COLLECTION_ARCHITECTURE.md`;
6. ADRs;
7. historical/reference ERD/SQL.

If target docs differ from current Prisma, treat that difference as pending migration work rather than pretending the target is already deployed.
