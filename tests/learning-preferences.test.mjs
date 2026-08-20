import assert from "node:assert/strict";
import test from "node:test";

import {
  buildLearningPreferenceMutation,
  hasEverySubmittedTopicActive,
  validateLearningPreferencesInput,
} from "../src/lib/learning-preferences.ts";
import { getProtectedLearnerRedirect } from "../src/lib/learner-access.ts";

const TOPIC_ONE = "11111111-1111-4111-8111-111111111111";
const TOPIC_TWO = "22222222-2222-4222-8222-222222222222";

test("accepts a valid learning-preference payload", () => {
  assert.deepEqual(
    validateLearningPreferencesInput({
      currentCefrLevel: "B1",
      dailyVocabGoal: 10,
      topicIds: [TOPIC_ONE, TOPIC_TWO],
    }),
    {
      success: true,
      data: {
        currentCefrLevel: "B1",
        dailyVocabGoal: 10,
        topicIds: [TOPIC_ONE, TOPIC_TWO],
      },
    },
  );
});

test("rejects unsupported CEFR and daily-goal values", () => {
  const invalidCefr = validateLearningPreferencesInput({
    currentCefrLevel: "B3",
    dailyVocabGoal: 10,
    topicIds: [TOPIC_ONE],
  });
  const invalidGoal = validateLearningPreferencesInput({
    currentCefrLevel: "B1",
    dailyVocabGoal: 25,
    topicIds: [TOPIC_ONE],
  });

  assert.equal(invalidCefr.success, false);
  assert.equal(invalidCefr.fieldErrors.currentCefrLevel.length > 0, true);
  assert.equal(invalidGoal.success, false);
  assert.equal(invalidGoal.fieldErrors.dailyVocabGoal.length > 0, true);
});

test("deduplicates valid Topic IDs before persistence", () => {
  const result = validateLearningPreferencesInput({
    currentCefrLevel: "A2",
    dailyVocabGoal: 5,
    topicIds: [TOPIC_ONE, TOPIC_ONE, TOPIC_TWO],
  });

  assert.equal(result.success, true);
  assert.deepEqual(result.data.topicIds, [TOPIC_ONE, TOPIC_TWO]);
});

test("rejects an empty Topic selection and malformed Topic IDs", () => {
  const empty = validateLearningPreferencesInput({
    currentCefrLevel: "A1",
    dailyVocabGoal: 5,
    topicIds: [],
  });
  const malformed = validateLearningPreferencesInput({
    currentCefrLevel: "A1",
    dailyVocabGoal: 5,
    topicIds: ["not-a-topic-id"],
  });

  assert.equal(empty.success, false);
  assert.equal(empty.fieldErrors.topicIds.length > 0, true);
  assert.equal(malformed.success, false);
  assert.equal(malformed.fieldErrors.topicIds.length > 0, true);
});

test("rejects fields outside the L-116 payload", () => {
  const result = validateLearningPreferencesInput({
    currentCefrLevel: "C1",
    dailyVocabGoal: 20,
    topicIds: [TOPIC_ONE],
    leaderboardVisible: false,
  });

  assert.equal(result.success, false);
  assert.match(result.message, /không được hỗ trợ/i);
});

test("requires every submitted Topic to exist in the active Topic result", () => {
  assert.equal(
    hasEverySubmittedTopicActive([TOPIC_ONE, TOPIC_TWO], [TOPIC_ONE, TOPIC_TWO]),
    true,
  );
  assert.equal(
    hasEverySubmittedTopicActive([TOPIC_ONE, TOPIC_TWO], [TOPIC_ONE]),
    false,
  );
  assert.equal(
    hasEverySubmittedTopicActive([TOPIC_ONE], []),
    false,
  );
});

test("protected learning settings redirect invalid learner states", () => {
  const activeUser = {
    status: "ACTIVE",
    emailVerified: true,
    onboardingCompletedAt: new Date("2026-08-20T00:00:00.000Z"),
  };

  assert.equal(
    getProtectedLearnerRedirect({
      hasSession: false,
      user: null,
      nextPath: "/settings/learning",
    }),
    "/login?next=/settings/learning",
  );
  assert.equal(
    getProtectedLearnerRedirect({
      hasSession: true,
      user: { ...activeUser, status: "SUSPENDED" },
      nextPath: "/settings/learning",
    }),
    "/login?error=account-unavailable",
  );
  assert.equal(
    getProtectedLearnerRedirect({
      hasSession: true,
      user: { ...activeUser, emailVerified: false },
      nextPath: "/settings/learning",
    }),
    "/verify-email",
  );
  assert.equal(
    getProtectedLearnerRedirect({
      hasSession: true,
      user: { ...activeUser, onboardingCompletedAt: null },
      nextPath: "/settings/learning",
    }),
    "/onboarding",
  );
  assert.equal(
    getProtectedLearnerRedirect({
      hasSession: true,
      user: activeUser,
      nextPath: "/settings/learning",
    }),
    null,
  );
});

test("builds an update limited to learning preferences and interested Topics", () => {
  const mutation = buildLearningPreferenceMutation("learner-1", {
    currentCefrLevel: "B2",
    dailyVocabGoal: 15,
    topicIds: [TOPIC_ONE, TOPIC_TWO],
  });

  assert.deepEqual(Object.keys(mutation).sort(), [
    "preference",
    "topicCreate",
    "topicDelete",
  ]);
  assert.deepEqual(mutation.preference.update, {
    currentCefrLevel: "B2",
    dailyVocabGoal: 15,
  });
  assert.deepEqual(mutation.topicDelete, { where: { userId: "learner-1" } });
  assert.deepEqual(mutation.topicCreate.data, [
    { userId: "learner-1", topicId: TOPIC_ONE },
    { userId: "learner-1", topicId: TOPIC_TWO },
  ]);
  assert.equal("userVocabulary" in mutation, false);
  assert.equal("xp" in mutation, false);
  assert.equal("streak" in mutation, false);
});
