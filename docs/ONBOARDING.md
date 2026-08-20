# VocaForge Onboarding MVP

## Implemented scope

Sprint 3 implements the first learner onboarding flow on `/onboarding`:

1. Select the current CEFR level (`A1`, `A2`, `B1`, `B2`, `C1`, or `C2`).
2. Select a daily new-vocabulary goal (`5`, `10`, `15`, or `20`).
3. Select one or more active Topics loaded from the database.

Placement testing, suggested levels, IELTS targets, daily study time, and profile
editing are not part of this milestone. Later preference editing is implemented
separately on `/settings/learning`; see `docs/LEARNING_PREFERENCES.md`.

## Access and redirects

The onboarding page and Dashboard enforce state on the server:

- No valid session: `/login?next=/onboarding`.
- Non-active account: the existing unavailable-account login flow.
- Unverified email: `/verify-email`.
- Verified, active user with no `onboardingCompletedAt`: `/onboarding`.
- Completed user opening `/onboarding`: `/dashboard`.
- Incomplete user opening `/dashboard`: `/onboarding`.

The browser does not receive a user ID for persistence and client state is not used as
an authorization boundary.

## Persistence

The final wizard step invokes a server action. The server validates the complete input,
derives the user from the Better Auth session, and rechecks account status and email
verification. It then uses one Prisma transaction to:

1. Confirm every submitted Topic exists and has `isActive = true`.
2. Upsert `UserLearningPreference.currentCefrLevel` and `dailyVocabGoal` by `userId`.
3. Synchronize `UserInterestedTopic` relations for that user.
4. Set `User.onboardingCompletedAt` only after the other writes succeed.

The preference primary key and the compound user-topic primary key prevent duplicate
records. Topic IDs are deduplicated before persistence, and a retry after completion is
treated as a successful no-op.

Existing incomplete users may see valid existing preference and active Topic selections
prefilled. They are marked complete only after confirming the final step.

## Empty Topic state

Only active Topics are shown. If none exist, the final step explains that setup cannot
yet be completed and disables the completion action. This milestone does not create or
seed fake production Topics.

## Initial Topic catalog

The Functional Specification identifies six initial public Topic groups: Education,
Environment, Technology, Health, Work, and Society. Their stable slugs use the lowercase
English names. No official descriptions or images are defined, so bootstrap data leaves
those optional fields empty rather than inventing production copy.

The repository provides an idempotent, non-destructive bootstrap command. It runs as a
dry run by default:

```text
npm run topics:bootstrap
```

After reviewing the plan, an authorized operator may explicitly apply it:

```text
npm run topics:bootstrap -- --apply
```

The command creates only missing approved Topics. It never deletes, renames, edits, or
reactivates existing Topics. A name/slug mismatch is reported as a conflict and stops
the apply operation atomically. Production apply remains an explicit deployment
operation and must not be run as part of a normal application build.
