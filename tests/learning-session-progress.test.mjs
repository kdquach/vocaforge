import assert from "node:assert/strict";
import test from "node:test";

import {
  buildLearningItemCompletionPlan,
  buildLearningSessionProgressUpdateData,
  buildLearningSessionViewWhere,
  buildUserVocabularyLearningTransitionData,
  getCurrentLearningSessionItem,
  mapLearningSessionView,
  validateLearningItemCompletionInput,
} from "../src/lib/daily-learning-session.ts";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";
const ITEM_ONE_ID = "44444444-4444-4444-8444-444444444444";
const ITEM_TWO_ID = "55555555-5555-4555-8555-555555555555";
const VOCABULARY_ONE_ID = "66666666-6666-4666-8666-666666666666";
const VOCABULARY_TWO_ID = "77777777-7777-4777-8777-777777777777";
const NOW = new Date("2026-08-23T00:00:00.000Z");

function vocabulary(overrides = {}) {
  return {
    id: overrides.id ?? VOCABULARY_ONE_ID,
    word: overrides.word ?? "algorithm",
    ipa: "ipa" in overrides ? overrides.ipa : "/ˈælɡərɪðəm/",
    audioUrl:
      "audioUrl" in overrides
        ? overrides.audioUrl
        : "https://example.test/audio.mp3",
    partOfSpeech: overrides.partOfSpeech ?? "NOUN",
    cefrLevel: "cefrLevel" in overrides ? overrides.cefrLevel : "B2",
    isActive: true,
    source: "SYSTEM",
    senses:
      "senses" in overrides
        ? overrides.senses
        : [
            {
              id: "88888888-8888-4888-8888-888888888888",
              definitionEn: "A set of steps for solving a problem.",
              meaningVi: "thuật toán",
              senseOrder: 1,
              isPrimary: true,
            },
          ],
    examples:
      "examples" in overrides
        ? overrides.examples
        : [
            {
              id: "99999999-9999-4999-8999-999999999999",
              sentenceEn: "The algorithm sorts the data.",
              translationVi: "Thuật toán sắp xếp dữ liệu.",
              displayOrder: 1,
            },
          ],
    vocabularyTopics: [
      {
        topic: {
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          name: "Technology",
          slug: "technology",
          isActive: true,
        },
      },
    ],
  };
}

function item(overrides = {}) {
  const itemOrder = overrides.itemOrder ?? 1;

  return {
    id: overrides.id ?? ITEM_ONE_ID,
    vocabularyId: overrides.vocabularyId ?? VOCABULARY_ONE_ID,
    itemOrder,
    completedAt: "completedAt" in overrides ? overrides.completedAt : null,
    vocabulary: overrides.vocabulary ?? vocabulary(),
  };
}

function sessionRow(overrides = {}) {
  return {
    id: SESSION_ID,
    userId: overrides.userId ?? USER_ID,
    sessionType: "LEARN",
    status: overrides.status ?? "IN_PROGRESS",
    source: "TODAY",
    startedAt: new Date("2026-08-22T00:00:00.000Z"),
    completedAt: overrides.completedAt ?? null,
    totalItems: overrides.items?.length ?? 2,
    completedItems: 0,
    items:
      overrides.items ??
      [
        item({ id: ITEM_ONE_ID, itemOrder: 1 }),
        item({
          id: ITEM_TWO_ID,
          vocabularyId: VOCABULARY_TWO_ID,
          itemOrder: 2,
          vocabulary: vocabulary({ id: VOCABULARY_TWO_ID, word: "academic" }),
        }),
      ],
  };
}

test("current learner can view own session through scoped where clause", () => {
  assert.deepEqual(
    buildLearningSessionViewWhere({
      authenticatedUserId: USER_ID,
      sessionId: SESSION_ID,
    }),
    {
      id: SESSION_ID,
      userId: USER_ID,
      sessionType: "LEARN",
      source: "TODAY",
    },
  );
});

test("another learner cannot view a session when userId differs", () => {
  const where = buildLearningSessionViewWhere({
    authenticatedUserId: USER_ID,
    sessionId: SESSION_ID,
  });

  assert.notEqual(where.userId, OTHER_USER_ID);
});

test("first incomplete item is selected by itemOrder", () => {
  const current = getCurrentLearningSessionItem([
    item({ id: ITEM_TWO_ID, itemOrder: 2 }),
    item({ id: ITEM_ONE_ID, itemOrder: 1 }),
  ]);

  assert.equal(current.id, ITEM_ONE_ID);
});

test("real meaningVi is mapped from the vocabulary sense", () => {
  const view = mapLearningSessionView(sessionRow());

  assert.equal(view.currentItem.primaryMeaningVi, "thuật toán");
});

test("definition and example mapping uses real stored content", () => {
  const view = mapLearningSessionView(sessionRow());

  assert.equal(
    view.currentItem.primaryDefinitionEn,
    "A set of steps for solving a problem.",
  );
  assert.equal(view.currentItem.examples[0].sentenceEn, "The algorithm sorts the data.");
  assert.equal(view.currentItem.examples[0].translationVi, "Thuật toán sắp xếp dữ liệu.");
});

