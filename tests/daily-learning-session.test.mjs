import assert from "node:assert/strict";
import test from "node:test";

import {
  buildActiveDailyLearningSessionWhere,
  buildDailyLearningSessionCreateData,
  buildEligibleDailyLearningVocabularyWhere,
  getCefrPriority,
  rankDailyLearningCandidates,
  resolveDailyLearningStartPlan,
  selectDailyLearningCandidates,
} from "../src/lib/daily-learning-session.ts";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const TECHNOLOGY_TOPIC_ID = "33333333-3333-4333-8333-333333333333";
const HEALTH_TOPIC_ID = "44444444-4444-4444-8444-444444444444";
const BASE_DATE = new Date("2026-08-01T00:00:00.000Z");

function vocabularyId(index) {
  return `55555555-5555-4555-8555-${String(index).padStart(12, "0")}`;
}

function candidate(overrides = {}) {
  const index = overrides.index ?? 1;
  const topicId = overrides.topicId ?? TECHNOLOGY_TOPIC_ID;

  return {
    userId: overrides.userId ?? USER_ID,
    vocabularyId: overrides.vocabularyId ?? vocabularyId(index),
    status: overrides.status ?? "NEW",
    createdAt:
      overrides.createdAt ??
      new Date(BASE_DATE.getTime() + index * 1_000),
    vocabulary: {
      id: overrides.vocabularyId ?? vocabularyId(index),
      word: overrides.word ?? `word-${index}`,
      ipa: overrides.ipa ?? null,
      audioUrl: overrides.audioUrl ?? null,
      partOfSpeech: overrides.partOfSpeech ?? "NOUN",
      cefrLevel:
        "cefrLevel" in overrides ? overrides.cefrLevel : "B1",
      isActive:
        "isActive" in overrides ? overrides.isActive : true,
      source: overrides.source ?? "SYSTEM",
      senses: [
        {
          id: `66666666-6666-4666-8666-${String(index).padStart(12, "0")}`,
          definitionEn: `Definition ${index}`,
          meaningVi: `Nghĩa ${index}`,
          senseOrder: 1,
          isPrimary: true,
        },
      ],
      examples: [],
      vocabularyTopics:
        "vocabularyTopics" in overrides
          ? overrides.vocabularyTopics
          : [
              {
                topic: {
                  id: topicId,
                  name: "Technology",
                  slug: "technology",
                  isActive:
                    "topicIsActive" in overrides
                      ? overrides.topicIsActive
                      : true,
                },
              },
            ],
    },
  };
}

