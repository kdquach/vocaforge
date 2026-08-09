# Vocabulary Learning Platform — ERD

**Database:** PostgreSQL 15+  
**Scope:** Functional Specification + SRS + Quiz + Writing Practice + Gamification + Leaderboard  
**DDL:** `vocabulary_learning_platform_postgresql.sql`

## 1. Core design rules

1. `vocabularies` stores shared/personal vocabulary content; it does **not** store a learner's progress.
2. `user_vocabularies` is the core User ↔ Vocabulary junction and the source of truth for current SRS state.
3. `review_logs` is append-only review history; it must not replace `user_vocabularies`.
4. Vocabulary ↔ Topic is many-to-many through `vocabulary_topics`.
5. Deck ↔ Vocabulary is many-to-many through `deck_vocabularies`.
6. `total_learned = LEARNING + REVIEWING + MASTERED`. Merely viewing a word never increases this metric.
7. Weekly/monthly leaderboard is derived from time-windowed `xp_transactions`; rank is not stored on `users`.
8. `user_daily_stats` is a derived cache for heatmaps/streak/dashboard. Event/history tables remain the source of truth.
9. Shared content should normally be deactivated (`is_active = false`) instead of hard-deleted.

## 2. Identity and authentication

```mermaid
erDiagram
    USERS ||--o{ OAUTH_ACCOUNTS : connects
    USERS ||--o{ AUTH_TOKENS : owns
    USERS ||--o| USER_LEARNING_PREFERENCES : configures
    USERS ||--o{ PLACEMENT_TEST_ATTEMPTS : takes

    USERS {
        uuid id PK
        varchar email UK
        varchar display_name
        enum role
        enum status
        boolean leaderboard_visible
    }
    OAUTH_ACCOUNTS {
        uuid id PK
        uuid user_id FK
        enum provider
        varchar provider_user_id UK
    }
    AUTH_TOKENS {
        uuid id PK
        uuid user_id FK
        enum token_type
        varchar token_hash UK
        timestamptz expires_at
    }
    USER_LEARNING_PREFERENCES {
        uuid user_id PK_FK
        enum current_cefr_level
        enum target_cefr_level
        numeric ielts_target
        smallint daily_vocab_goal
    }
    PLACEMENT_TEST_ATTEMPTS {
        uuid id PK
        uuid user_id FK
        numeric score
        enum suggested_cefr_level
        jsonb answers
    }
```

## 3. Vocabulary content and topics

```mermaid
erDiagram
    USERS ||--o{ VOCABULARIES : may_own
    VOCABULARIES ||--|{ VOCABULARY_SENSES : has
    VOCABULARIES ||--o{ VOCABULARY_EXAMPLES : has
    VOCABULARY_SENSES ||--o{ VOCABULARY_EXAMPLES : explains
    VOCABULARIES ||--o{ VOCABULARY_COLLOCATIONS : has

    VOCABULARIES {
        uuid id PK
        varchar word
        enum part_of_speech
        enum cefr_level
        enum source
        uuid owner_user_id FK
        boolean is_active
    }
    VOCABULARY_SENSES {
        uuid id PK
        uuid vocabulary_id FK
        text definition_en
        text meaning_vi
        smallint sense_order
    }
    VOCABULARY_EXAMPLES {
        uuid id PK
        uuid vocabulary_id FK
        uuid sense_id FK
        text sentence_en
        text translation_vi
    }
    VOCABULARY_COLLOCATIONS {
        uuid id PK
        uuid vocabulary_id FK
        varchar phrase
        text meaning_vi
    }
```

```mermaid
erDiagram
    VOCABULARIES ||--o{ VOCABULARY_TOPICS : classified_as
    TOPICS ||--o{ VOCABULARY_TOPICS : contains
    USERS ||--o{ USER_INTERESTED_TOPICS : selects
    TOPICS ||--o{ USER_INTERESTED_TOPICS : preferred_by
    VOCABULARIES ||--o{ VOCABULARY_RELATIONS : source_word

    TOPICS {
        uuid id PK
        varchar name UK
        varchar slug UK
        boolean is_active
    }
    VOCABULARY_TOPICS {
        uuid vocabulary_id PK_FK
        uuid topic_id PK_FK
    }
    USER_INTERESTED_TOPICS {
        uuid user_id PK_FK
        uuid topic_id PK_FK
    }
    VOCABULARY_RELATIONS {
        uuid id PK
        uuid vocabulary_id FK
        uuid related_vocabulary_id FK
        enum relation_type
    }
```

