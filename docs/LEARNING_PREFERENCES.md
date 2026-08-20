# VocaForge Learning Preferences MVP

## Implemented scope

L-116 is implemented on `/settings/learning`. A learner can update the same three
preferences established during Onboarding:

- current CEFR level (`A1` through `C2`);
- daily new-vocabulary goal (`5`, `10`, `15`, or `20`);
- one or more active interested Topics.

No additional recommendation mode, placement test, IELTS target, reminder setting, or
new preference field is introduced.

## Access and ownership

The page and its Server Action require a valid Better Auth session, an `ACTIVE` account,
verified email, and completed Onboarding. Guests are sent to
`/login?next=/settings/learning`; the other states reuse the Profile redirect policy.

The current user ID is always derived from the server session. The client does not send
or select a user ID.

## Validation and persistence

Learning Settings and Onboarding share one validation source for CEFR, daily goal, Topic
UUID format, Topic deduplication, and the minimum selection of one Topic. The current
Onboarding rule has no maximum Topic count, so L-116 does not invent one.

The Server Action rejects fields outside the three supported preferences. It then uses
one Prisma transaction to recheck the learner state, confirm every submitted Topic
exists and is active, upsert only `currentCefrLevel` and `dailyVocabGoal`, and replace
only that learner's `UserInterestedTopic` rows.

The update does not touch `UserVocabulary`, XP, streaks, learning sessions, reviews, or
other preference columns. Profile, Dashboard, and Learning Settings are revalidated
after a successful write.
