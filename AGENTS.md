# VocaForge - Codex Project Instructions

## Current Architecture Notice

VocaForge architecture version **1.1** adopts a **Collections-first vocabulary learning architecture**.

The previous Dictionary/Deck-first product direction is historical for new product decisions. The current core learning flow is:

`Explore Collections -> View Collection -> Save / Join Collection -> Study Collection -> Learning Session -> Review / SRS / Progress`

The Vocabulary Catalog remains available as **Dictionary / Explore Vocabulary** and manual vocabulary addition remains supported as a secondary path. They are not the primary learning entry point.

## Required Context

For every implementation task:

1. Read this `AGENTS.md`.
2. Read `docs/PROJECT_CONTEXT.md`.
3. Read only additional focused documentation relevant to the task.
4. Inspect the existing implementation before modifying it.
5. Inspect `package.json` before adding/replacing dependencies or choosing verification commands.

Task-specific documentation:

- Collection/product architecture -> `docs/COLLECTION_ARCHITECTURE.md`
- Authentication -> `docs/AUTH.md`
- Database/data-model -> `docs/DATABASE.md`
- Business rules/features -> `docs/REQUIREMENTS.md`
- Architecture decisions -> `docs/decisions/`
- Historical/original sources -> `docs/references/`

For database work, always inspect:

- `prisma/schema.prisma`
- relevant files under `prisma/migrations/`

## Source Hierarchy

Use sources in this order:

1. Explicit current task from the user.
2. Current verified implementation and `prisma/schema.prisma` for runtime/schema details already implemented.
3. `docs/PROJECT_CONTEXT.md`.
4. `docs/COLLECTION_ARCHITECTURE.md` for Collection-domain decisions.
5. Relevant focused docs: `docs/REQUIREMENTS.md`, `docs/DATABASE.md`, `docs/AUTH.md`.
6. Historical/reference documents under `docs/references/`.

Documents under `docs/references/` may describe the old Deck/Dictionary-first architecture and older auth tables. They are historical references only when they conflict with current v1.1 documentation.

If current documentation and verified implementation conflict in a way that changes business behavior or database design, do not silently choose a new architecture. Report the material conflict before schema-level or destructive changes.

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
- Netlify deployment target

Do not replace these technologies unless explicitly requested.

## Collections-first Domain Rules

### Canonical vocabulary content

`Vocabulary` remains the canonical vocabulary/content entity.

`VocabularySense` remains the source of meanings/definitions. `VocabularyExample` stores examples. `Topic` and CEFR remain taxonomy/metadata.

### Collection layer

The target Collection domain separates:

- `Collection`: curated set of Vocabulary.
- `CollectionVocabulary`: Vocabulary membership/order inside a Collection.
- `UserCollection`: learner relationship with a Collection.
- `UserVocabulary`: the learner's global per-word learning/SRS state.

A Vocabulary may appear in multiple Collections, but a learner must still have only one `UserVocabulary(userId, vocabularyId)` state for that Vocabulary.

### Collection ownership

Collections may be:

- `SYSTEM`: official VocaForge content such as IELTS, TOEIC, CEFR, topic-based and general collections.
- `USER`: learner-created collections. MVP may remain private; public/community publishing is later scope unless explicitly requested.

A learner must never be able to impersonate SYSTEM ownership.

### Collection learning

The intended primary learning source is Collection-based.

The existing L-42 implementation was created before Architecture v1.1 and currently selects from `UserVocabulary.NEW`. Treat that logic as reusable session infrastructure, not the final candidate-source architecture.

Do not refactor L-42 unless the current task explicitly requests the Collection-first refactor.

Joining a Collection should not require bulk-creating `UserVocabulary` rows for every Collection word. The preferred target behavior is lazy creation/tracking when a word becomes part of the learner's actual learning flow.

Removing a Vocabulary from a Collection must not delete independent learner progress/history such as `UserVocabulary`, `ReviewLog`, XP, or LearningSession history.

## Existing Functionality to Preserve

Do not unnecessarily rewrite working functionality around:

- Better Auth and protected learner guards
- Vocabulary / VocabularySense / VocabularyExample
- Topic / VocabularyTopic
- UserVocabulary
- LearningSession / LearningSessionItem
- ReviewLog
- Vocabulary catalog/detail
- Manual add-to-learning flow

The existing Dictionary/manual-add flow remains valid as a secondary feature.

## Database Safety

`prisma/schema.prisma` is the authoritative schema that is actually implemented now.

TECH-05 is complete. The Collection foundation migration
`20260829234104_add_collection_domain` has been applied and verified on Neon
production (`ep-fragrant-mouse-azvpr188`, database `vocaforge`). `Collection`,
`CollectionVocabulary`, and `UserCollection` are implemented runtime models.

Legacy `Deck` / `DeckVocabulary` compatibility remains transitional and must
not be removed without a separately approved cleanup migration.

Never execute reference SQL files directly as migrations.

Do not:

- run `prisma migrate reset`;
- drop/recreate the database;
- delete existing migrations;
- rewrite working Better Auth models to match historical ERD/SQL;
- expose or commit secrets.

Before schema changes:

1. inspect current Prisma schema;
2. inspect relevant migrations and persisted-data risk;
3. design a backward-compatible migration plan;
4. verify Deck/LearningSession/Quiz compatibility;
5. only then implement an explicitly requested migration.

## Core Learning Rules

- Vocabulary lifecycle: `NEW -> LEARNING -> REVIEWING -> MASTERED`.
- `UserVocabulary` is the source of truth for learner-specific current SRS state.
- `ReviewLog` is append-oriented historical review data.
- `Total Learned Vocabulary = LEARNING + REVIEWING + MASTERED`.
- Browsing/searching/opening Dictionary or Collection detail does not increment Total Learned.
- Vocabulary <-> Topic remains many-to-many through `VocabularyTopic`.
- Collection membership and learner learning state are different concepts.
- Shared content with learner history should normally be deactivated instead of hard-deleted.
- Weekly/monthly leaderboard ranking is derived from time-windowed activity/XP rather than permanent rank fields.

Read `docs/REQUIREMENTS.md`, `docs/DATABASE.md`, and `docs/COLLECTION_ARCHITECTURE.md` before changing these rules.

## Engineering Rules

- Use TypeScript properly; avoid `any` without justification.
- Follow existing project structure, naming, formatting, and component conventions.
- Reuse utilities/components before creating duplicates.
- Prefer server-side authentication/authorization for protected data/actions.
- Validate untrusted input.
- Do not expose server secrets to client components or logs.
- Avoid unnecessary dependencies and broad upgrades.
- Keep changes scoped to the current task.
- Do not rewrite unrelated working code.
- Preserve user-owned/private-resource authorization boundaries.
- For admin features, enforce role checks server-side.

## Git Safety

Preserve existing user changes.

Never use destructive Git operations over user work, including hard reset or destructive checkout/restore.

Create commits only when the task explicitly requests them. Stage only task-related files.

Do not push or deploy unless explicitly instructed.

## Verification

After implementation:

1. Identify actual scripts from `package.json`.
2. Run relevant lint/type/build/test checks for the changed area.
3. Fix problems caused by the implementation.
4. Inspect the final diff.
5. Report external/manual blockers exactly instead of pretending checks passed.

## Current Engineering Milestone

Architecture v1.1 introduced the Collection domain before deeper learning/SRS expansion.

Current high-level order:

`Collection MVP -> Collection-based learning-source refactor -> Learning / SRS -> Quiz -> Progress -> Admin`

Do not continue building deeper Hint/Skip/Review/SRS features on the old source-selection assumptions when a scheduled task requires Collection-first behavior.
