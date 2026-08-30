import assert from "node:assert/strict";
import test from "node:test";

import {
  OFFICIAL_COLLECTION_TEMPLATES,
  assertNoLearnerSideEffectPlan,
  buildCollectionMembershipPlan,
  buildSystemCollectionBootstrapPlan,
  createDeterministicUuid,
  summarizeSystemCollectionPlan,
} from "./bootstrap-system-collections.mjs";

const TOPICS = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Technology", slug: "technology", isActive: true },
  { id: "22222222-2222-4222-8222-222222222222", name: "Education", slug: "education", isActive: true },
  { id: "33333333-3333-4333-8333-333333333333", name: "Health", slug: "health", isActive: true },
  { id: "44444444-4444-4444-8444-444444444444", name: "Work", slug: "work", isActive: true },
  { id: "55555555-5555-4555-8555-555555555555", name: "Environment", slug: "environment", isActive: true },
  { id: "66666666-6666-4666-8666-666666666666", name: "Society", slug: "society", isActive: true },
];
const PUBLISHED_AT = new Date("2026-08-30T00:00:00.000Z");

function vocabulary(id, word) {
  return { id, word };
}

function vocabularyMap() {
  return new Map([
    [
      "technology",
      [
        vocabulary("77777777-7777-4777-8777-777777777772", "cloud"),
        vocabulary("77777777-7777-4777-8777-777777777771", "algorithm"),
      ],
    ],
    ["education", [vocabulary("88888888-8888-4888-8888-888888888881", "academic")]],
    ["health", [vocabulary("99999999-9999-4999-8999-999999999991", "clinic")]],
    ["work", [vocabulary("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1", "deadline")]],
    ["environment", [vocabulary("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1", "climate")]],
    ["society", [vocabulary("cccccccc-cccc-4ccc-8ccc-ccccccccccc1", "community")]],
  ]);
}

function emptyState(overrides = {}) {
  return {
    topics: overrides.topics ?? TOPICS,
    vocabularyByTopicSlug: overrides.vocabularyByTopicSlug ?? vocabularyMap(),
    existingCollections: overrides.existingCollections ?? [],
    existingMembershipsByCollectionId:
      overrides.existingMembershipsByCollectionId ?? new Map(),
    publishedAt: PUBLISHED_AT,
  };
}

test("bootstrap dry-run planning performs no writes by construction", () => {
  const plan = buildSystemCollectionBootstrapPlan(emptyState());
  const summary = summarizeSystemCollectionPlan(plan);

  assert.equal(summary.create, OFFICIAL_COLLECTION_TEMPLATES.length);
  assert.equal(summary.update, 0);
  assert.equal(summary.conflict, 0);
  assert.equal(summary.membershipDeletes, 0);
});

test("bootstrap deterministic membership order uses normalized word then id", () => {
  const membership = buildCollectionMembershipPlan([
    vocabulary("77777777-7777-4777-8777-777777777773", "beta"),
    vocabulary("77777777-7777-4777-8777-777777777772", "alpha"),
    vocabulary("77777777-7777-4777-8777-777777777771", "Alpha"),
  ]);

  assert.deepEqual(
    membership.map((item) => [item.word, item.position]),
    [
      ["Alpha", 1],
      ["alpha", 2],
      ["beta", 3],
    ],
  );
});

test("predefined SYSTEM Collections have null owner", () => {
  const plan = buildSystemCollectionBootstrapPlan(emptyState());

  for (const item of plan) {
    assert.equal(item.expected.source, "SYSTEM");
    assert.equal(item.expected.ownerUserId, null);
    assert.equal(item.expected.visibility, "PUBLIC");
    assert.equal(item.expected.kind, "TOPIC");
    assert.equal(item.expected.targetCefrLevel, null);
    assert.equal(item.expected.isActive, true);
  }

  assert.doesNotThrow(() => assertNoLearnerSideEffectPlan(plan));
});

test("script plan never creates UserCollection or UserVocabulary", () => {
  const plan = buildSystemCollectionBootstrapPlan(emptyState());

  for (const item of plan) {
    assert.equal("userCollection" in item.expected, false);
    assert.equal("userVocabulary" in item.expected, false);
    assert.equal("learningSession" in item.expected, false);
    assert.equal("xpTransaction" in item.expected, false);
  }
});

test("rerun plan is idempotent after expected Collections and memberships exist", () => {
  const initialPlan = buildSystemCollectionBootstrapPlan(emptyState());
  const existingCollections = initialPlan.map((item) => ({
    id: item.expected.id,
    title: item.expected.title,
    slug: item.expected.slug,
    description: item.expected.description,
    source: "SYSTEM",
    ownerUserId: null,
    visibility: "PUBLIC",
    kind: "TOPIC",
    targetCefrLevel: null,
    isActive: true,
    publishedAt: PUBLISHED_AT,
  }));
  const existingMembershipsByCollectionId = new Map(
    initialPlan.map((item) => [
      item.expected.id,
      item.expected.membership.map(({ vocabularyId, position }) => ({
        vocabularyId,
        position,
      })),
    ]),
  );
  const rerunPlan = buildSystemCollectionBootstrapPlan(
    emptyState({ existingCollections, existingMembershipsByCollectionId }),
  );
  const summary = summarizeSystemCollectionPlan(rerunPlan);

  assert.equal(summary.create, 0);
  assert.equal(summary.update, 0);
  assert.equal(summary.unchanged, OFFICIAL_COLLECTION_TEMPLATES.length);
  assert.equal(summary.membershipInserts, 0);
  assert.equal(summary.membershipUpdates, 0);
  assert.equal(summary.membershipDeletes, 0);
});

test("bootstrap skips missing active Topic instead of inventing one", () => {
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      topics: TOPICS.filter((topic) => topic.slug !== "technology"),
    }),
  );
  const technologyPlan = plan.find(
    (item) => item.expected.slug === "technology-essentials",
  );

  assert.equal(technologyPlan?.action, "skip");
  assert.equal(technologyPlan?.reason, "active-topic-missing");
});

test("bootstrap refuses a predefined slug owned by USER Collection", () => {
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      existingCollections: [
        {
          id: createDeterministicUuid("bad-owner"),
          title: "Technology Essentials",
          slug: "technology-essentials",
          description: "User-owned collision",
          source: "USER",
          ownerUserId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
          visibility: "PUBLIC",
          kind: "CUSTOM",
          targetCefrLevel: null,
          isActive: true,
          publishedAt: PUBLISHED_AT,
        },
      ],
    }),
  );

  assert.equal(plan[0].action, "conflict");
  assert.equal(plan[0].reason, "slug-owned-by-non-system-collection");
});