> `vocabulary_relations.related_vocabulary_id` also references `vocabularies.id`. It models synonym, antonym, word-family and related-word links.

## 4. Personal vocabulary, Deck and SRS

```mermaid
erDiagram
    USERS ||--o{ USER_VOCABULARIES : learns
    VOCABULARIES ||--o{ USER_VOCABULARIES : tracked_for
    USERS ||--o{ DECKS : creates
    DECKS ||--o{ DECK_VOCABULARIES : contains
    VOCABULARIES ||--o{ DECK_VOCABULARIES : included_in

    USER_VOCABULARIES {
        uuid user_id PK_FK
        uuid vocabulary_id PK_FK
        enum status
        boolean is_favorite
        timestamptz next_review_at
        integer interval_days
        numeric ease_factor
        integer review_count
    }
    DECKS {
        uuid id PK
        uuid user_id FK
        varchar name
        boolean is_archived
    }
    DECK_VOCABULARIES {
        uuid deck_id PK_FK
        uuid vocabulary_id PK_FK
        timestamptz added_at
    }
```

```mermaid
erDiagram
    USERS ||--o{ LEARNING_SESSIONS : studies
    LEARNING_SESSIONS ||--o{ LEARNING_SESSION_ITEMS : contains
    VOCABULARIES ||--o{ LEARNING_SESSION_ITEMS : practiced_as
    USERS ||--o{ REVIEW_LOGS : produces
    VOCABULARIES ||--o{ REVIEW_LOGS : reviewed_in
    LEARNING_SESSIONS ||--o{ REVIEW_LOGS : records

    LEARNING_SESSIONS {
        uuid id PK
        uuid user_id FK
        enum session_type
        enum status
        enum source
        timestamptz started_at
        timestamptz completed_at
    }
    LEARNING_SESSION_ITEMS {
        uuid id PK
        uuid session_id FK
        uuid vocabulary_id FK
        smallint item_order
        boolean was_correct
    }
    REVIEW_LOGS {
        uuid id PK
        uuid user_id FK
        uuid vocabulary_id FK
        enum rating
        enum previous_status
        enum new_status
        timestamptz reviewed_at
    }
```

### SRS state flow

`NEW → LEARNING → REVIEWING → MASTERED`

- `user_vocabularies` keeps the latest state (`status`, `next_review_at`, `interval_days`, `ease_factor`, counts).
- Each Again/Hard/Good/Easy action appends one row to `review_logs` with before/after SRS values.
- A lapse may move a word from `MASTERED` back to `REVIEWING` if the service's SRS policy allows it.

## 5. Quiz and AI writing practice

```mermaid
erDiagram
    USERS ||--o{ QUIZ_ATTEMPTS : takes
    QUIZ_ATTEMPTS ||--|{ QUIZ_ATTEMPT_ITEMS : contains
    VOCABULARIES ||--o{ QUIZ_ATTEMPT_ITEMS : tests
    USERS ||--o{ WRITING_ATTEMPTS : writes
    VOCABULARIES ||--o{ WRITING_ATTEMPTS : uses

    QUIZ_ATTEMPTS {
        uuid id PK
        uuid user_id FK
        enum quiz_type
        enum status
        numeric score
        timestamptz started_at
    }
    QUIZ_ATTEMPT_ITEMS {
        uuid id PK
        uuid quiz_attempt_id FK
        uuid vocabulary_id FK
        enum question_type
        jsonb options
        boolean is_correct
    }
    WRITING_ATTEMPTS {
        uuid id PK
        uuid user_id FK
        uuid vocabulary_id FK
        text sentence
        enum evaluation_status
        jsonb feedback
        boolean is_saved
    }
```

## 6. Gamification, progress and notifications

```mermaid
erDiagram
    USERS ||--o{ XP_TRANSACTIONS : earns
    USERS ||--o{ USER_ACHIEVEMENTS : unlocks
    ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : awarded_as
    USERS ||--o{ USER_DAILY_STATS : aggregates
    USERS ||--o{ NOTIFICATIONS : receives

    XP_TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        integer amount
        enum source_type
        varchar event_key UK
        timestamptz created_at
    }
    ACHIEVEMENTS {
        uuid id PK
        varchar code UK
        enum condition_type
        numeric condition_value
        integer xp_reward
    }
    USER_ACHIEVEMENTS {
        uuid user_id PK_FK
        uuid achievement_id PK_FK
        timestamptz unlocked_at
    }
    USER_DAILY_STATS {
        uuid user_id PK_FK
        date activity_date PK
        integer words_learned
        integer xp_earned
        boolean daily_goal_completed
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        enum type
        timestamptz read_at
    }
```

