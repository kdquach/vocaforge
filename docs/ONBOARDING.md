# VocaForge Onboarding MVP

## Implemented scope

Sprint 3 implements the first learner onboarding flow on `/onboarding`:

1. Select the current CEFR level (`A1`, `A2`, `B1`, `B2`, `C1`, or `C2`).
2. Select a daily new-vocabulary goal (`5`, `10`, `15`, or `20`).
3. Select one or more active Topics loaded from the database.

Placement testing, suggested levels, IELTS targets, daily study time, profile editing,
and later preference editing are not part of this milestone.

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
