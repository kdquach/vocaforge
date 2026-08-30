# VocaForge Collection Architecture

**Architecture version:** 1.1  
**Status:** CURRENT IMPLEMENTED FOUNDATION
**Updated:** 2026-08-30

## 1. Why Collections Exist

VocaForge is not intended to be only a large dictionary where learners manually save individual words one by one.

The primary structured-learning experience is Collection-based.

Examples:

- IELTS Academic Essentials
- TOEIC 600 Core Vocabulary
- CEFR B1 Essentials
- Technology Vocabulary
- Business English Starter
- learner-created private sets

Dictionary/manual add remains useful for lookup and one-off learning but is secondary.

## 2. Domain Separation

### Vocabulary

Canonical vocabulary content.

A Vocabulary can have:

- senses / Vietnamese meanings;
- examples;
- CEFR metadata;
- Topic metadata;
- pronunciation/audio metadata;
- learner-independent content.

Vocabulary must not store per-user progress.

### Topic

Taxonomy/metadata such as Technology, Education, Health, Work, Environment, Society.

Topic is not a Collection.

### CEFR

Difficulty/proficiency metadata A1-C2.

CEFR is not a Collection, although VocaForge may publish official Collections such as `CEFR B1 Essentials`.

### Collection

Curated learning unit containing Vocabulary.

A Collection may mix multiple Topics and CEFR levels where appropriate.

### UserVocabulary

Global learner-specific state for one Vocabulary.

It is independent from Collection membership.

## 3. Target Relationship Model

```text
User
 |\
 | \ owns USER Collection
 |  \
 |   Collection
 |      |
 |      | CollectionVocabulary
 |      v
 |   Vocabulary <---- VocabularyTopic ---- Topic
 |      |
 |      | UserVocabulary
 |      v
 |   learner SRS state
 |
 +---- UserCollection ---- Collection
```

Key invariant:

```text
Collection A --\
               +--> Vocabulary X
Collection B --/

User + Vocabulary X = exactly one UserVocabulary state
```

Never create independent SRS state per Collection.

## 4. Target Entities

### Collection

Conceptual fields:

- id
- title
- slug
- description
- source: SYSTEM | USER
- visibility: PRIVATE | UNLISTED | PUBLIC
- kind: GENERAL | IELTS | TOEIC | CEFR | TOPIC | CUSTOM
- ownerUserId nullable
- targetCefrLevel nullable
- isActive
- publishedAt nullable
- createdAt
- updatedAt

Exact Prisma naming was finalized by TECH-05 in `prisma/schema.prisma`.

### CollectionVocabulary

Many-to-many membership between Collection and Vocabulary.

Responsibilities:

- unique Collection/Vocabulary membership;
- deterministic item order;
- no learner SRS state.

### UserCollection

Learner relationship to a Collection.

Responsibilities may include:

- saved/joined state;
- active study relationship;
- started/completed timestamps where justified.

It must not duplicate `UserVocabulary` scheduling/status fields.

## 5. SYSTEM Collections

SYSTEM Collections are official VocaForge content.

Examples:

- IELTS Academic Essentials
- TOEIC 600 Core
- CEFR A2 Essentials
- Technology Foundations

Rules:

- normal learner cannot create/impersonate SYSTEM ownership;
- SYSTEM owner is conceptually platform/admin, not a learner-owned resource;
- shared content should usually be deactivated rather than hard-deleted if historical learner data references it.

### Bootstrap-managed starter Collections

The official starter bootstrap script manages only these predefined SYSTEM
Collections:

- Technology Essentials
- Education Essentials
- Health Essentials
- Workplace English
- Environment Essentials
- Society Essentials

For these six predefined slugs, metadata is owned by the bootstrap definition
and membership is derived from the configured active SYSTEM Topic source.
Manual curation of these specific bootstrap-managed sets may be overwritten by
a future explicitly authorized synchronization.

Destructive membership synchronization for these managed starter Collections
requires `--apply --allow-membership-deletes`. Plain `--apply` must stop before
writing if removals are planned.

This contract does not apply to every SYSTEM Collection. Future admin-created
SYSTEM Collections remain outside the bootstrap script unless they are
explicitly added to its managed definitions.

