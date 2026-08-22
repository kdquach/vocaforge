import assert from "node:assert/strict";
import test from "node:test";

import {
  APPROVED_TOPICS,
  CatalogValidationError,
  buildVocabularyBootstrapPlan,
  createDeterministicUuid,
  executeVocabularyPlan,
  getCatalogDistribution,
  getCatalogEntryIds,
  loadVocabularyCatalog,
  summarizeVocabularyPlan,
  validateVocabularyCatalog,
  writeVocabularyPlan,
} from "./bootstrap-vocabulary.mjs";

const catalog = await loadVocabularyCatalog();

function cloneCatalog() {
  return structuredClone(catalog);
}

function createActiveTopics() {
  return APPROVED_TOPICS.map((topic) => ({
    ...topic,
    id: createDeterministicUuid(`test-topic:${topic.slug}`),
    isActive: true,
  }));
}

function materializeCatalogVocabularies(activeCatalog = catalog, topics = createActiveTopics()) {
  const topicsBySlug = new Map(topics.map((topic) => [topic.slug, topic]));

  return activeCatalog.items.map((entry) => {
    const { vocabularyId, senseId } = getCatalogEntryIds(activeCatalog.catalogId, entry);
    return {
      id: vocabularyId,
      word: entry.word,
      ipa: null,
      partOfSpeech: entry.partOfSpeech,
      cefrLevel: entry.cefrLevel,
      audioUrl: null,
      source: "SYSTEM",
      ownerUserId: null,
      createdByUserId: null,
      isActive: true,
      senses: [
        {
          id: senseId,
          vocabularyId,
          definitionEn: entry.definitionEn,
          meaningVi: entry.meaningVi,
          senseOrder: 1,
          isPrimary: true,
        },
      ],
      topics: entry.topics.map((slug) => ({
        id: topicsBySlug.get(slug).id,
        slug,
        isActive: true,
      })),
    };
  });
}

test("catalog contains 120 production entries and exactly 20 links per Topic", () => {
  const distribution = getCatalogDistribution(catalog);

  assert.equal(catalog.items.length, 120);
  assert.deepEqual(distribution.topics, {
    education: 20,
    environment: 20,
    health: 20,
    society: 20,
    technology: 20,
    work: 20,
  });
});

test("every catalog entry has original learning content and supported metadata", () => {
  for (const entry of catalog.items) {
    assert.ok(entry.definitionEn.trim().length > 0);
    assert.ok(entry.meaningVi.trim().length > 0);
    assert.equal(entry.source, "SYSTEM");
    assert.equal(entry.isActive, true);
    assert.equal("ipa" in entry, false);
    assert.equal("audioUrl" in entry, false);
  }
});

test("catalog validation rejects unsupported part of speech and CEFR values", () => {
  const invalid = cloneCatalog();
  invalid.items[0].partOfSpeech = "GERUND";
  invalid.items[1].cefrLevel = "C3";

  assert.throws(
    () => validateVocabularyCatalog(invalid),
    (error) =>
      error instanceof CatalogValidationError &&
      error.errors.some((message) => message.includes("partOfSpeech")) &&
      error.errors.some((message) => message.includes("cefrLevel")),
  );
});

test("catalog validation detects duplicate normalized word and part of speech", () => {
  const invalid = cloneCatalog();
  invalid.items[1].word = invalid.items[0].word;
  invalid.items[1].partOfSpeech = invalid.items[0].partOfSpeech;

  assert.throws(
    () => validateVocabularyCatalog(invalid),
    (error) =>
      error instanceof CatalogValidationError &&
      error.errors.some((message) => message.includes("duplicates word + partOfSpeech")),
  );
});

test("bootstrap planning rejects a missing or inactive required Topic", () => {
  const topics = createActiveTopics();

  assert.throws(
    () => buildVocabularyBootstrapPlan(catalog, topics.slice(1), []),
    /validation failed/,
  );

  const inactiveTopics = structuredClone(topics);
  inactiveTopics[0].isActive = false;
  assert.throws(
    () => buildVocabularyBootstrapPlan(catalog, inactiveTopics, []),
    /validation failed/,
  );
});

test("an empty database produces 120 deterministic create actions", () => {
  const plan = buildVocabularyBootstrapPlan(catalog, createActiveTopics(), []);

  assert.deepEqual(summarizeVocabularyPlan(plan), {
    create: 120,
    update: 0,
    unchanged: 0,
    conflict: 0,
  });
  assert.equal(new Set(plan.map(({ expected }) => expected.vocabularyId)).size, 120);
  assert.equal(new Set(plan.map(({ expected }) => expected.senseId)).size, 120);
});

