import assert from "node:assert/strict";
import test from "node:test";

import {
  USER_LEARNING_STATUS_FILTERS,
  buildUserLearningVocabularyHref,
  buildUserLearningVocabularyWhere,
  resolveUserLearningVocabularyStatus,
  userLearningVocabularySelect,
} from "../src/lib/user-learning-vocabulary.ts";

const CURRENT_USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";

test("NEW returns only the current user's NEW records", () => {
  const status = resolveUserLearningVocabularyStatus({ status: "NEW" });
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
    selectedStatus: status,
  });

  assert.equal(where.userId, CURRENT_USER_ID);
  assert.equal(where.status, "NEW");
  assert.notEqual(where.userId, OTHER_USER_ID);
});

test("LEARNING filtering works", () => {
  const status = resolveUserLearningVocabularyStatus({ status: "LEARNING" });
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
    selectedStatus: status,
  });

  assert.equal(where.status, "LEARNING");
});

test("REVIEWING filtering works", () => {
  const status = resolveUserLearningVocabularyStatus({ status: "REVIEWING" });
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
    selectedStatus: status,
  });

  assert.equal(where.status, "REVIEWING");
});

test("MASTERED filtering works", () => {
  const status = resolveUserLearningVocabularyStatus({ status: "MASTERED" });
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
    selectedStatus: status,
  });

  assert.equal(where.status, "MASTERED");
});

test("another user's UserVocabulary is excluded", () => {
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
    selectedStatus: "NEW",
  });

  assert.equal(where.userId, CURRENT_USER_ID);
  assert.notEqual(where.userId, OTHER_USER_ID);
});

test("invalid status is safely ignored", () => {
  const status = resolveUserLearningVocabularyStatus({ status: "NOT_ADDED" });
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
    selectedStatus: status,
  });

  assert.equal(status, null);
  assert.equal("status" in where, false);
});

test("status and search compose correctly", () => {
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "algorithm",
    selectedStatus: "NEW",
  });

  assert.equal(where.status, "NEW");
  assert.deepEqual(where.vocabulary, {
    word: {
      contains: "algorithm",
      mode: "insensitive",
    },
  });
  assert.equal(
    buildUserLearningVocabularyHref({
      searchQuery: "algorithm",
      status: "NEW",
    }),
    "/learning?q=algorithm&status=NEW",
  );
});

test("filtering performs no mutation", () => {
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
    selectedStatus: "NEW",
  });

  assert.deepEqual(USER_LEARNING_STATUS_FILTERS, [
    "NEW",
    "LEARNING",
    "REVIEWING",
    "MASTERED",
  ]);
  assert.equal("data" in where, false);
  assert.equal("create" in userLearningVocabularySelect, false);
  assert.equal("update" in userLearningVocabularySelect, false);
  assert.equal("delete" in userLearningVocabularySelect, false);
});
