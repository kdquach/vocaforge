# VocaForge Requirements

**Architecture version:** 1.1 — Collections-first  
**Status:** CURRENT

## 1. Product Goal

VocaForge is a web-based English vocabulary learning platform centered on structured vocabulary Collections and a complete learning loop.

Primary flow:

`Explore Collections -> View Collection -> Save / Join -> Learn -> Review / SRS -> Quiz -> Progress`

Dictionary / Vocabulary discovery remains available for lookup and manual add-to-learning, but is a secondary path rather than the primary learning experience.

## 2. Actors

### Guest

Can explore public product content and authentication flows.

### Learner

Can join official Collections, manage private learner Collections, learn vocabulary, review due words, take quizzes and track progress.

### Admin

Manages users, vocabulary, topics and official/system Collections. Admin actions must preserve learner history where shared content is referenced.

## 3. Priority Model

- **MVP**: required for end-to-end deployable core product.
- **Phase 2**: community/social/UX enhancements after MVP.
- **Advanced**: AI, automation, anti-abuse and optional capabilities.

## 4. Authentication / Account MVP

Core scope includes:

- register;
- verify email;
- login/session;
- forgot/reset password;
- protected routes;
- profile;
- change password;
- logout.

Google sign-in remains later scope unless explicitly reprioritized.

## 5. Onboarding / Preferences

MVP includes:

- current CEFR level;
- daily vocabulary goal;
- interested active Topics;
- basic profile settings.

CEFR and Topic preferences are learner metadata and may inform recommendations/ranking. They are not themselves Collections.

## 6. Dictionary / Vocabulary Discovery

MVP retains:

- browse SYSTEM vocabulary;
- search vocabulary;
- filter by CEFR;
- filter by Topic;
- filter by learner status where appropriate;
- vocabulary detail;
- real stored meanings/examples/IPA/audio when present;
- manual Add to Learning List as auxiliary flow.

Dictionary behavior must not be treated as the main structured-learning entry point.

## 7. Collections — Core MVP

### L-35 — Explore Collections

Learner can browse active discoverable Collections.

MVP should support official/system Collections such as:

- IELTS-oriented sets;
- TOEIC-oriented sets;
- CEFR sets;
- Topic-based sets;
- General curated sets.

Learner-created public/community discovery may remain Phase 2.

### L-36 — View Collection Detail

Learner can view:

- title;
- description;
- source/creator context;
- Collection kind/category;
- target CEFR when applicable;
- item count;
- Vocabulary preview/list according to access rules;
- learner membership/progress where available.

### L-37 — Save / Join Collection

Learner can save/join an accessible Collection.

Joining records the learner-to-Collection relationship. It must not bulk-create `UserVocabulary` rows for every Vocabulary in the Collection.

### L-38 — View My Collections

Learner can view Collections they saved/joined/created and their derived progress.

### L-39 — Create Collection

Learner can create a USER Collection.

MVP default visibility is PRIVATE unless the task explicitly implements later community publication rules.

### L-40 — Manage Collection Vocabulary

Collection owner can add/remove Vocabulary from their Collection according to authorization rules.

Removing Collection membership must not erase independent learner SRS/history.

### L-41 — Study by Collection

Learner can start/resume a learning session whose candidate source is an accessible joined/active Collection.

The service may lazily create missing `UserVocabulary` state only for Vocabulary that actually enters the learner's learning flow.

## 8. Community Collection Phase 2

Later scope may include:

- edit Collection metadata beyond MVP;
- publish/unpublish USER Collection;
- PUBLIC / UNLISTED sharing;
- share links;
- creator profile attribution;
- community discovery;
- moderation/reporting;
- optional follow/copy/fork/like mechanisms.

Do not implement these merely because target schema supports visibility fields.

## 9. Official Collection Administration

Admin/system Collection management should support, when scheduled:

- create official Collection;
- update metadata;
- add/remove/reorder Vocabulary;
- activate/deactivate Collection;
- bootstrap reviewed initial official Collections.

SYSTEM Collection ownership must not be impersonated by a normal learner.

## 10. Learning Sessions

MVP includes:

- start/resume daily learning;
- learn new Vocabulary;
- later Hint/Skip behavior when scheduled;
- persist session progress;
- maintain learner ownership/security.

### Architecture v1.1 source rule

The final primary daily-learning source should be Collection-first:

