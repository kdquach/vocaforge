import assert from "node:assert/strict";
import test from "node:test";

import { getProtectedLearnerRedirect } from "../src/lib/learner-access.ts";
import {
  buildCollectionHref,
  buildPublicOfficialCollectionDetailWhere,
  buildPublicOfficialCollectionsWhere,
  buildUserCollectionMutationPlan,
  deriveCollectionProgress,
  isCollectionJoinable,
  mapCollectionDetailItem,
  mapPublicCollectionCards,
  validateCollectionMembershipInput,
} from "../src/lib/collections.ts";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const COLLECTION_ID = "33333333-3333-4333-8333-333333333333";
const VOCABULARY_ID_A = "44444444-4444-4444-8444-444444444441";
const VOCABULARY_ID_B = "44444444-4444-4444-8444-444444444442";
const NOW = new Date("2026-08-30T12:00:00.000Z");
const PUBLISHED_AT = new Date("2026-08-30T00:00:00.000Z");

function collectionRow(overrides = {}) {
  return {
    id: overrides.id ?? COLLECTION_ID,
    title: overrides.title ?? "Technology Essentials",
    slug: overrides.slug ?? "technology-essentials",
    description: overrides.description ?? "Core technology vocabulary.",
    source: overrides.source ?? "SYSTEM",
    visibility: overrides.visibility ?? "PUBLIC",
    kind: overrides.kind ?? "TOPIC",
    targetCefrLevel:
      "targetCefrLevel" in overrides ? overrides.targetCefrLevel : null,
    isActive: "isActive" in overrides ? overrides.isActive : true,
    publishedAt:
      "publishedAt" in overrides ? overrides.publishedAt : PUBLISHED_AT,
    _count: {
      collectionVocabularies:
        overrides.vocabularyCount ??
        overrides.collectionVocabularies?.length ??
        2,
    },
    collectionVocabularies:
      overrides.collectionVocabularies ??
      [
        collectionVocabulary({ position: 1, vocabularyId: VOCABULARY_ID_A, word: "algorithm" }),
        collectionVocabulary({ position: 2, vocabularyId: VOCABULARY_ID_B, word: "database" }),
      ],
    userCollections: overrides.userCollections ?? [],
  };
}