```mermaid
erDiagram
    USERS ||--o{ ADMIN_AUDIT_LOGS : performs
    USERS {
        uuid id PK
        enum role
    }
    ADMIN_AUDIT_LOGS {
        uuid id PK
        uuid admin_id FK
        varchar action
        varchar entity_type
        uuid entity_id
        jsonb old_data
        jsonb new_data
    }
```

## 7. Complete table inventory

| # | Table | Purpose | Phase |
|---:|---|---|---|
| 1 | `users` | Identity, role, account status | MVP |
| 2 | `oauth_accounts` | Google sign-in identities | MVP |
| 3 | `auth_tokens` | Verify/reset/refresh token hashes | MVP |
| 4 | `topics` | Admin-managed vocabulary topics | MVP |
| 5 | `vocabularies` | System and personal headwords | MVP |
| 6 | `vocabulary_senses` | English definitions + Vietnamese meanings | MVP |
| 7 | `vocabulary_examples` | Example sentences | MVP |
| 8 | `vocabulary_collocations` | Collocations | Phase 2 |
| 9 | `vocabulary_relations` | Synonym/antonym/word family | Phase 2 |
| 10 | `vocabulary_topics` | Vocabulary ↔ Topic N–N | MVP |
| 11 | `user_learning_preferences` | Level, IELTS target, daily goal, settings | MVP |
| 12 | `user_interested_topics` | Learner-selected topic preferences | MVP |
| 13 | `placement_test_attempts` | Onboarding level assessment | Phase 2 |
| 14 | `user_vocabularies` | Personal learning/SRS state | MVP/Core |
| 15 | `decks` | Learner-created vocabulary decks | MVP |
| 16 | `deck_vocabularies` | Deck ↔ Vocabulary N–N | MVP |
| 17 | `learning_sessions` | Learn/review/flashcard session history | MVP |
| 18 | `learning_session_items` | Vocabulary included in each session | MVP |
| 19 | `review_logs` | SRS review event history | MVP/Core |
| 20 | `quiz_attempts` | Quiz sessions and scores | MVP |
| 21 | `quiz_attempt_items` | Individual quiz answers | MVP |
| 22 | `writing_attempts` | AI-assisted sentence practice | Phase 2 |
| 23 | `xp_transactions` | Auditable XP event ledger | Phase 2 |
| 24 | `achievements` | Achievement definitions | Phase 2 |
| 25 | `user_achievements` | Learner unlocks | Phase 2 |
| 26 | `user_daily_stats` | Heatmap/streak/dashboard cache | Phase 2 |
| 27 | `notifications` | In-app reminders/notifications | Phase 2 |
| 28 | `admin_audit_logs` | Admin content-change audit trail | Advanced |

Views:

- `v_user_learning_stats`: total learned + New/Learning/Reviewing/Mastered counts.
- `v_leaderboard_all_time`: public active learners with learned/mastered/XP totals.

## 8. Important indexes

| Query | Index |
|---|---|
| Login by email | unique `lower(users.email)` |
| Search vocabulary | `lower(vocabularies.word)` |
| Filter by CEFR | `(cefr_level, is_active)` |
| Filter topic | `(topic_id, vocabulary_id)` on `vocabulary_topics` |
| Learner status | `(user_id, status)` on `user_vocabularies` |
| Words due today | `(user_id, next_review_at)` partial index |
| Review history | `(user_id, reviewed_at desc)` |
| Weekly/monthly XP | `(user_id, created_at desc)` + `created_at` |
| Unread notifications | partial `(user_id, created_at desc)` |

## 9. Backend implementation boundary

The database enforces structural integrity. The service layer should own business rules such as:

- selecting Today/Topic/Deck learning items;
- changing `NEW → LEARNING → REVIEWING → MASTERED`;
- calculating Again/Hard/Good/Easy intervals;
- updating `user_vocabularies` and inserting `review_logs` in the same transaction;
- issuing XP exactly once using `xp_transactions.event_key`;
- awarding achievements;
- rebuilding/upserting `user_daily_stats`;
- computing weekly/monthly ranking using a requested time window;
- ensuring learners cannot access another learner's personal vocabulary/decks.

This keeps controllers/routes thin and prevents the database schema from becoming a collection of UI-specific fields.

