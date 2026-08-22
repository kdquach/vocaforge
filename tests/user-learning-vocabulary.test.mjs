import assert from "node:assert/strict";
import test from "node:test";

import {
  buildUserLearningVocabularyWhere,
  getLearningStatusLabel,
  mapUserLearningVocabularyItems,
  resolveUserLearningVocabularySearch,
  userLearningVocabularySelect,
} from "../src/lib/user-learning-vocabulary.ts";

const CURRENT_USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const VOCABULARY_ID = "33333333-3333-4333-8333-333333333333";

function createUserVocabularyRow(overrides = {}) {
  return {
    vocabularyId: VOCABULARY_ID,
    status: "NEW",
    createdAt: new Date("2026-08-22T12:22:05.141Z"),
    vocabulary: {
      id: VOCABULARY_ID,
      word: "algorithm",
      partOfSpeech: "NOUN",
      cefrLevel: "B2",
      senses: [
        {
          id: "44444444-4444-4444-8444-444444444444",
          definitionEn: "A set of steps for solving a problem.",
          meaningVi: "thuật toán",
          senseOrder: 1,
          isPrimary: true,
        },
      ],
      vocabularyTopics: [
        {
          topic: {
            id: "55555555-5555-4555-8555-555555555555",
            name: "Technology",
            slug: "technology",
          },
        },
      ],
    },
    ...overrides,
  };
}

test("only the current learner's UserVocabulary is queried", () => {
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
  });

  assert.equal(where.userId, CURRENT_USER_ID);
  assert.notEqual(where.userId, OTHER_USER_ID);
});

test("another user's records are excluded by the ownership filter", () => {
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "algorithm",
  });

  assert.equal(where.userId, CURRENT_USER_ID);
  assert.deepEqual(where.vocabulary, {
    word: {
      contains: "algorithm",
      mode: "insensitive",
    },
  });
});

test("linked Vocabulary data is mapped for display", () => {
  const [item] = mapUserLearningVocabularyItems([createUserVocabularyRow()]);

  assert.equal(item.word, "algorithm");
  assert.equal(item.partOfSpeechLabel, "Danh từ");
  assert.equal(item.cefrLevel, "B2");
  assert.deepEqual(item.topics, [
    {
      id: "55555555-5555-4555-8555-555555555555",
      name: "Technology",
      slug: "technology",
    },
  ]);
});

test("Vietnamese meaning is sourced from the deterministic display sense", () => {
  const [item] = mapUserLearningVocabularyItems([
    createUserVocabularyRow({
      vocabulary: {
        ...createUserVocabularyRow().vocabulary,
        senses: [
          {
            id: "66666666-6666-4666-8666-666666666666",
            definitionEn: "Secondary sense.",
            meaningVi: "nghĩa phụ",
            senseOrder: 2,
            isPrimary: false,
          },
          {
            id: "77777777-7777-4777-8777-777777777777",
            definitionEn: "Primary sense.",
            meaningVi: "nghĩa chính",
            senseOrder: 1,
            isPrimary: true,
          },
        ],
      },
    }),
  ]);

  assert.equal(item.meaningVi, "nghĩa chính");
});

test("NEW status is preserved and displayed with a friendly label", () => {
  const [item] = mapUserLearningVocabularyItems([createUserVocabularyRow()]);

  assert.equal(item.status, "NEW");
  assert.equal(item.statusLabel, "Mới thêm");
  assert.equal(getLearningStatusLabel("NEW"), "Mới thêm");
});

test("empty learning list is supported", () => {
  assert.deepEqual(mapUserLearningVocabularyItems([]), []);
  assert.equal(resolveUserLearningVocabularySearch({ q: "  algorithm  " }), "algorithm");
});

test("learning list query shape does not mutate Vocabulary or UserVocabulary data", () => {
  const where = buildUserLearningVocabularyWhere({
    authenticatedUserId: CURRENT_USER_ID,
    searchQuery: "",
  });

  assert.equal("data" in where, false);
  assert.equal("create" in userLearningVocabularySelect, false);
  assert.equal("update" in userLearningVocabularySelect, false);
  assert.equal("delete" in userLearningVocabularySelect, false);
  assert.equal("xpTransaction" in userLearningVocabularySelect, false);
  assert.equal("learningSession" in userLearningVocabularySelect, false);
  assert.equal("reviewLog" in userLearningVocabularySelect, false);
});