function collectionVocabulary(overrides = {}) {
  const index = overrides.position ?? 1;

  return {
    position: index,
    vocabulary: {
      id: overrides.vocabularyId ?? VOCABULARY_ID_A,
      word: overrides.word ?? `word-${index}`,
      ipa: overrides.ipa ?? null,
      audioUrl: overrides.audioUrl ?? null,
      partOfSpeech: overrides.partOfSpeech ?? "NOUN",
      cefrLevel: "cefrLevel" in overrides ? overrides.cefrLevel : "B1",
      senses: [
        {
          id: `55555555-5555-4555-8555-${String(index).padStart(12, "0")}`,
          definitionEn: overrides.definitionEn ?? `Definition ${index}`,
          meaningVi: overrides.meaningVi ?? `Nghĩa ${index}`,
          senseOrder: 1,
          isPrimary: true,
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
    },
  };
}

test("L-35 explore returns only active SYSTEM PUBLIC Collections", () => {
  const where = buildPublicOfficialCollectionsWhere(NOW);

  assert.equal(where.source, "SYSTEM");
  assert.equal(where.visibility, "PUBLIC");
  assert.equal(where.isActive, true);
  assert.equal(where.ownerUserId, null);
  assert.deepEqual(where.publishedAt, { lte: NOW });
});

test("L-35 inactive SYSTEM Collection is hidden", () => {
  const where = buildPublicOfficialCollectionsWhere(NOW);

  assert.equal(where.isActive, true);
});

test("L-35 SYSTEM PRIVATE Collection is hidden", () => {
  const where = buildPublicOfficialCollectionsWhere(NOW);

  assert.notEqual(where.visibility, "PRIVATE");
});

test("L-35 USER PRIVATE Collection is hidden", () => {
  const where = buildPublicOfficialCollectionsWhere(NOW);

  assert.notEqual(where.source, "USER");
  assert.equal(where.ownerUserId, null);
});

test("L-35 USER PUBLIC community Collection is hidden in current MVP", () => {
  const where = buildPublicOfficialCollectionsWhere(NOW);

  assert.equal(where.source, "SYSTEM");
});

test("L-35 vocabulary counts are mapped from CollectionVocabulary count", () => {
  const cards = mapPublicCollectionCards([
    collectionRow({ vocabularyCount: 20 }),
  ]);

  assert.equal(cards.length, 1);
  assert.equal(cards[0].vocabularyCount, 20);
  assert.equal(cards[0].href, "/collections/technology-essentials");
});

test("L-36 public SYSTEM detail is readable by slug", () => {
  assert.deepEqual(
    buildPublicOfficialCollectionDetailWhere({
      slug: "technology-essentials",
      now: NOW,
    }),
    {
      source: "SYSTEM",
      visibility: "PUBLIC",
      isActive: true,
      ownerUserId: null,
      slug: "technology-essentials",
      publishedAt: { lte: NOW },
    },
  );
});

test("L-36 ordered CollectionVocabulary is returned correctly", () => {
  const detail = mapCollectionDetailItem({
    row: collectionRow({
      collectionVocabularies: [
        collectionVocabulary({ position: 1, vocabularyId: VOCABULARY_ID_B, word: "analysis" }),
        collectionVocabulary({ position: 2, vocabularyId: VOCABULARY_ID_A, word: "algorithm" }),
      ],
    }),
    authenticatedUserId: null,
  });

  assert.deepEqual(
    detail?.vocabulary.map((item) => [item.position, item.word]),
    [
      [1, "analysis"],
      [2, "algorithm"],
    ],
  );
});

test("L-36 missing or inaccessible Collection is handled safely", () => {
  assert.equal(buildCollectionHref("technology-essentials"), "/collections/technology-essentials");
  assert.equal(
    isCollectionJoinable(
      {
        id: COLLECTION_ID,
        source: "SYSTEM",
        visibility: "PUBLIC",
        isActive: false,
        ownerUserId: null,
        publishedAt: PUBLISHED_AT,
      },
      NOW,
    ),
    false,
  );
});

test("L-36 authenticated progress uses global UserVocabulary", () => {
  const progress = deriveCollectionProgress({
    vocabularyIds: [VOCABULARY_ID_A, VOCABULARY_ID_B],
    userVocabularies: [
      { vocabularyId: VOCABULARY_ID_A, status: "LEARNING" },
      { vocabularyId: VOCABULARY_ID_B, status: "MASTERED" },
    ],
  });

  assert.equal(progress.totalWords, 2);
  assert.equal(progress.wordsWithState, 2);
  assert.equal(progress.learning, 1);
  assert.equal(progress.mastered, 1);
  assert.equal(progress.learned, 2);
  assert.equal(progress.learnedPercent, 100);
});

test("L-36 same Vocabulary in multiple Collections still maps to one UserVocabulary", () => {
  const progress = deriveCollectionProgress({
    vocabularyIds: [VOCABULARY_ID_A, VOCABULARY_ID_A],
    userVocabularies: [
      { vocabularyId: VOCABULARY_ID_A, status: "REVIEWING" },
      { vocabularyId: "99999999-9999-4999-8999-999999999999", status: "MASTERED" },
    ],
  });

  assert.equal(progress.totalWords, 1);
  assert.equal(progress.wordsWithState, 1);
  assert.equal(progress.reviewing, 1);
});

test("L-37 unauthenticated save/join is rejected by protected learner guard", () => {
  assert.equal(
    getProtectedLearnerRedirect({
      hasSession: false,
      user: null,
      nextPath: "/collections/technology-essentials",
    }),
    "/login?next=/collections/technology-essentials",
  );
});

test("L-37 save creates SAVED membership", () => {
  const plan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "SAVED",
    existing: null,
    now: NOW,
  });

  assert.deepEqual(plan, {
    action: "create",
    data: {
      userId: USER_ID,
      collectionId: COLLECTION_ID,
      status: "SAVED",
    },
  });
});

