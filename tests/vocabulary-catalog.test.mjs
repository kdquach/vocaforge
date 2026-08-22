import assert from "node:assert/strict";
import test from "node:test";

import {
  buildVocabularyCatalogWhere,
  dedupeVocabularyCatalogRows,
  getActiveTopicOptions,
  mapVocabularyCatalogItem,
  mapVocabularyCatalogItems,
  resolveVocabularyCatalogFilters,
  selectDisplaySense,
} from "../src/lib/vocabulary-catalog.ts";

const ACTIVE_TOPIC = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Education",
  slug: "education",
  isActive: true,
};
const INACTIVE_TOPIC = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Archived",
  slug: "archived",
  isActive: false,
};

function createVocabularyRow(overrides = {}) {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    word: "analysis",
    ipa: null,
    audioUrl: null,
    partOfSpeech: "NOUN",
    cefrLevel: "B2",
    senses: [
      {
        id: "44444444-4444-4444-8444-444444444444",
        definitionEn: "Careful study of something.",
        meaningVi: "sự phân tích",
        senseOrder: 1,
        isPrimary: true,
      },
    ],
    vocabularyTopics: [
      {
        topic: {
          id: ACTIVE_TOPIC.id,
          name: ACTIVE_TOPIC.name,
          slug: ACTIVE_TOPIC.slug,
        },
      },
    ],
    ...overrides,
  };
}

test("only active SYSTEM Vocabulary is eligible", () => {
  const where = buildVocabularyCatalogWhere({
    searchQuery: "",
    selectedTopicSlug: null,
  });

  assert.equal(where.source, "SYSTEM");
  assert.equal(where.isActive, true);
});

test("USER Vocabulary is excluded by the catalog query", () => {
  const where = buildVocabularyCatalogWhere({
    searchQuery: "analysis",
    selectedTopicSlug: null,
  });

  assert.notEqual(where.source, "USER");
  assert.deepEqual(where.word, {
    contains: "analysis",
    mode: "insensitive",
  });
});

test("inactive Vocabulary is excluded by the catalog query", () => {
  const where = buildVocabularyCatalogWhere({
    searchQuery: "",
    selectedTopicSlug: "education",
  });

  assert.equal(where.isActive, true);
});

test("inactive Topics are not available as filters", () => {
  const activeTopics = getActiveTopicOptions([ACTIVE_TOPIC, INACTIVE_TOPIC]);
  const filters = resolveVocabularyCatalogFilters({
    query: { topic: INACTIVE_TOPIC.slug },
    activeTopics,
  });

  assert.deepEqual(activeTopics, [
    {
      id: ACTIVE_TOPIC.id,
      name: ACTIVE_TOPIC.name,
      slug: ACTIVE_TOPIC.slug,
    },
  ]);
  assert.equal(filters.selectedTopicSlug, null);
  assert.equal(filters.selectedTopic, null);
});

test("Topic filtering returns Vocabulary from the active Topic only", () => {
  const filters = resolveVocabularyCatalogFilters({
    query: { topic: ACTIVE_TOPIC.slug },
    activeTopics: getActiveTopicOptions([ACTIVE_TOPIC]),
  });
  const where = buildVocabularyCatalogWhere(filters);

  assert.deepEqual(where.vocabularyTopics, {
    some: {
      topic: {
        isActive: true,
        slug: ACTIVE_TOPIC.slug,
      },
    },
  });
});

test("Vietnamese meaning is retrieved from the primary VocabularySense", () => {
  const item = mapVocabularyCatalogItem(
    createVocabularyRow({
      senses: [
        {
          id: "55555555-5555-4555-8555-555555555555",
          definitionEn: "Secondary sense.",
          meaningVi: "nghĩa phụ",
          senseOrder: 2,
          isPrimary: false,
        },
        {
          id: "66666666-6666-4666-8666-666666666666",
          definitionEn: "Primary sense.",
          meaningVi: "nghĩa chính",
          senseOrder: 1,
          isPrimary: true,
        },
      ],
    }),
  );

  assert.equal(selectDisplaySense(createVocabularyRow().senses)?.meaningVi, "sự phân tích");
  assert.equal(item.meaningVi, "nghĩa chính");
  assert.equal(item.definitionEn, "Primary sense.");
});

test("filtering does not create duplicate Vocabulary entries", () => {
  const first = createVocabularyRow();
  const duplicate = createVocabularyRow({
    vocabularyTopics: [
      {
        topic: {
          id: "77777777-7777-4777-8777-777777777777",
          name: "Work",
          slug: "work",
        },
      },
    ],
  });

  assert.equal(dedupeVocabularyCatalogRows([first, duplicate]).length, 1);
  assert.equal(mapVocabularyCatalogItems([first, duplicate]).length, 1);
});