test("only current user's NEW UserVocabulary is eligible", () => {
  const selected = selectDailyLearningCandidates({
    rows: [
      candidate({ index: 1 }),
      candidate({ index: 2, userId: OTHER_USER_ID }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.deepEqual(
    selected.map((row) => row.vocabularyId),
    [vocabularyId(1)],
  );
});

test("another user's records are excluded", () => {
  const selected = selectDailyLearningCandidates({
    rows: [candidate({ index: 1, userId: OTHER_USER_ID })],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.equal(selected.length, 0);
});

test("LEARNING, REVIEWING, and MASTERED are not selected as new", () => {
  const selected = selectDailyLearningCandidates({
    rows: [
      candidate({ index: 1, status: "LEARNING" }),
      candidate({ index: 2, status: "REVIEWING" }),
      candidate({ index: 3, status: "MASTERED" }),
      candidate({ index: 4, status: "NEW" }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.deepEqual(
    selected.map((row) => row.status),
    ["NEW"],
  );
});

test("inactive Vocabulary is excluded", () => {
  const selected = selectDailyLearningCandidates({
    rows: [candidate({ index: 1, isActive: false })],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.equal(selected.length, 0);
});

test("USER-source Vocabulary is excluded", () => {
  const selected = selectDailyLearningCandidates({
    rows: [candidate({ index: 1, source: "USER" })],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.equal(selected.length, 0);
});

test("dailyVocabGoal limits selected candidate count", () => {
  const selected = selectDailyLearningCandidates({
    rows: [candidate({ index: 1 }), candidate({ index: 2 }), candidate({ index: 3 })],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 2,
  });

  assert.equal(selected.length, 2);
});

test("fewer candidates than daily goal is valid", () => {
  const selected = selectDailyLearningCandidates({
    rows: [candidate({ index: 1 })],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.equal(selected.length, 1);
});

test("zero candidates creates no fake session plan", () => {
  const selected = selectDailyLearningCandidates({
    rows: [],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.deepEqual(
    resolveDailyLearningStartPlan({
      activeSessionId: null,
      selectedCandidateCount: selected.length,
    }),
    { type: "empty" },
  );
});

test("interested Topic match is prioritized", () => {
  const ranked = rankDailyLearningCandidates({
    rows: [
      candidate({ index: 1, topicId: HEALTH_TOPIC_ID, word: "alpha" }),
      candidate({ index: 2, topicId: TECHNOLOGY_TOPIC_ID, word: "beta" }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
  });

  assert.equal(ranked[0].vocabulary.word, "beta");
});

test("non-matching Topic remains fallback content", () => {
  const selected = selectDailyLearningCandidates({
    rows: [
      candidate({ index: 1, topicId: HEALTH_TOPIC_ID }),
      candidate({ index: 2, topicId: TECHNOLOGY_TOPIC_ID }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [TECHNOLOGY_TOPIC_ID],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.equal(selected.length, 2);
});

test("exact CEFR ranks first", () => {
  const ranked = rankDailyLearningCandidates({
    rows: [
      candidate({ index: 1, cefrLevel: "A2" }),
      candidate({ index: 2, cefrLevel: "B1" }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [],
    currentCefrLevel: "B1",
  });

  assert.equal(ranked[0].vocabulary.cefrLevel, "B1");
});

test("CEFR distance ordering works", () => {
  const ranked = rankDailyLearningCandidates({
    rows: [
      candidate({ index: 1, cefrLevel: "C2" }),
      candidate({ index: 2, cefrLevel: "B2" }),
      candidate({ index: 3, cefrLevel: "B1" }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [],
    currentCefrLevel: "B1",
  });

  assert.deepEqual(
    ranked.map((row) => row.vocabulary.cefrLevel),
    ["B1", "B2", "C2"],
  );
});

test("lower CEFR level wins equal-distance tie", () => {
  const ranked = rankDailyLearningCandidates({
    rows: [
      candidate({ index: 1, cefrLevel: "B2" }),
      candidate({ index: 2, cefrLevel: "A2" }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [],
    currentCefrLevel: "B1",
  });

  assert.deepEqual(
    ranked.map((row) => row.vocabulary.cefrLevel),
    ["A2", "B2"],
  );
});

test("null CEFR ranks last", () => {
  const ranked = rankDailyLearningCandidates({
    rows: [
      candidate({ index: 1, cefrLevel: null }),
      candidate({ index: 2, cefrLevel: "C2" }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [],
    currentCefrLevel: "B1",
  });

  assert.deepEqual(
    ranked.map((row) => row.vocabulary.cefrLevel),
    ["C2", null],
  );
  assert.equal(
    getCefrPriority({ candidateCefrLevel: null, currentCefrLevel: "B1" })
      .isKnown,
    false,
  );
});

test("deterministic tie-break uses UserVocabulary.createdAt, word, then id", () => {
  const sharedCreatedAt = new Date("2026-08-02T00:00:00.000Z");
  const ranked = rankDailyLearningCandidates({
    rows: [
      candidate({
        index: 3,
        word: "zebra",
        createdAt: sharedCreatedAt,
      }),
      candidate({
        index: 2,
        word: "alpha",
        createdAt: sharedCreatedAt,
      }),
      candidate({
        index: 1,
        word: "middle",
        createdAt: new Date("2026-08-01T00:00:00.000Z"),
      }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [],
    currentCefrLevel: "B1",
  });

  assert.deepEqual(
    ranked.map((row) => row.vocabulary.word),
    ["middle", "alpha", "zebra"],
  );
});

test("no duplicate Vocabulary can be selected within a session", () => {
  const duplicateId = vocabularyId(1);
  const selected = selectDailyLearningCandidates({
    rows: [
      candidate({ index: 1, vocabularyId: duplicateId }),
      candidate({ index: 2, vocabularyId: duplicateId }),
    ],
    authenticatedUserId: USER_ID,
    interestedTopicIds: [],
    currentCefrLevel: "B1",
    dailyVocabGoal: 10,
  });

  assert.equal(selected.length, 1);
});

test("repeated start resumes an active daily learning session", () => {
  assert.deepEqual(
    resolveDailyLearningStartPlan({
      activeSessionId: "77777777-7777-4777-8777-777777777777",
      selectedCandidateCount: 2,
    }),
    {
      type: "resume",
      sessionId: "77777777-7777-4777-8777-777777777777",
    },
  );
});

test("another learner's active session is ignored by the where clause", () => {
  assert.deepEqual(buildActiveDailyLearningSessionWhere(USER_ID), {
    userId: USER_ID,
    sessionType: "LEARN",
    source: "TODAY",
    status: "IN_PROGRESS",
  });
});

test("transaction create payload cannot leave session without expected items", () => {
  const selectedCandidates = [candidate({ index: 1 }), candidate({ index: 2 })];
  const data = buildDailyLearningSessionCreateData({
    authenticatedUserId: USER_ID,
    selectedCandidates,
  });

  assert.equal(data.sessionType, "LEARN");
  assert.equal(data.source, "TODAY");
  assert.equal(data.totalItems, 2);
  assert.equal(data.items.create.length, 2);
  assert.deepEqual(
    data.items.create.map((item) => item.itemOrder),
    [1, 2],
  );
});

test("session creation does not change UserVocabulary NEW status", () => {
  const data = buildDailyLearningSessionCreateData({
    authenticatedUserId: USER_ID,
    selectedCandidates: [candidate({ index: 1 })],
  });

  assert.equal("userVocabulary" in data, false);
  assert.equal("status" in data.items.create[0], false);
});

test("eligible query source is current learner's NEW SYSTEM active UserVocabulary", () => {
  assert.deepEqual(buildEligibleDailyLearningVocabularyWhere(USER_ID), {
    userId: USER_ID,
    status: "NEW",
    vocabulary: {
      isActive: true,
      source: "SYSTEM",
    },
  });
});