## 6. USER Collections

USER Collections are learner-created.

MVP policy:

- private creation first;
- owner can manage Collection vocabulary;
- ownership enforced server-side.

Phase 2 may support:

- PUBLIC;
- UNLISTED;
- publishing/unpublishing;
- share links;
- community discovery;
- moderation;
- optional copy/fork/follow/like features.

Do not implement Phase 2 merely because visibility fields exist.

## 7. Join / Save Semantics

Joining/saving a Collection creates/updates `UserCollection`.

It must not eagerly create `UserVocabulary` for every word.

Reason:

A large Collection may contain hundreds or thousands of words. Creating all learner-state rows on join causes unnecessary data growth and conflates content membership with actual learning state.

Preferred behavior:

```text
Join Collection
   -> UserCollection
   -> Start Study
   -> select eligible CollectionVocabulary
   -> ensure UserVocabulary lazily for selected words
   -> create LearningSession / items
```

## 8. Collection Progress

Collection progress is derived.

Example conceptual metrics:

- total Collection Vocabulary;
- words with learner state;
- NEW;
- LEARNING;
- REVIEWING;
- MASTERED;
- percent learned/mastered.

Do not store a second per-Collection SRS status for each word unless a future explicit requirement introduces a distinct concept.

## 9. Dictionary / Manual Add Compatibility

Existing `/vocabulary` and manual Add to Learning List remain valid.

The future Collection-first daily learning refactor must define how manually-added `UserVocabulary` participates in learning without breaking Collection-first priority.

Do not delete the manual path just because Collections become primary.

## 10. Learning Session Integration

Existing LearningSession/LearningSessionItem infrastructure should be reused.

Target Collection flow:

```text
joined/active Collection
    -> ordered eligible CollectionVocabulary
    -> existing/lazy UserVocabulary
    -> LearningSession(source Collection)
    -> LearningSessionItem
```

Existing L-42/L-43 mechanics for:

- ownership;
- persistent order;
- resume/idempotency;
- session completion;
- NEW -> LEARNING transition;

should be preserved where compatible.

Only the candidate-source/scoping layer should be refactored when Collection-first learning is scheduled.

## 11. Historical Deck Compatibility

Current Prisma still contains `Deck`, `DeckVocabulary`, Deck-scoped LearningSession and Quiz relations.

Architecture v1.1 treats the old personal Deck concept as functionality to be unified under USER Collections.

TECH-05 chose additive transitional compatibility:

- Collection models exist beside legacy Deck models;
- compatible legacy Deck rows may be represented as USER / PRIVATE / CUSTOM Collections by the migration when data exists;
- historical Deck references remain readable while new behavior moves to Collection.

No destructive Deck deletion is approved without a later, separately reviewed cleanup migration.

## 12. Data Preservation Rules

Removing Collection membership/content must never implicitly delete independent learner history such as:

- UserVocabulary;
- ReviewLog;
- LearningSession history;
- Quiz history;
- XP transactions.

Collection is content organization; UserVocabulary and event/history tables are learner progress/history.

## 13. Authorization Rules

- private USER Collection visible/manageable only according to owner/access rules;
- learner cannot modify another learner's private Collection;
- learner cannot impersonate SYSTEM Collection ownership;
- admin/system mutations require server-side authorization;
- future PUBLIC/UNLISTED behavior must not weaken private-resource boundaries.

## 14. Post-TECH-05 Boundary

TECH-05 inspected:

- current Deck/DeckVocabulary data;
- LearningSession deck references;
- QuizAttempt deck references;
- enum migration risks;
- current database environment;
- backward compatibility.

The Collection foundation migration `20260829234104_add_collection_domain` is
applied and verified. Future schema changes still require an approved migration
plan and must preserve the same compatibility/data-safety constraints.

## 15. Product Roadmap Impact

Architecture v1.1 order:

`Explore/Detail/Join -> Official Collection bootstrap -> My/Create/Manage Collection -> Study by Collection -> Refactor Daily Learning -> SRS/Quiz/Progress`

This document is the authoritative Collection-domain reference unless a later accepted ADR supersedes it.
