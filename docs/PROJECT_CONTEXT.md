# VocaForge Project Context

**Architecture version:** 1.1  
**Architecture status:** CURRENT  
**Updated:** 2026-08-30

## 1. Product Overview

VocaForge is a web-based English vocabulary learning platform built as a full-stack portfolio project for Vietnamese learners.

Architecture v1.1 adopts a **Collections-first** learning model. The primary product flow is:

`Explore Collections -> View Collection -> Save / Join Collection -> Study Collection -> Learning Session -> Review / SRS -> Progress`

The existing Vocabulary Catalog remains available as **Dictionary / Explore Vocabulary**. Manual "Add to learning" remains a supported auxiliary flow, but browsing a very large dictionary and manually saving individual words is not the intended primary learning experience.

Primary actors:

- **Guest**: explores public content and authentication flows.
- **Learner**: joins/creates collections, learns vocabulary, reviews due words, takes quizzes, and tracks progress.
- **Admin**: manages users, vocabulary, topics, and official/system collections.

## 2. Architecture v1.1 Decision

The original specification modeled personal `Deck` resources and a discovery-first flow. That design was internally consistent but too narrow for the intended product vision.

Architecture v1.1 introduces a unified Collection layer supporting:

- official VocaForge collections;
- IELTS-oriented collections;
- TOEIC-oriented collections;
- CEFR collections;
- topic-based collections;
- general curated collections;
- learner-created collections;
- later public/community sharing without creating a second content model.

`Topic` and CEFR remain metadata/taxonomy. They do not replace Collection.

Examples:

- `IELTS Academic Essentials`
- `TOEIC 600 Core Vocabulary`
- `CEFR B1 Essentials`
- `Technology Vocabulary`
- learner-created `Frontend Developer Vocabulary`

The same Vocabulary may belong to multiple Collections.

## 3. Core Domain Separation

### Vocabulary

`Vocabulary` is canonical learnable content. Meanings remain in `VocabularySense`; examples remain in `VocabularyExample`.

### Collection

`Collection` is the curated learning-content layer.

Implemented Collection domain:

- `Collection`
- `CollectionVocabulary`
- `UserCollection`

TECH-05 is complete. Migration `20260829234104_add_collection_domain` has been
applied and verified on Neon production (`ep-fragrant-mouse-azvpr188`,
database `vocaforge`). These models are now part of the runtime Collection
foundation.

### UserVocabulary

`UserVocabulary` remains the global learner-specific state for a Vocabulary.

A word in several Collections must still have only one learner SRS state:

```text
Collection A --\
               -> Vocabulary X -> UserVocabulary(user, X)
Collection B --/
```

Collection progress is derived from Collection membership plus `UserVocabulary`; Collection membership must not duplicate SRS state.

## 4. Collection Ownership and Visibility

Target ownership:

- `SYSTEM`: official VocaForge collection; not owned by a learner.
- `USER`: learner-created collection.

Target visibility:

- `PRIVATE`
- `UNLISTED`
- `PUBLIC`

MVP should prioritize official/system collections and private learner collections. Public/community publishing and sharing may remain Phase 2 unless explicitly scheduled.

## 5. Collection Learning Rules

Joining a Collection should create/maintain a `UserCollection` relationship.

Joining a large Collection must **not** require immediately creating `UserVocabulary` for every word.

Preferred target behavior:

`Join Collection -> select eligible CollectionVocabulary -> lazily ensure UserVocabulary -> LearningSession`

Removing a Vocabulary from a Collection must not erase independent learner progress/history.

Removing/leaving a Collection must not implicitly delete:

- `UserVocabulary`
- `ReviewLog`
- LearningSession history
- XP history

## 6. Existing Learning Engine Status

The repository already contains working learner infrastructure that should be preserved where possible:

- Vocabulary catalog/search/filter/detail;
- manual Add to Learning List;
- `/learning` personal list;
- protected learner guards;
- `UserVocabulary` lifecycle foundation;
- `LearningSession` / `LearningSessionItem` session mechanics.

L-42/L-43 daily learning was implemented before the Collections-first architecture correction. Its session persistence, ownership, transaction and progress mechanics are reusable. The candidate source currently based on `UserVocabulary.NEW` is **not the final Collections-first candidate-source architecture** and must be refactored only after the Collection domain exists.

## 7. Technology Stack

Current stack:

- Next.js
- TypeScript
- App Router
- Tailwind CSS
- shadcn/ui
- Better Auth
- Prisma 7.9.1
- PostgreSQL on Neon
- Zod
- Netlify deployment

Do not replace these technologies unless explicitly requested.

## 8. Current Implemented Database Source of Truth

The runtime schema currently implemented is:

`prisma/schema.prisma`

It still contains the older `Deck` / `DeckVocabulary` domain and `DECK` session/quiz source enums.

This is intentional transitional compatibility after TECH-05.

Current Prisma schema and applied migrations remain authoritative for what physically exists in the database today.

Current Collection documentation describes the approved architecture and the
implemented TECH-05 foundation. Reference SQL remains non-executable design
reference material.

Never execute reference SQL directly as a migration.

## 9. Authentication

VocaForge uses Better Auth with Prisma.

Current core auth models are:

- `User`
- `Session`
- `Account`
- `Verification`

Historical references describing `oauth_accounts` or `auth_tokens` do not override the working Better Auth schema.

Existing implemented authentication includes email/password registration/login/session, verification/recovery milestones, password change, protected routes and logout. Google OAuth remains deferred.

## 10. Vocabulary and Learning Invariants

- Vocabulary lifecycle: `NEW -> LEARNING -> REVIEWING -> MASTERED`.
- `UserVocabulary` stores current per-user SRS state.
- `ReviewLog` is append-oriented historical review data.
- `Total Learned Vocabulary = LEARNING + REVIEWING + MASTERED`.
- Browsing Dictionary, opening Vocabulary detail, or opening Collection detail does not increment Total Learned.
- Vocabulary <-> Topic remains many-to-many through `VocabularyTopic`.
- Topic and CEFR are metadata; Collection is curated learning content.
- Shared content referenced by learner history should normally be deactivated instead of hard-deleted.
- Weekly/monthly leaderboard is derived from time-windowed XP/activity; permanent weekly/monthly rank should not be stored on `User`.

## 11. Documentation Hierarchy

For implementation decisions use:

1. explicit current task;
2. verified implementation + `prisma/schema.prisma` for what exists now;
3. this `PROJECT_CONTEXT.md`;
4. `docs/COLLECTION_ARCHITECTURE.md` for current Collection decisions;
5. `docs/REQUIREMENTS.md`, `docs/DATABASE.md`, `docs/AUTH.md`;
6. `docs/decisions/`;
7. `docs/references/` only as historical/reference material.

If a historical reference conflicts with v1.1 current docs, v1.1 current docs win for product direction. If current docs conflict with the implemented runtime schema, treat that as a planned migration difference rather than silently pretending the migration already occurred.

## 12. Current Product Roadmap

Recommended order after Architecture v1.1 and completed TECH-05:

1. Collection MVP:
   - Explore Collections
   - Collection Detail
   - Save / Join Collection
   - My Collections
   - Create/manage private learner Collection
   - Study by Collection
2. Bootstrap initial official/system Collections.
3. Refactor L-42 candidate source to Collection-first learning.
4. Continue learning UX, Hint/Skip as appropriate.
5. Flashcard / SRS Review.
6. Quiz.
7. Today Dashboard / Progress.
8. Admin official Collection management.
9. Phase 2 community publish/share, gamification and advanced features.

Do not build deeper features on assumptions from the obsolete Deck/Dictionary-first primary flow when the task depends on Collection semantics.
