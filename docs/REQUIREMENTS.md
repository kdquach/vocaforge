# VocaForge Requirements

## 1. Purpose

This file is the implementation-oriented summary of VocaForge product requirements.
It does not replace the original Functional Specification. When exact function IDs,
descriptions, or priorities are needed, read:

- `docs/references/Vocabulary_Learning_Platform_Functional_Specification.docx`

Use this file to understand stable product scope and business rules before changing
application behavior.

## 2. Product Goal

VocaForge is a web-based English vocabulary learning platform centered on a complete
learning loop:

`Discover -> Add to learning -> Learn -> Active Recall / Flashcard -> Spaced Repetition -> Quiz -> Progress`

The goal is a complete, deployable full-stack portfolio product. The core learning
loop has higher priority than optional AI, social, or gamification features.

## 3. Actors

### Guest

An unauthenticated visitor can explore public product content and use authentication
flows.

### Learner

The primary actor. A learner uses onboarding, vocabulary discovery, personal learning,
SRS/review, quizzes, dashboards, progress, and account settings.

### Admin

An administrator manages users, vocabulary content, topics, and platform operations.
Admin actions must preserve learner history where shared content is already referenced.

### Supporting services

Potential supporting actors include Dictionary API, Text-to-Speech, AI Service, Email
Service, and Scheduler/Job Worker. They are not primary human actors and must not be
implemented merely because they appear in the broader specification.

## 4. Priority Model

- **MVP**: required for an end-to-end, deployable core product.
- **Phase 2**: UX, richer progress, social, and gamification enhancements after MVP.
- **Advanced**: AI, anti-abuse, automation, and other optional capabilities.

Unless a task explicitly changes priorities, implement MVP behavior before Phase 2 or
Advanced behavior.

## 5. MVP Scope

### Guest / authentication

MVP requirements include:

- G-01 View Landing Page
- G-02 Explore Vocabulary Topics
- G-04 Register Account
- G-05 Verify Email
- G-06 Login
- G-08 Forgot Password
- G-09 Reset Password

G-07 Login with Google is Phase 2.

Important current milestone boundary: although email verification and password recovery
are part of the overall MVP, the first authentication implementation milestone is only:

`Register -> Login -> Session -> Protected Dashboard -> Logout`

Do not add email verification, forgot/reset password, or Google OAuth to that milestone
unless the current task explicitly requests them.

### Learner onboarding and account

Core MVP behavior includes:

- Select current CEFR level (A1-C2).
- Set a daily vocabulary goal.
- Select interested topics.
- View and edit basic profile information.
- Change password.
- Logout the current session.

The Sprint 3 onboarding foundation implements the first three items on the protected
`/onboarding` route. Incomplete learners are redirected there from `/dashboard`. The
accepted daily vocabulary goals are `5`, `10`, `15`, and `20`; interested Topics must
exist and be active. See `docs/ONBOARDING.md` for the persistence and redirect contract.

L-08 and L-09 are implemented on `/profile` and `/settings/profile`. Profile statistics
are derived from existing learner records, and the MVP editor changes only the display
name. See `docs/PROFILE.md` for the metric and authorization rules.

L-116 is implemented on `/settings/learning`. It lets a completed learner update the
same CEFR level, daily vocabulary goal, and active Topic interests selected during
Onboarding. See `docs/LEARNING_PREFERENCES.md` for validation, authorization, and
persistence rules.

Placement tests, IELTS target, daily study time, avatar upload, account deletion, and
logout-all-devices are later-scope items according to their priorities.

### Vocabulary discovery and detail

Core MVP behavior includes:

- Browse and search system vocabulary.
- Filter by CEFR level and Topic.
- Filter by learner learning status.
- View vocabulary detail.
- Listen to pronunciation/audio.
- View example sentences.

Part-of-speech filtering, collocations, synonyms/antonyms, and word-family views are
Phase 2 unless explicitly reprioritized.

The initial discovery catalog uses first-party content from the VocaForge Internal
Editorial Catalog. Bootstrap must preserve SYSTEM/USER ownership boundaries, must not
create learner progress, and must be dry-run by default. See
`docs/VOCABULARY_CATALOG.md`.

### My Vocabulary

Core MVP behavior includes:

- Add shared vocabulary to the learner's learning list.
- Remove vocabulary from the learning list with appropriate confirmation.
- Favorite and unfavorite vocabulary.

Personal user-created vocabulary and personal notes are Phase 2.

### Decks

Core MVP behavior includes:

- View personal decks.
- Create, rename, and delete a deck.
- Add/remove vocabulary from a deck.
- Study vocabulary by deck.

Deleting a deck or removing a word from a deck must not erase the learner's independent
learning/SRS history for that vocabulary.

### Learning sessions

Core MVP behavior includes:

- Start daily learning from learner goals/preferences and history.
- Learn new vocabulary.
- Show a hint before revealing the answer.
- Skip a vocabulary item without marking it mastered.
- Complete the learning session and record progress.