test("missing IPA is represented as null without fake value", () => {
  const view = mapLearningSessionView(
    sessionRow({
      items: [
        item({
          vocabulary: vocabulary({ ipa: null }),
        }),
      ],
    }),
  );

  assert.equal(view.currentItem.ipa, null);
});

test("missing audio is represented as null without fake value", () => {
  const view = mapLearningSessionView(
    sessionRow({
      items: [
        item({
          vocabulary: vocabulary({ audioUrl: null }),
        }),
      ],
    }),
  );

  assert.equal(view.currentItem.audioUrl, null);
});

test("pressing Next marks item completed in the completion plan", () => {
  const plan = buildLearningItemCompletionPlan({
    items: [item({ id: ITEM_ONE_ID }), item({ id: ITEM_TWO_ID })],
    itemId: ITEM_ONE_ID,
    now: NOW,
  });

  assert.equal(plan.status, "completed");
  assert.equal(plan.itemCompletedAt, NOW);
});

test("Next changes UserVocabulary NEW to LEARNING", () => {
  const transition = buildUserVocabularyLearningTransitionData({
    userVocabulary: { status: "NEW", introducedAt: null },
    now: NOW,
  });

  assert.equal(transition.status, "LEARNING");
});

test("introducedAt is set if currently null", () => {
  const transition = buildUserVocabularyLearningTransitionData({
    userVocabulary: { status: "NEW", introducedAt: null },
    now: NOW,
  });

  assert.equal(transition.introducedAt, NOW);
});

test("existing introducedAt is preserved", () => {
  const introducedAt = new Date("2026-08-01T00:00:00.000Z");
  const transition = buildUserVocabularyLearningTransitionData({
    userVocabulary: { status: "NEW", introducedAt },
    now: NOW,
  });

  assert.equal("introducedAt" in transition, false);
});

test("opening or viewing alone does not change status", () => {
  const view = mapLearningSessionView(sessionRow());

  assert.equal(view.currentItem.word, "algorithm");
  assert.equal("status" in view.currentItem, false);
});

test("repeated completion is idempotent", () => {
  const completedAt = new Date("2026-08-22T00:00:00.000Z");
  const plan = buildLearningItemCompletionPlan({
    items: [item({ id: ITEM_ONE_ID, completedAt })],
    itemId: ITEM_ONE_ID,
    now: NOW,
  });

  assert.equal(plan.status, "already-completed");
  assert.equal(plan.itemCompletedAt, completedAt);
});

test("next incomplete item becomes current after previous completion", () => {
  const view = mapLearningSessionView(
    sessionRow({
      items: [
        item({ id: ITEM_ONE_ID, itemOrder: 1, completedAt: NOW }),
        item({
          id: ITEM_TWO_ID,
          vocabularyId: VOCABULARY_TWO_ID,
          itemOrder: 2,
          vocabulary: vocabulary({ id: VOCABULARY_TWO_ID, word: "academic" }),
        }),
      ],
    }),
  );

  assert.equal(view.currentItem.word, "academic");
});

test("final item completion completes the session", () => {
  const plan = buildLearningItemCompletionPlan({
    items: [
      item({ id: ITEM_ONE_ID, completedAt: new Date("2026-08-22T00:00:00.000Z") }),
      item({ id: ITEM_TWO_ID }),
    ],
    itemId: ITEM_TWO_ID,
    now: NOW,
  });
  const updateData = buildLearningSessionProgressUpdateData({
    completedItemCount: plan.completedItemCount,
    isSessionComplete: plan.isSessionComplete,
    now: NOW,
  });

  assert.equal(plan.isSessionComplete, true);
  assert.equal(updateData.status, "COMPLETED");
  assert.equal(updateData.completedAt, NOW);
});

test("completion helpers do not create XP", () => {
  const updateData = buildLearningSessionProgressUpdateData({
    completedItemCount: 1,
    isSessionComplete: false,
    now: NOW,
  });

  assert.equal("xpTransaction" in updateData, false);
  assert.equal("userDailyStat" in updateData, false);
});

test("completion helpers do not create ReviewLog", () => {
  const updateData = buildLearningSessionProgressUpdateData({
    completedItemCount: 1,
    isSessionComplete: false,
    now: NOW,
  });

  assert.equal("reviewLog" in updateData, false);
});

test("completion helpers do not mutate SRS review counters", () => {
  const transition = buildUserVocabularyLearningTransitionData({
    userVocabulary: { status: "NEW", introducedAt: null },
    now: NOW,
  });

  assert.equal("reviewCount" in transition, false);
  assert.equal("correctCount" in transition, false);
  assert.equal("incorrectCount" in transition, false);
  assert.equal("nextReviewAt" in transition, false);
});

test("completion form rejects invalid session or item IDs", () => {
  assert.equal(
    validateLearningItemCompletionInput({
      sessionId: "not-a-session",
      itemId: ITEM_ONE_ID,
    }).success,
    false,
  );
  assert.equal(
    validateLearningItemCompletionInput({
      sessionId: SESSION_ID,
      itemId: ITEM_ONE_ID,
    }).success,
    true,
  );
});
