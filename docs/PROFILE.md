# VocaForge Profile MVP

## Implemented scope

Sprint 3 adds two protected learner routes:

- `/profile` implements L-08 View Profile.
- `/settings/profile` implements L-09 Edit Profile.

Both routes require a valid Better Auth session, an `ACTIVE` user, verified email, and
completed onboarding. The routes derive the current user from the server session and do
not accept another user's ID.

## Profile data

The Profile page reads only the fields required from `User`,
`UserLearningPreference`, `UserInterestedTopic`, `Topic`, `UserVocabulary`,
`UserDailyStat`, and `XpTransaction`.

- Total Learned Vocabulary counts `LEARNING`, `REVIEWING`, and `MASTERED`; it excludes
  `NEW`.
- Total XP is the signed sum of existing `XpTransaction.amount` records. No cached or
  invented XP total is displayed.
- Current streak counts consecutive `UserDailyStat` dates where
  `dailyGoalCompleted = true`. A streak may end today or yesterday so it is not broken
  before today's goal has had a chance to be completed. Calendar-day comparison uses
  the learner preference timezone, falling back to `Asia/Ho_Chi_Minh` if the stored
  timezone is unavailable.

Viewing Profile does not create or update learning data. Missing activity renders
accurate zero values and an explanatory empty state.

## Display-name update

The edit page permits only `User.name` to change. The shared Register/Profile validator
trims the value and enforces 2-100 characters on both client and server.

The Server Action:

1. Resolves the user from the Better Auth session.
2. Rechecks account status, email verification, and onboarding state.
3. Accepts only the `name` property and does not mass-assign request data.
4. Uses a conditional Prisma update scoped to the authenticated user.
5. Revalidates Profile, Dashboard, and Profile Settings after success.

Better Auth 1.6.26 includes `updateUser`, but the Profile action uses a narrow Prisma
update because VocaForge's account-status and onboarding rules are domain authorization
checks outside the core endpoint. Application pages avoid stale display names by using
`getSessionUser`, which reads the current `User` record from Prisma, and by revalidating
and refreshing affected routes after the update.

Email changes, avatar upload/removal, and other account-management features remain
outside this milestone. Learning-preference editing is implemented separately on
`/settings/learning`, linked from the Profile preference panel.