test("dry-run returns a plan without calling the database writer", async () => {
  const plan = buildVocabularyBootstrapPlan(catalog, createActiveTopics(), []);
  let writeCount = 0;

  const result = await executeVocabularyPlan(plan, {
    apply: false,
    writePlan: async () => {
      writeCount += 1;
    },
  });

  assert.equal(result.applied, false);
  assert.equal(writeCount, 0);
});

test("apply writer creates Vocabulary, primary sense, and Topic relation", async () => {
  const plan = buildVocabularyBootstrapPlan(catalog, createActiveTopics(), []);
  const calls = [];
  const client = {
    async query(text, parameters) {
      calls.push({ text, parameters });
      return { rowCount: 1, rows: [] };
    },
  };

  await executeVocabularyPlan(plan, {
    apply: true,
    writePlan: (approvedPlan) => writeVocabularyPlan(client, approvedPlan),
  });

  assert.equal(calls.filter(({ text }) => text.includes("INSERT INTO vocabularies")).length, 120);
  assert.equal(
    calls.filter(({ text }) => text.includes("INSERT INTO vocabulary_senses")).length,
    120,
  );
  assert.equal(
    calls.filter(({ text }) => text.includes("INSERT INTO vocabulary_topics")).length,
    120,
  );
  assert.ok(calls.every(({ text }) => !text.includes("user_vocabularies")));
  assert.ok(calls.every(({ text }) => !text.includes("xp_transactions")));
  assert.ok(calls.every(({ text }) => !text.includes("DELETE")));
});

test("a second plan for fully materialized catalog data is idempotent", async () => {
  const topics = createActiveTopics();
  const existing = materializeCatalogVocabularies(catalog, topics);
  const plan = buildVocabularyBootstrapPlan(catalog, topics, existing);
  const calls = [];

  assert.deepEqual(summarizeVocabularyPlan(plan), {
    create: 0,
    update: 0,
    unchanged: 120,
    conflict: 0,
  });

  await executeVocabularyPlan(plan, {
    apply: true,
    writePlan: (approvedPlan) =>
      writeVocabularyPlan(
        {
          async query(text, parameters) {
            calls.push({ text, parameters });
            return { rowCount: 1, rows: [] };
          },
        },
        approvedPlan,
      ),
  });

  assert.equal(calls.length, 0);
});

test("a catalog-owned content change is reported as update rather than overwritten silently", () => {
  const topics = createActiveTopics();
  const existing = materializeCatalogVocabularies(catalog, topics);
  existing[0].senses[0].meaningVi = "Nội dung cũ cần được review";

  const plan = buildVocabularyBootstrapPlan(catalog, topics, existing);

  assert.equal(plan[0].action, "update");
  assert.equal(summarizeVocabularyPlan(plan).update, 1);
});

test("USER Vocabulary collision is a conflict and cannot invoke the writer", async () => {
  const topics = createActiveTopics();
  const first = catalog.items[0];
  const userVocabulary = {
    id: createDeterministicUuid("unrelated-user-vocabulary"),
    word: first.word,
    ipa: null,
    partOfSpeech: first.partOfSpeech,
    cefrLevel: first.cefrLevel,
    audioUrl: null,
    source: "USER",
    ownerUserId: createDeterministicUuid("test-user"),
    createdByUserId: null,
    isActive: true,
    senses: [],
    topics: [],
  };
  const plan = buildVocabularyBootstrapPlan(catalog, topics, [userVocabulary]);
  let writeCount = 0;

  assert.equal(plan[0].action, "conflict");
  await assert.rejects(
    executeVocabularyPlan(plan, {
      apply: true,
      writePlan: async () => {
        writeCount += 1;
      },
    }),
    /conflicts require manual review/,
  );
  assert.equal(writeCount, 0);
});

test("unmanaged senses and Topic relations are conflicts instead of destructive updates", () => {
  const topics = createActiveTopics();
  const existingWithSense = materializeCatalogVocabularies(catalog, topics);
  existingWithSense[0].senses.push({
    ...existingWithSense[0].senses[0],
    id: createDeterministicUuid("unmanaged-sense"),
    senseOrder: 2,
    isPrimary: false,
  });
  const sensePlan = buildVocabularyBootstrapPlan(catalog, topics, existingWithSense);
  assert.equal(sensePlan[0].action, "conflict");

  const existingWithTopic = materializeCatalogVocabularies(catalog, topics);
  existingWithTopic[0].topics.push(existingWithTopic[20].topics[0]);
  const topicPlan = buildVocabularyBootstrapPlan(catalog, topics, existingWithTopic);
  assert.equal(topicPlan[0].action, "conflict");
});