test("L-37 repeated save is idempotent", () => {
  const plan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "SAVED",
    existing: { status: "SAVED", joinedAt: null, completedAt: null },
    now: NOW,
  });

  assert.deepEqual(plan, { action: "unchanged", reason: "already-desired" });
});

test("L-37 join creates or updates ACTIVE membership", () => {
  const createPlan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "ACTIVE",
    existing: null,
    now: NOW,
  });
  const updatePlan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "ACTIVE",
    existing: { status: "SAVED", joinedAt: null, completedAt: null },
    now: NOW,
  });

  assert.equal(createPlan.action, "create");
  assert.deepEqual(createPlan.data, {
    userId: USER_ID,
    collectionId: COLLECTION_ID,
    status: "ACTIVE",
    joinedAt: NOW,
  });
  assert.equal(updatePlan.action, "update");
  assert.deepEqual(updatePlan.data, {
    status: "ACTIVE",
    joinedAt: NOW,
  });
});

test("L-37 repeated join is idempotent", () => {
  const plan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "ACTIVE",
    existing: { status: "ACTIVE", joinedAt: PUBLISHED_AT, completedAt: null },
    now: NOW,
  });

  assert.deepEqual(plan, { action: "unchanged", reason: "already-desired" });
});

test("L-37 another user's identity cannot be supplied by client", () => {
  const validation = validateCollectionMembershipInput({
    collectionId: COLLECTION_ID,
    slug: "technology-essentials",
    userId: OTHER_USER_ID,
  });
  const plan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "SAVED",
    existing: null,
    now: NOW,
  });

  assert.equal(validation.success, true);
  assert.equal(plan.action, "create");
  assert.equal(plan.data.userId, USER_ID);
  assert.notEqual(plan.data.userId, OTHER_USER_ID);
});

test("L-37 join does not create UserVocabulary rows", () => {
  const plan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "ACTIVE",
    existing: null,
    now: NOW,
  });

  assert.equal("userVocabulary" in plan.data, false);
  assert.equal("vocabulary" in plan.data, false);
});

test("L-37 join does not award XP", () => {
  const plan = buildUserCollectionMutationPlan({
    authenticatedUserId: USER_ID,
    collectionId: COLLECTION_ID,
    desiredStatus: "ACTIVE",
    existing: null,
    now: NOW,
  });

  assert.equal("xpTransaction" in plan.data, false);
  assert.equal("userDailyStat" in plan.data, false);
  assert.equal("reviewLog" in plan.data, false);
});

test("L-37 private or inactive Collection cannot be joined improperly", () => {
  assert.equal(
    isCollectionJoinable(
      {
        id: COLLECTION_ID,
        source: "SYSTEM",
        visibility: "PRIVATE",
        isActive: true,
        ownerUserId: null,
        publishedAt: PUBLISHED_AT,
      },
      NOW,
    ),
    false,
  );
  assert.equal(
    isCollectionJoinable(
      {
        id: COLLECTION_ID,
        source: "USER",
        visibility: "PUBLIC",
        isActive: true,
        ownerUserId: USER_ID,
        publishedAt: PUBLISHED_AT,
      },
      NOW,
    ),
    false,
  );
});

test("L-37 completed membership is not downgraded to SAVED or ACTIVE", () => {
  for (const desiredStatus of ["SAVED", "ACTIVE"]) {
    assert.deepEqual(
      buildUserCollectionMutationPlan({
        authenticatedUserId: USER_ID,
        collectionId: COLLECTION_ID,
        desiredStatus,
        existing: {
          status: "COMPLETED",
          joinedAt: PUBLISHED_AT,
          completedAt: NOW,
        },
        now: NOW,
      }),
      { action: "unchanged", reason: "preserve-completed" },
    );
  }
});
