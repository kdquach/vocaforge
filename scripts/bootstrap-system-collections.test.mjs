import assert from "node:assert/strict";
import test from "node:test";

import {
  OFFICIAL_COLLECTION_TEMPLATES,
  applyMembershipSyncOperations,
  applySystemCollectionPlan,
  assertNoLearnerSideEffectPlan,
  assertSystemCollectionApplyAllowed,
  buildCollectionMembershipPlan,
  buildMembershipSyncOperations,
  buildSystemCollectionBootstrapPlan,
  countPlannedMembershipDeletes,
  createDeterministicUuid,
  runSystemCollectionDryRun,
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

function managedCollection(overrides = {}) {
  return {
    id: overrides.id ?? createDeterministicUuid("vocaforge:system-collection:technology-essentials"),
    title: overrides.title ?? "Technology Essentials",
    slug: overrides.slug ?? "technology-essentials",
    description:
      overrides.description ??
      "Core technology vocabulary drawn from the active Technology topic in the VocaForge system catalog.",
    source: overrides.source ?? "SYSTEM",
    ownerUserId: overrides.ownerUserId ?? null,
    visibility: overrides.visibility ?? "PUBLIC",
    kind: overrides.kind ?? "TOPIC",
    targetCefrLevel: overrides.targetCefrLevel ?? null,
    isActive: overrides.isActive ?? true,
    publishedAt: overrides.publishedAt ?? PUBLISHED_AT,
  };
}

function operationSimulator(existingMemberships) {
  const positionsByVocabularyId = new Map(
    existingMemberships.map((membership) => [
      membership.vocabularyId,
      membership.position,
    ]),
  );

  return {
    apply(operation) {
      if (operation.type === "delete-membership") {
        positionsByVocabularyId.delete(operation.vocabularyId);
      } else {
        positionsByVocabularyId.set(operation.vocabularyId, operation.position);
      }

      const positions = [...positionsByVocabularyId.values()];
      assert.equal(
        positions.every((position) => Number.isInteger(position) && position > 0),
        true,
      );
      assert.equal(new Set(positions).size, positions.length);
    },
    finalPositions() {
      return new Map(positionsByVocabularyId);
    },
  };
}

function createFakeReadClient({
  collections = [],
  memberships = [],
  vocabularyRows = null,
} = {}) {
  const queries = [];
  const rows =
    vocabularyRows ??
    [...vocabularyMap()].flatMap(([topicSlug, vocabularies]) =>
      vocabularies.map((item) => ({
        id: item.id,
        word: item.word,
        topicSlug,
      })),
    );

  return {
    queries,
    async query(sql) {
      queries.push(sql);
      if (sql === "BEGIN READ ONLY" || sql === "ROLLBACK") {
        return { rows: [] };
      }
      if (sql.includes("FROM topics")) {
        return { rows: TOPICS };
      }
      if (sql.includes("FROM vocabulary_topics")) {
        return { rows };
      }
      if (sql.includes("FROM collections")) {
        return { rows: collections };
      }
      if (sql.includes("FROM collection_vocabularies")) {
        return { rows: memberships };
      }
      throw new Error(`Unexpected fake query: ${sql}`);
    },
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

test("membership sync moves swapped positions to temporary values before final assignment", async () => {
  const collectionId = createDeterministicUuid("vocaforge:system-collection:technology-essentials");
  const vocabularyA = "77777777-7777-4777-8777-777777777771";
  const vocabularyB = "77777777-7777-4777-8777-777777777772";
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      vocabularyByTopicSlug: new Map([
        ...vocabularyMap(),
        [
          "technology",
          [
            vocabulary(vocabularyA, "beta"),
            vocabulary(vocabularyB, "alpha"),
          ],
        ],
      ]),
      existingCollections: [managedCollection({ id: collectionId })],
      existingMembershipsByCollectionId: new Map([
        [
          collectionId,
          [
            { vocabularyId: vocabularyA, position: 1 },
            { vocabularyId: vocabularyB, position: 2 },
          ],
        ],
      ]),
    }),
  );
  const item = plan.find((entry) => entry.expected.slug === "technology-essentials");
  const operations = buildMembershipSyncOperations(item);

  assert.deepEqual(
    operations.slice(0, 2).map((operation) => operation.type),
    ["move-existing-to-temp", "move-existing-to-temp"],
  );
  const temporaryMoveByVocabularyId = new Map(
    operations
      .filter((operation) => operation.type === "move-existing-to-temp")
      .map((operation) => [operation.vocabularyId, operation]),
  );
  assert.equal(temporaryMoveByVocabularyId.get(vocabularyA).fromPosition, 1);
  assert.notEqual(temporaryMoveByVocabularyId.get(vocabularyA).position, 2);
  assert.equal(temporaryMoveByVocabularyId.get(vocabularyB).fromPosition, 2);
  assert.notEqual(temporaryMoveByVocabularyId.get(vocabularyB).position, 1);
  assert.deepEqual(
    operations.slice(2).map((operation) => operation.type),
    ["assign-final-position", "assign-final-position"],
  );

  const client = {
    queries: [],
    async query(sql, params) {
      this.queries.push({ sql, params });
      return { rows: [] };
    },
  };
  await applyMembershipSyncOperations(client, collectionId, operations);

  assert.equal(client.queries.slice(0, 2).every((query) => query.params[2] > 2), true);
  assert.deepEqual(
    client.queries.slice(2).map((query) => query.params.slice(1, 3)),
    [
      [vocabularyB, 1],
      [vocabularyA, 2],
    ],
  );
});