Mark-as-already-known and pause/resume are Phase 2.

### Flashcard and Spaced Repetition

Core MVP behavior includes:

- Start a flashcard session.
- View the prompt/front side.
- Reveal the answer.
- Rate recall as Again, Hard, Good, or Easy.
- View due reviews.
- Start a review session.
- Review due vocabulary.
- Recalculate review scheduling after each rating.
- Move words through the learning lifecycle according to SRS rules.
- Allow forgotten words to return to a denser review schedule.

### Quiz

Core MVP includes basic quiz flows such as:

- Start a quiz from an appropriate source such as deck/topic/review.
- Multiple choice.
- English -> Vietnamese.
- Vietnamese -> English.
- Fill in the blank.
- Submit answers and show explanations.
- Show quiz result.
- Review incorrect answers.
- Retry a quiz.

Listening/context quiz variants are Phase 2.

### Today Dashboard and progress

Core MVP behavior includes:

- View today's learning plan.
- View daily goal progress.
- View current streak.
- View learning-status statistics.
- View Total Learned Vocabulary.
- View accuracy rate.

Richer history, calendar, study-time breakdowns, and topic/CEFR progress are Phase 2
unless explicitly scheduled.

### Admin

Core MVP behavior includes:

- View the admin dashboard.
- View/search learner accounts.
- View learner detail.
- Deactivate/reactivate users.
- View/search/filter vocabulary.
- Create/update/deactivate/reactivate vocabulary.
- View/create/update/deactivate/reactivate topics.

Bulk import, deeper analytics, advanced anti-abuse, leaderboard configuration, and audit
UI are later-scope items according to the Functional Specification.

## 6. Core Business Rules

### Vocabulary lifecycle

The learning state flow is:

`NEW -> LEARNING -> REVIEWING -> MASTERED`

`MASTERED` is not guaranteed to be permanent. A later lapse may move a word back into a
denser review schedule according to the SRS policy.

### Total Learned Vocabulary

The metric is:

`Total Learned Vocabulary = LEARNING + REVIEWING + MASTERED`

Merely viewing a vocabulary detail page, searching, filtering, or browsing does not
count as learning and must not increment this metric.

### Current SRS state versus history

- `UserVocabulary` is the source of truth for the learner's current per-word learning
  and scheduling state.
- `ReviewLog` is append-oriented historical review data.
- A review operation that changes SRS state should keep current state and history
  consistent, preferably in one transaction.

### Shared vocabulary and personal progress

Shared `Vocabulary` content must not store per-user progress. Per-user state belongs in
`UserVocabulary` and related learner history tables.

### Topic and Deck relationships

- Vocabulary <-> Topic is many-to-many through `VocabularyTopic`.
- Deck <-> Vocabulary is many-to-many through `DeckVocabulary`.
- Deck membership and learner learning state are different concepts.

### Content deletion

Shared vocabulary/topic content referenced by learning history should normally be
deactivated rather than hard-deleted. Preserve historical learner data.

### XP and leaderboard

- Weekly/monthly ranking should be derived from XP/activity inside the selected time
  window rather than a permanent `rank` field on `User`.
- All-time ranking may use cumulative learning metrics and XP.
- Learners should be able to opt out of leaderboard visibility when that feature is
  implemented.
- Leaderboard/gamification is not part of the current auth milestone.

### Derived daily statistics

`UserDailyStat` is a derived/cache-style summary for dashboard, streak, heatmap, and
similar views. Underlying event/history tables remain authoritative for the activity
that produced those summaries.

## 7. Authorization Expectations

- Public pages must not require a learner session.
- Learner pages that expose personal learning data require an authenticated user.
- A learner must not access another learner's private decks, learning state, review
  history, quiz history, or other private resources.
- Admin-only operations require the ADMIN role and must not be protected only by hiding
  UI controls.
- Account status (`ACTIVE`, `SUSPENDED`, `DEACTIVATED`) is a domain authorization concern
  and should be respected by protected application behavior.

## 8. Current Development Order

The planned order is:

1. Stable email/password authentication foundation.
2. Register -> Login -> Session -> Protected Dashboard -> Logout.
3. Remaining planned authentication MVP work when scheduled.
4. Onboarding and learning preferences.
5. Vocabulary discovery/detail and My Vocabulary/Decks.
6. Learning/Flashcard/SRS.
7. Quiz.
8. Today Dashboard and core progress.
9. Admin MVP.
10. Phase 2 and Advanced capabilities.

Do not bundle later steps into an earlier task without an explicit request.

## 9. Requirement Sources

Use this priority when interpreting product behavior:

1. Explicit current task.
2. Current verified implementation where it reflects a deliberate newer decision.
3. `docs/PROJECT_CONTEXT.md`.
4. This file.
5. Original Functional Specification and other documents under `docs/references/`.

When a genuine conflict changes business behavior, report it instead of silently
choosing a new rule.
