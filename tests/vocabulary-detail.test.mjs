import assert from "node:assert/strict";
import test from "node:test";

import {
  buildVocabularyDetailHref,
  buildVocabularyDetailWhere,
  isValidVocabularyId,
  mapVocabularyDetailItem,
  selectVocabularyDetailDisplaySense,
  vocabularyDetailSelect,
} from "../src/lib/vocabulary-detail.ts";

const CURRENT_USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const VOCABULARY_ID = "33333333-3333-4333-8333-333333333333";

function createVocabularyDetailRow(overrides = {}) {
  return {
    id: VOCABULARY_ID,
    word: "algorithm",
    ipa: "/ˈælɡərɪðəm/",
    audioUrl: "https://example.test/audio.mp3",
    partOfSpeech: "NOUN",
    cefrLevel: "B2",
    isActive: true,
    source: "SYSTEM",
    senses: [
      {
        id: "44444444-4444-4444-8444-444444444444",
        definitionEn: "A set of steps for solving a problem.",
        meaningVi: "thuật toán",
        senseOrder: 1,
        isPrimary: true,
      },
    ],
    examples: [
      {
        id: "55555555-5555-4555-8555-555555555555",
        sentenceEn: "The algorithm sorts the data.",
        translationVi: "Thuật toán sắp xếp dữ liệu.",
        displayOrder: 1,
      },
    ],
    vocabularyTopics: [
      {
        topic: {
          id: "66666666-6666-4666-8666-666666666666",
          name: "Technology",
          slug: "technology",
          isActive: true,
        },
      },
    ],
    userVocabularies: [
      {
        userId: CURRENT_USER_ID,
        status: "NEW",
      },
    ],
    ...overrides,
  };
}

test("active SYSTEM Vocabulary can be retrieved", () => {
  assert.deepEqual(buildVocabularyDetailWhere(VOCABULARY_ID), {
    id: VOCABULARY_ID,
    isActive: true,
    source: "SYSTEM",
  });
});

test("inactive Vocabulary cannot be viewed", () => {
  const where = buildVocabularyDetailWhere(VOCABULARY_ID);

  assert.equal(where.isActive, true);
});

test("USER Vocabulary cannot be accessed through this learner detail route", () => {
  const where = buildVocabularyDetailWhere(VOCABULARY_ID);

  assert.equal(where.source, "SYSTEM");
});

test("unknown or malformed Vocabulary returns no valid detail target", () => {
  assert.equal(isValidVocabularyId("not-a-vocabulary-id"), false);
  assert.equal(isValidVocabularyId(VOCABULARY_ID), true);
});

test("Vietnamese meaning comes from VocabularySense.meaningVi", () => {
  const item = mapVocabularyDetailItem({
    row: createVocabularyDetailRow(),
    authenticatedUserId: CURRENT_USER_ID,
  });

  assert.equal(item.primaryMeaningVi, "thuật toán");
  assert.equal(selectVocabularyDetailDisplaySense(createVocabularyDetailRow().senses)?.meaningVi, "thuật toán");
});

test("inactive Topics are excluded", () => {
  const item = mapVocabularyDetailItem({
    row: createVocabularyDetailRow({
      vocabularyTopics: [
        createVocabularyDetailRow().vocabularyTopics[0],
        {
          topic: {
            id: "77777777-7777-4777-8777-777777777777",
            name: "Archived",
            slug: "archived",
            isActive: false,
          },
        },
      ],
    }),
    authenticatedUserId: CURRENT_USER_ID,
  });

  assert.deepEqual(item.topics, [
    {
      id: "66666666-6666-4666-8666-666666666666",
      name: "Technology",
      slug: "technology",
    },
  ]);
});

test("current learner's UserVocabulary status is returned correctly", () => {
  const item = mapVocabularyDetailItem({
    row: createVocabularyDetailRow(),
    authenticatedUserId: CURRENT_USER_ID,
  });

  assert.equal(item.learnerStatus, "NEW");
  assert.equal(item.learnerStatusLabel, "Mới thêm");
});

test("another learner's UserVocabulary does not leak into detail response", () => {
  const item = mapVocabularyDetailItem({
    row: createVocabularyDetailRow({
      userVocabularies: [{ userId: OTHER_USER_ID, status: "MASTERED" }],
    }),
    authenticatedUserId: CURRENT_USER_ID,
  });

  assert.equal(item.learnerStatus, null);
  assert.equal(item.learnerStatusLabel, null);
});

test("word, POS, and CEFR are mapped correctly", () => {
  const item = mapVocabularyDetailItem({
    row: createVocabularyDetailRow(),
    authenticatedUserId: CURRENT_USER_ID,
  });

  assert.equal(item.word, "algorithm");
  assert.equal(item.partOfSpeechLabel, "Danh từ");
  assert.equal(item.cefrLevel, "B2");
});

test("IPA and audio appear only when present", () => {
  const withMedia = mapVocabularyDetailItem({
    row: createVocabularyDetailRow(),
    authenticatedUserId: CURRENT_USER_ID,
  });
  const withoutMedia = mapVocabularyDetailItem({
    row: createVocabularyDetailRow({ ipa: null, audioUrl: null }),
    authenticatedUserId: CURRENT_USER_ID,
  });

  assert.equal(withMedia.ipa, "/ˈælɡərɪðəm/");
  assert.equal(withMedia.audioUrl, "https://example.test/audio.mp3");
  assert.equal(withoutMedia.ipa, null);
  assert.equal(withoutMedia.audioUrl, null);
});

test("multiple active Topics do not create duplicate detail records", () => {
  const item = mapVocabularyDetailItem({
    row: createVocabularyDetailRow({
      vocabularyTopics: [
        createVocabularyDetailRow().vocabularyTopics[0],
        createVocabularyDetailRow().vocabularyTopics[0],
      ],
    }),
    authenticatedUserId: CURRENT_USER_ID,
  });

  assert.equal(item.topics.length, 1);
});

test("detail query performs no mutation", () => {
  assert.equal("create" in vocabularyDetailSelect, false);
  assert.equal("update" in vocabularyDetailSelect, false);
  assert.equal("delete" in vocabularyDetailSelect, false);
});

test("detail href uses the Vocabulary primary key", () => {
  assert.equal(
    buildVocabularyDetailHref(VOCABULARY_ID),
    `/vocabulary/${VOCABULARY_ID}`,
  );
});