test("membership sync handles mixed reorder insert and final unique positive positions", () => {
  const collectionId = createDeterministicUuid("vocaforge:system-collection:technology-essentials");
  const vocabularyA = "77777777-7777-4777-8777-777777777771";
  const vocabularyB = "77777777-7777-4777-8777-777777777772";
  const vocabularyC = "77777777-7777-4777-8777-777777777773";
  const existingMemberships = [
    { vocabularyId: vocabularyA, position: 1 },
    { vocabularyId: vocabularyB, position: 2 },
  ];
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      vocabularyByTopicSlug: new Map([
        ...vocabularyMap(),
        [
          "technology",
          [
            vocabulary(vocabularyA, "gamma"),
            vocabulary(vocabularyB, "alpha"),
            vocabulary(vocabularyC, "beta"),
          ],
        ],
      ]),
      existingCollections: [managedCollection({ id: collectionId })],
      existingMembershipsByCollectionId: new Map([[collectionId, existingMemberships]]),
    }),
  );
  const item = plan.find((entry) => entry.expected.slug === "technology-essentials");
  const operations = buildMembershipSyncOperations(item);
  const simulator = operationSimulator(existingMemberships);

  for (const operation of operations) {
    simulator.apply(operation);
  }

  assert.deepEqual(
    [...simulator.finalPositions()].sort(([left], [right]) => left.localeCompare(right)),
    [
      [vocabularyA, 3],
      [vocabularyB, 1],
      [vocabularyC, 2],
    ],
  );
  assert.deepEqual(
    item.expected.membership.map((membership) => membership.position),
    [1, 2, 3],
  );
});

test("dry-run with planned membership deletes remains read-only", async () => {
  const collectionId = createDeterministicUuid("vocaforge:system-collection:technology-essentials");
  const extraVocabularyId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  const client = createFakeReadClient({
    collections: [managedCollection({ id: collectionId })],
    memberships: [
      {
        collectionId,
        vocabularyId: "77777777-7777-4777-8777-777777777771",
        position: 1,
      },
      {
        collectionId,
        vocabularyId: extraVocabularyId,
        position: 99,
      },
    ],
  });

  const plan = await runSystemCollectionDryRun(client);

  assert.equal(countPlannedMembershipDeletes(plan), 1);
  assert.deepEqual(client.queries, [
    "BEGIN READ ONLY",
    client.queries[1],
    client.queries[2],
    client.queries[3],
    client.queries[4],
    "ROLLBACK",
  ]);
  assert.equal(
    client.queries.some((sql) => /^(INSERT|UPDATE|DELETE|ALTER|DROP|TRUNCATE|CREATE)\b/i.test(sql.trim())),
    false,
  );
});

