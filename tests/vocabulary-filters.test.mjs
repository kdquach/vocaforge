import assert from "node:assert/strict";
import test from "node:test";

import {
  VOCABULARY_CEFR_LEVELS,
  buildVocabularyCatalogHref,
  buildVocabularyCatalogWhere,
  mapVocabularyCatalogItems,
  resolveVocabularyCatalogFilters,
} from "../src/lib/vocabulary-catalog.ts";

const TECHNOLOGY_TOPIC = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Technology",
  slug: "technology",
};

test("valid CEFR filters Vocabulary correctly", () => {
  const filters = resolveVocabularyCatalogFilters({
    query: { cefr: "B2" },
    activeTopics: [],
  });
  const where = buildVocabularyCatalogWhere(filters);

  assert.equal(filters.selectedCefrLevel, "B2");
  assert.equal(where.cefrLevel, "B2");
});

test("A1/A2/B1/B2/C1/C2 values are accepted", () => {
  assert.deepEqual(VOCABULARY_CEFR_LEVELS, [
    "A1",
    "A2",
    "B1",
    "B2",
    "C1",
    "C2",
  ]);

  for (const cefr of VOCABULARY_CEFR_LEVELS) {
    const filters = resolveVocabularyCatalogFilters({
      query: { cefr },
      activeTopics: [],
    });

    assert.equal(filters.selectedCefrLevel, cefr);
  }
});

test("C2 zero-result state is valid", () => {
  const filters = resolveVocabularyCatalogFilters({
    query: { cefr: "C2" },
    activeTopics: [],
  });

  assert.equal(filters.selectedCefrLevel, "C2");
  assert.deepEqual(mapVocabularyCatalogItems([]), []);
});

test("invalid CEFR is safely ignored", () => {
  const filters = resolveVocabularyCatalogFilters({
    query: { cefr: "native" },
    activeTopics: [],
  });
  const where = buildVocabularyCatalogWhere(filters);

  assert.equal(filters.selectedCefrLevel, null);
  assert.equal("cefrLevel" in where, false);
});

test("CEFR and Topic compose correctly", () => {
  const filters = resolveVocabularyCatalogFilters({
    query: { topic: TECHNOLOGY_TOPIC.slug, cefr: "B2" },
    activeTopics: [TECHNOLOGY_TOPIC],
  });
  const where = buildVocabularyCatalogWhere(filters);

  assert.equal(where.cefrLevel, "B2");
  assert.deepEqual(where.vocabularyTopics, {
    some: {
      topic: {
        isActive: true,
        slug: TECHNOLOGY_TOPIC.slug,
      },
    },
  });
});

test("CEFR and search compose correctly", () => {
  const filters = resolveVocabularyCatalogFilters({
    query: { q: " algorithm ", cefr: "B2" },
    activeTopics: [],
  });
  const where = buildVocabularyCatalogWhere(filters);

  assert.equal(where.cefrLevel, "B2");
  assert.deepEqual(where.word, {
    contains: "algorithm",
    mode: "insensitive",
  });
});

test("SYSTEM and active eligibility remains enforced with CEFR", () => {
  const where = buildVocabularyCatalogWhere({
    searchQuery: "",
    selectedTopicSlug: null,
    selectedCefrLevel: "A1",
  });

  assert.equal(where.source, "SYSTEM");
  assert.equal(where.isActive, true);
  assert.equal(where.cefrLevel, "A1");
});

test("CEFR filter links preserve Topic and search parameters", () => {
  assert.equal(
    buildVocabularyCatalogHref({
      topicSlug: "technology",
      searchQuery: "data",
      cefrLevel: "B2",
    }),
    "/vocabulary?topic=technology&q=data&cefr=B2",
  );
});
