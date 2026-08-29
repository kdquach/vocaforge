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

## 6. Architecture v1.1 Target Collection Domain

The approved target domain is prepared in the repository schema by TECH-05B:

### Collection

Purpose: curated learning-content unit.

Conceptual fields include:

- id
- ownerUserId nullable
- source: SYSTEM | USER
- visibility: PRIVATE | UNLISTED | PUBLIC
- kind such as GENERAL | IELTS | TOEIC | CEFR | TOPIC | CUSTOM
- title
- slug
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
- stable item ordering;
- removing membership must not erase `UserVocabulary` or history.

### UserCollection

Purpose: User <-> Collection membership/status.

It must not duplicate per-word SRS state.

Possible membership states may include SAVED / ACTIVE / COMPLETED if justified by final TECH-05 design.

## 7. Collection Ownership Rules

- SYSTEM Collection is official VocaForge content.
- SYSTEM Collection must not be owned/impersonated by a normal learner.
- USER Collection is learner-created.
- MVP may default USER Collections to PRIVATE.
- PUBLIC/UNLISTED community behavior is later scope unless explicitly implemented.

## 8. Lazy UserVocabulary Creation

Joining/saving a Collection must not bulk-create `UserVocabulary` rows for every word.

Preferred target behavior:

`UserCollection -> eligible CollectionVocabulary -> selected for learning -> ensure UserVocabulary lazily -> LearningSessionItem`

This avoids creating thousands of unused learner-state rows for large Collections.

## 9. LearningSession Migration Considerations

Current runtime schema includes:

- `SessionSource.DECK`
- optional `deckId`
- relation to `Deck`

Architecture v1.1 needs Collection-scoped session context.

TECH-05 must determine the safest compatibility strategy, for example:

- add Collection relation/source while preserving old Deck fields during migration; or
- migrate Deck data to Collection and later remove compatibility fields in a staged migration.

Do not delete Deck/session history during this change.

Existing LearningSession records must remain readable.

## 10. Quiz Migration Considerations

Current runtime quiz schema is also Deck-aware.

TECH-05 must inspect:

- QuizType / source enum values;
- optional Deck relation;
- existing persisted QuizAttempt records.

Collection migration must preserve old quiz history and avoid invalidating historical foreign keys.

## 11. Deck -> Collection Migration Policy

No destructive Deck removal is approved yet.

TECH-05A must determine and recommend one migration strategy after inspecting:

- persisted Deck rows;
- DeckVocabulary rows;
- LearningSession deck references;
- QuizAttempt deck references;
- Prisma enum migration behavior;
- current production/development environment.

Preferred design goal is to unify personal Deck behavior under USER Collections without losing data.

Do not rename/drop tables blindly.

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

Current `prisma/schema.prisma` is authoritative for implemented enum values.

Relevant current enums include:

- `VocabularySource`: SYSTEM, USER
- `LearningStatus`: NEW, LEARNING, REVIEWING, MASTERED
- `SessionType`: LEARN, REVIEW, FLASHCARD, QUIZ
- `SessionStatus`: IN_PROGRESS, COMPLETED, ABANDONED
- `SessionSource`: TODAY, TOPIC, DECK, MANUAL
- `QuizType`: PRACTICE, TOPIC, DECK, REVIEW

Architecture v1.1 target docs propose Collection-compatible values, but TECH-05 must design safe enum migration rather than editing enums casually.

## 14. Migration Safety

Never:

- run `prisma migrate reset`;
- drop/recreate the database;
- delete existing migrations;
- execute reference SQL directly against Neon;
- rewrite Better Auth models from historical ERD;
- perform destructive enum/table changes without reviewing persisted data and compatibility.

Before modifying `prisma/schema.prisma`:

1. inspect current models/enums/relations;
2. inspect relevant migration history;
3. inspect existing persistent Deck/session/quiz data read-only when environment is safe;
4. design backward-compatible migration stages;
5. explain destructive risks;
6. only apply migration when explicitly requested and verified safe.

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