test("apply is permitted without destructive flag when no membership deletes are planned", () => {
  const plan = buildSystemCollectionBootstrapPlan(emptyState());

  assert.equal(countPlannedMembershipDeletes(plan), 0);
  assert.doesNotThrow(() => assertSystemCollectionApplyAllowed(plan));
});

test("apply blocks planned membership deletes without destructive flag before writes", () => {
  const collectionId = createDeterministicUuid("vocaforge:system-collection:technology-essentials");
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      existingCollections: [managedCollection({ id: collectionId })],
      existingMembershipsByCollectionId: new Map([
        [
          collectionId,
          [
            {
              vocabularyId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
              position: 1,
            },
          ],
        ],
      ]),
    }),
  );

  assert.equal(countPlannedMembershipDeletes(plan), 1);
  assert.throws(
    () => assertSystemCollectionApplyAllowed(plan),
    /membership deletion\(s\) planned/,
  );
});

test("applySystemCollectionPlan blocks membership deletes before opening write transaction", async () => {
  const collectionId = createDeterministicUuid("vocaforge:system-collection:technology-essentials");
  const client = createFakeReadClient({
    collections: [managedCollection({ id: collectionId })],
    memberships: [
      {
        collectionId,
        vocabularyId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        position: 1,
      },
    ],
  });

  await assert.rejects(
    () => applySystemCollectionPlan(client),
    /membership deletion\(s\) planned/,
  );
  assert.equal(client.queries.includes("BEGIN"), false);
  assert.equal(
    client.queries.some((sql) => /^(INSERT|UPDATE|DELETE)\b/i.test(sql.trim())),
    false,
  );
});

test("apply allows explicit membership deletes for predefined managed SYSTEM slugs", () => {
  const collectionId = createDeterministicUuid("vocaforge:system-collection:technology-essentials");
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      existingCollections: [managedCollection({ id: collectionId })],
      existingMembershipsByCollectionId: new Map([
        [
          collectionId,
          [
            {
              vocabularyId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
              position: 1,
            },
          ],
        ],
      ]),
    }),
  );

  assert.equal(countPlannedMembershipDeletes(plan), 1);
  assert.doesNotThrow(() =>
    assertSystemCollectionApplyAllowed(plan, { allowMembershipDeletes: true }),
  );
});

test("unrelated Collections are outside bootstrap synchronization", () => {
  const randomCollectionId = createDeterministicUuid("vocaforge:system-collection:random");
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      existingCollections: [
        managedCollection({
          id: randomCollectionId,
          title: "Random Official",
          slug: "random-official",
        }),
      ],
      existingMembershipsByCollectionId: new Map([
        [
          randomCollectionId,
          [
            {
              vocabularyId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
              position: 1,
            },
          ],
        ],
      ]),
    }),
  );

  assert.equal(plan.some((item) => item.expected.slug === "random-official"), false);
  assert.equal(countPlannedMembershipDeletes(plan), 0);
});

test("USER Collection using a managed slug is a conflict and not synchronized", () => {
  const collectionId = createDeterministicUuid("vocaforge:system-collection:technology-essentials");
  const plan = buildSystemCollectionBootstrapPlan(
    emptyState({
      existingCollections: [
        managedCollection({
          id: collectionId,
          source: "USER",
          ownerUserId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
          kind: "CUSTOM",
        }),
      ],
      existingMembershipsByCollectionId: new Map([
        [
          collectionId,
          [
            {
              vocabularyId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
              position: 1,
            },
          ],
        ],
      ]),
    }),
  );
  const item = plan.find((entry) => entry.expected.slug === "technology-essentials");

  assert.equal(item.action, "conflict");
  assert.equal(item.reason, "slug-owned-by-non-system-collection");
  assert.equal(countPlannedMembershipDeletes(plan), 0);
});