`joined/active Collection -> CollectionVocabulary -> eligible Vocabulary -> existing/lazy UserVocabulary -> LearningSession`

The previously implemented `UserVocabulary.NEW`-only candidate source is an interim pre-Collection implementation and must be refactored after the Collection domain exists.

Manual-add Vocabulary remains eligible through the auxiliary personal-learning path as explicitly designed by the future refactor; do not silently discard manual learner content.

## 11. Flashcard / SRS

MVP learning lifecycle:

`NEW -> LEARNING -> REVIEWING -> MASTERED`

Rules:

- `UserVocabulary` is the current per-word SRS source of truth.
- `ReviewLog` is append-oriented historical review data.
- a Vocabulary appearing in multiple Collections still has one `UserVocabulary` state for the learner.
- Collection membership must not fork/duplicate SRS state.

Flashcard/SRS may include:

- prompt/front;
- reveal;
- Again / Hard / Good / Easy;
- due-review queue;
- schedule recalculation;
- lapse handling.

## 12. Quiz

Core quiz flows may use sources such as:

- Collection;
- Topic;
- Review;
- Practice/manual selection.

Target architecture should replace old Deck-specific source semantics with Collection-compatible semantics during the appropriate migration/refactor.

## 13. Progress

Core progress includes:

- today's plan;
- daily goal;
- streak;
- learning-status statistics;
- Total Learned Vocabulary;
- accuracy.

Collection progress is derived from Collection membership plus global `UserVocabulary` state; do not create a second per-Collection SRS state.

## 14. Core Business Rules

### Vocabulary lifecycle

`NEW -> LEARNING -> REVIEWING -> MASTERED`

### Total Learned Vocabulary

`Total Learned Vocabulary = LEARNING + REVIEWING + MASTERED`

Browsing Dictionary, Collection or Vocabulary detail does not increment this metric.

### Vocabulary / Topic / Collection separation

- Vocabulary <-> Topic: many-to-many taxonomy through `VocabularyTopic`.
- Collection <-> Vocabulary: many-to-many curated content membership through target `CollectionVocabulary`.
- User <-> Collection: membership through target `UserCollection`.
- User <-> Vocabulary: global learner state through `UserVocabulary`.

Topic and CEFR are metadata. Collection is a learning-content unit.

### Multi-Collection invariant

The same Vocabulary may belong to many Collections.

For the same learner and Vocabulary there must remain only one `UserVocabulary(userId, vocabularyId)` record/state.

### Joining a Collection

Joining must not pre-create all UserVocabulary rows.

Preferred behavior is lazy creation when selected for actual learning.

### Removing/deleting Collection content

Removing Vocabulary from a Collection or deleting/deactivating a Collection must not erase independent learner history:

- `UserVocabulary`;
- `ReviewLog`;
- LearningSession history;
- XP/history.

### Shared content deletion

Prefer deactivation for shared/system content referenced by learner history.

## 15. Authorization

- learner personal data requires authenticated ownership checks;
- learner cannot access another learner's private Collection/session/history;
- USER Collection owner controls private content;
- normal learner cannot create/modify SYSTEM Collection ownership;
- admin-only operations require server-side ADMIN checks;
- PUBLIC/UNLISTED behavior should only be enabled when explicitly implemented.

## 16. Current Development Order

After Architecture v1.1:

1. TECH-05 Collection-domain readiness and migration.
2. L-35 Explore Collections.
3. L-36 Collection Detail.
4. L-37 Save / Join Collection.
5. bootstrap official/system Collections.
6. L-38 My Collections.
7. L-39 Create Collection.
8. L-40 Manage Collection Vocabulary.
9. L-41 Study by Collection.
10. refactor L-42 daily-learning source to Collections-first.
11. continue learning UX / Hint / Skip as appropriate.
12. Flashcard / SRS.
13. Quiz.
14. Progress / Admin.
15. Phase 2 community features.

## 17. Requirement Sources

Use this order:

1. explicit current task;
2. verified implementation for what exists now;
3. `docs/PROJECT_CONTEXT.md`;
4. `docs/COLLECTION_ARCHITECTURE.md`;
5. this file;
6. `docs/DATABASE.md`;
7. architecture decisions under `docs/decisions/`;
8. historical documents under `docs/references/`.

Historical references do not override Architecture v1.1 product decisions.
