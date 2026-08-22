import assert from "node:assert/strict";
import test from "node:test";

import {
  buildUserVocabularyCreateManyMutation,
  getAddVocabularyToLearningResult,
  isVocabularyEligibleForLearningList,
  validateAddVocabularyToLearningInput,
} from "../src/lib/learning-list.ts";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const MALICIOUS_USER_ID = "22222222-2222-4222-8222-222222222222";
const VOCABULARY_ID = "33333333-3333-4333-8333-333333333333";

test("eligible SYSTEM vocabulary can be added for an eligible authenticated user", () => {
  assert.equal(
    isVocabularyEligibleForLearningList({
      id: VOCABULARY_ID,
      isActive: true,
      source: "SYSTEM",
    }),
    true,
  );

  assert.deepEqual(
    buildUserVocabularyCreateManyMutation({
      authenticatedUserId: USER_ID,
      vocabularyId: VOCABULARY_ID,
    }),
    {
      data: [{ userId: USER_ID, vocabularyId: VOCABULARY_ID }],
      skipDuplicates: true,
    },
  );
});

test("duplicate add does not create a second UserVocabulary record", () => {
  const mutation = buildUserVocabularyCreateManyMutation({
    authenticatedUserId: USER_ID,
    vocabularyId: VOCABULARY_ID,
  });

  assert.equal(mutation.skipDuplicates, true);
  assert.deepEqual(getAddVocabularyToLearningResult(0), {
    success: true,
    state: "already-added",
    message: "Từ này đã có trong danh sách học của bạn.",
  });
});

test("inactive Vocabulary cannot be added", () => {
  assert.equal(
    isVocabularyEligibleForLearningList({
      id: VOCABULARY_ID,
      isActive: false,
      source: "SYSTEM",
    }),
    false,
  );
});

test("USER Vocabulary cannot be added", () => {
  assert.equal(
    isVocabularyEligibleForLearningList({
      id: VOCABULARY_ID,
      isActive: true,
      source: "USER",
    }),
    false,
  );
});

test("unknown Vocabulary cannot be added", () => {
  assert.equal(isVocabularyEligibleForLearningList(null), false);
  assert.equal(
    validateAddVocabularyToLearningInput({ vocabularyId: "not-a-vocabulary-id" })
      .success,
    false,
  );
});

test("user identity is derived server-side rather than trusted from mutation input", () => {
  const validation = validateAddVocabularyToLearningInput({
    vocabularyId: VOCABULARY_ID,
    userId: MALICIOUS_USER_ID,
  });
  const mutation = buildUserVocabularyCreateManyMutation({
    authenticatedUserId: USER_ID,
    vocabularyId: VOCABULARY_ID,
  });

  assert.equal(validation.success, true);
  assert.deepEqual(mutation.data, [
    { userId: USER_ID, vocabularyId: VOCABULARY_ID },
  ]);
  assert.notEqual(mutation.data[0].userId, MALICIOUS_USER_ID);
});

test("adding vocabulary does not create XP, progress, or session side effects", () => {
  const mutation = buildUserVocabularyCreateManyMutation({
    authenticatedUserId: USER_ID,
    vocabularyId: VOCABULARY_ID,
  });

  assert.equal("status" in mutation.data[0], false);
  assert.equal("xpTransaction" in mutation, false);
  assert.equal("userDailyStat" in mutation, false);
  assert.equal("learningSession" in mutation, false);
  assert.equal("reviewLog" in mutation, false);
});
