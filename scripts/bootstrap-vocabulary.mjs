import "dotenv/config";

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import pg from "pg";

const { Pool } = pg;

const CATALOG_PATH = new URL(
  "../data/vocabulary-catalog.v1.json",
  import.meta.url,
);

export const EXPECTED_CATALOG_ID = "vocaforge-internal-editorial-catalog";
export const EXPECTED_CATALOG_SOURCE = "VocaForge Internal Editorial Catalog";
export const EXPECTED_CATALOG_SIZE = 120;

export const APPROVED_TOPICS = Object.freeze([
  Object.freeze({ name: "Education", slug: "education" }),
  Object.freeze({ name: "Environment", slug: "environment" }),
  Object.freeze({ name: "Health", slug: "health" }),
  Object.freeze({ name: "Society", slug: "society" }),
  Object.freeze({ name: "Technology", slug: "technology" }),
  Object.freeze({ name: "Work", slug: "work" }),
]);

export const PARTS_OF_SPEECH = Object.freeze([
  "NOUN",
  "VERB",
  "ADJECTIVE",
  "ADVERB",
  "PRONOUN",
  "PREPOSITION",
  "CONJUNCTION",
  "DETERMINER",
  "INTERJECTION",
  "PHRASE",
  "OTHER",
]);

export const CEFR_LEVELS = Object.freeze(["A1", "A2", "B1", "B2", "C1", "C2"]);

const PART_OF_SPEECH_SET = new Set(PARTS_OF_SPEECH);
const CEFR_LEVEL_SET = new Set(CEFR_LEVELS);
const TOPIC_BY_SLUG = new Map(APPROVED_TOPICS.map((topic) => [topic.slug, topic]));
const ENTRY_FIELDS = new Set([
  "word",
  "partOfSpeech",
  "cefrLevel",
  "source",
  "isActive",
  "definitionEn",
  "meaningVi",
  "topics",
]);

export class CatalogValidationError extends Error {
  constructor(errors) {
    super(`Vocabulary catalog validation failed with ${errors.length} error(s).`);
    this.name = "CatalogValidationError";
    this.errors = errors;
  }
}

export function normalizeWord(value) {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

export function getVocabularyIdentity(word, partOfSpeech) {
  return `${normalizeWord(word)}::${partOfSpeech}`;
}

export function createDeterministicUuid(value) {
  const bytes = createHash("sha256").update(value, "utf8").digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getCatalogEntryIds(catalogId, entry) {
  const identity = getVocabularyIdentity(entry.word, entry.partOfSpeech);
  const vocabularyId = createDeterministicUuid(`${catalogId}:vocabulary:${identity}`);

  return {
    vocabularyId,
    senseId: createDeterministicUuid(`${catalogId}:sense:${identity}:1`),
  };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateVocabularyCatalog(catalog) {
  const errors = [];

  if (!isPlainObject(catalog)) {
    throw new CatalogValidationError(["Catalog root must be an object."]);
  }

  if (catalog.catalogId !== EXPECTED_CATALOG_ID) {
    errors.push(`catalogId must be ${EXPECTED_CATALOG_ID}.`);
  }
  if (catalog.source !== EXPECTED_CATALOG_SOURCE) {
    errors.push(`source must be ${EXPECTED_CATALOG_SOURCE}.`);
  }
  if (!isNonEmptyString(catalog.version)) {
    errors.push("version must be a non-empty string.");
  }
  if (catalog.languagePair !== "en-vi") {
    errors.push("languagePair must be en-vi.");
  }
  if (catalog.intendedUse !== "production") {
    errors.push("intendedUse must be production.");
  }
  if (!isPlainObject(catalog.editorialPolicy)) {
    errors.push("editorialPolicy must document catalog provenance and review rules.");
  }
  if (!Array.isArray(catalog.items)) {
    errors.push("items must be an array.");
  }

  const items = Array.isArray(catalog.items) ? catalog.items : [];
  if (items.length !== EXPECTED_CATALOG_SIZE) {
    errors.push(`Catalog must contain exactly ${EXPECTED_CATALOG_SIZE} items.`);
  }

  const identities = new Map();
  const topicCounts = new Map(APPROVED_TOPICS.map(({ slug }) => [slug, 0]));

  items.forEach((entry, index) => {
    const label = `items[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }

    const unknownFields = Object.keys(entry).filter((field) => !ENTRY_FIELDS.has(field));
    if (unknownFields.length > 0) {
      errors.push(`${label} contains unsupported fields: ${unknownFields.join(", ")}.`);
    }

    if (!isNonEmptyString(entry.word)) {
      errors.push(`${label}.word must be non-empty.`);
    } else {
      const normalizedWord = normalizeWord(entry.word);
      if (entry.word !== normalizedWord) {
        errors.push(`${label}.word must already use the normalized lowercase display form.`);
      }
      if (entry.word.length > 160) {
        errors.push(`${label}.word exceeds the database limit of 160 characters.`);
      }
    }

    if (!PART_OF_SPEECH_SET.has(entry.partOfSpeech)) {
      errors.push(`${label}.partOfSpeech is not a supported PartOfSpeech.`);
    }
    if (!CEFR_LEVEL_SET.has(entry.cefrLevel)) {
      errors.push(`${label}.cefrLevel is not a supported CefrLevel.`);
    }
    if (entry.source !== "SYSTEM") {
      errors.push(`${label}.source must be SYSTEM.`);
    }
    if (entry.isActive !== true) {
      errors.push(`${label}.isActive must be true.`);
    }
    if (!isNonEmptyString(entry.definitionEn)) {
      errors.push(`${label}.definitionEn must be non-empty.`);
    }
    if (!isNonEmptyString(entry.meaningVi)) {
      errors.push(`${label}.meaningVi must be non-empty.`);
    }

    if (!Array.isArray(entry.topics) || entry.topics.length === 0) {
      errors.push(`${label}.topics must contain at least one Topic slug.`);
    } else {
      const uniqueTopics = new Set(entry.topics);
      if (uniqueTopics.size !== entry.topics.length) {
        errors.push(`${label}.topics contains a duplicate Topic slug.`);
      }
      for (const topicSlug of entry.topics) {
        if (!TOPIC_BY_SLUG.has(topicSlug)) {
          errors.push(`${label}.topics contains unsupported Topic ${String(topicSlug)}.`);
          continue;
        }
        topicCounts.set(topicSlug, (topicCounts.get(topicSlug) ?? 0) + 1);
      }
    }

    if (isNonEmptyString(entry.word) && PART_OF_SPEECH_SET.has(entry.partOfSpeech)) {
      const identity = getVocabularyIdentity(entry.word, entry.partOfSpeech);
      const previousIndex = identities.get(identity);
      if (previousIndex !== undefined) {
        errors.push(`${label} duplicates word + partOfSpeech from items[${previousIndex}].`);
      } else {
        identities.set(identity, index);
      }
    }
  });

  for (const { slug } of APPROVED_TOPICS) {
    if (topicCounts.get(slug) !== 20) {
      errors.push(`Topic ${slug} must be linked from exactly 20 catalog items.`);
    }
  }

  if (errors.length > 0) {
    throw new CatalogValidationError(errors);
  }

  return catalog;
}

export async function loadVocabularyCatalog(url = CATALOG_PATH) {
  const contents = await readFile(url, "utf8");
  return validateVocabularyCatalog(JSON.parse(contents));
}

export function getCatalogDistribution(catalog) {
  validateVocabularyCatalog(catalog);
  const topics = Object.fromEntries(APPROVED_TOPICS.map(({ slug }) => [slug, 0]));
  const cefrLevels = Object.fromEntries(CEFR_LEVELS.map((level) => [level, 0]));
  const partsOfSpeech = {};

  for (const entry of catalog.items) {
    for (const topicSlug of entry.topics) topics[topicSlug] += 1;
    cefrLevels[entry.cefrLevel] += 1;
    partsOfSpeech[entry.partOfSpeech] = (partsOfSpeech[entry.partOfSpeech] ?? 0) + 1;
  }

  return { topics, cefrLevels, partsOfSpeech };
}

function assertTopicsAvailable(topics) {
  const errors = [];
  const topicsBySlug = new Map(topics.map((topic) => [topic.slug, topic]));

  for (const expected of APPROVED_TOPICS) {
    const topic = topicsBySlug.get(expected.slug);
    if (!topic) {
      errors.push(`Required Topic ${expected.slug} is missing.`);
    } else if (topic.name !== expected.name) {
      errors.push(`Topic ${expected.slug} has an unexpected name.`);
    } else if (!topic.isActive) {
      errors.push(`Required Topic ${expected.slug} is inactive.`);
    }
  }

  if (errors.length > 0) {
    throw new CatalogValidationError(errors);
  }

  return topicsBySlug;
}

function arraysEqual(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function buildExpectedEntry(catalog, entry, topicsBySlug) {
  const { vocabularyId, senseId } = getCatalogEntryIds(catalog.catalogId, entry);

  return {
    vocabularyId,
    senseId,
    identity: getVocabularyIdentity(entry.word, entry.partOfSpeech),
    word: entry.word,
    partOfSpeech: entry.partOfSpeech,
    cefrLevel: entry.cefrLevel,
    source: "SYSTEM",
    isActive: true,
    definitionEn: entry.definitionEn.trim(),
    meaningVi: entry.meaningVi.trim(),
    topics: entry.topics.map((slug) => ({
      id: topicsBySlug.get(slug).id,
      slug,
    })),
  };
}

export function buildVocabularyBootstrapPlan(catalog, topics, existingVocabularies) {
  validateVocabularyCatalog(catalog);
  const topicsBySlug = assertTopicsAvailable(topics);
  const byId = new Map(existingVocabularies.map((entry) => [entry.id, entry]));
  const byIdentity = new Map();

  for (const existing of existingVocabularies) {
    const identity = getVocabularyIdentity(existing.word, existing.partOfSpeech);
    const matches = byIdentity.get(identity) ?? [];
    matches.push(existing);
    byIdentity.set(identity, matches);
  }

  return catalog.items.map((entry) => {
    const expected = buildExpectedEntry(catalog, entry, topicsBySlug);
    const existingById = byId.get(expected.vocabularyId);
    const identityMatches = byIdentity.get(expected.identity) ?? [];

    if (!existingById) {
      if (identityMatches.length > 0) {
        return {
          action: "conflict",
          reason: "word-part-of-speech-already-exists-with-another-id",
          expected,
          existing: identityMatches,
        };
      }
      return { action: "create", expected, existing: null };
    }

    if (
      getVocabularyIdentity(existingById.word, existingById.partOfSpeech) !==
      expected.identity
    ) {
      return {
        action: "conflict",
        reason: "deterministic-id-belongs-to-another-identity",
        expected,
        existing: existingById,
      };
    }

    if (identityMatches.some((candidate) => candidate.id !== existingById.id)) {
      return {
        action: "conflict",
        reason: "duplicate-word-part-of-speech-in-database",
        expected,
        existing: identityMatches,
      };
    }

    if (
      existingById.source !== "SYSTEM" ||
      existingById.ownerUserId !== null ||
      existingById.createdByUserId !== null
    ) {
      return {
        action: "conflict",
        reason: "catalog-id-is-not-an-unowned-system-vocabulary",
        expected,
        existing: existingById,
      };
    }

    if (!existingById.isActive) {
      return {
        action: "conflict",
        reason: "catalog-vocabulary-was-deactivated",
        expected,
        existing: existingById,
      };
    }

    if (existingById.ipa !== null || existingById.audioUrl !== null) {
      return {
        action: "conflict",
        reason: "catalog-vocabulary-has-unmanaged-pronunciation-metadata",
        expected,
        existing: existingById,
      };
    }

    const senses = existingById.senses ?? [];
    const expectedSense = senses.find((sense) => sense.id === expected.senseId);
    if (senses.length > 1 || (senses.length === 1 && !expectedSense)) {
      return {
        action: "conflict",
        reason: "catalog-vocabulary-has-unmanaged-senses",
        expected,
        existing: existingById,
      };
    }
    if (expectedSense && (expectedSense.senseOrder !== 1 || !expectedSense.isPrimary)) {
      return {
        action: "conflict",
        reason: "catalog-primary-sense-identity-is-inconsistent",
        expected,
        existing: existingById,
      };
    }

    const expectedTopicSlugs = expected.topics.map(({ slug }) => slug).sort();
    const existingTopicSlugs = (existingById.topics ?? []).map(({ slug }) => slug).sort();
    const unexpectedTopics = existingTopicSlugs.filter(
      (slug) => !expectedTopicSlugs.includes(slug),
    );
    if (unexpectedTopics.length > 0) {
      return {
        action: "conflict",
        reason: "catalog-vocabulary-has-unmanaged-topic-relations",
        expected,
        existing: existingById,
      };
    }

    const isUnchanged =
      existingById.word === expected.word &&
      existingById.partOfSpeech === expected.partOfSpeech &&
      existingById.cefrLevel === expected.cefrLevel &&
      Boolean(expectedSense) &&
      expectedSense.definitionEn === expected.definitionEn &&
      expectedSense.meaningVi === expected.meaningVi &&
      arraysEqual(existingTopicSlugs, expectedTopicSlugs);

    return {
      action: isUnchanged ? "unchanged" : "update",
      expected,
      existing: existingById,
    };
  });
}

export function summarizeVocabularyPlan(plan) {
  return plan.reduce(
    (summary, item) => {
      summary[item.action] += 1;
      return summary;
    },
    { create: 0, update: 0, unchanged: 0, conflict: 0 },
  );
}

export async function executeVocabularyPlan(plan, { apply, writePlan }) {
  const conflicts = plan.filter(({ action }) => action === "conflict");
  if (conflicts.length > 0) {
    throw new Error("Vocabulary bootstrap stopped because conflicts require manual review.");
  }

  if (!apply) {
    return { applied: false, summary: summarizeVocabularyPlan(plan) };
  }

  await writePlan(plan);
  return { applied: true, summary: summarizeVocabularyPlan(plan) };
}

async function readDatabaseState(client) {
  const topicsResult = await client.query(
    `SELECT id::text, name, slug, is_active AS "isActive"
           FROM topics
          WHERE slug = ANY($1::text[])
          ORDER BY slug ASC`,
    [APPROVED_TOPICS.map(({ slug }) => slug)],
  );
  const vocabulariesResult = await client.query(
    `SELECT id::text, word, ipa, part_of_speech AS "partOfSpeech",
                cefr_level AS "cefrLevel", audio_url AS "audioUrl",
                source, owner_user_id::text AS "ownerUserId",
                created_by_user_id::text AS "createdByUserId",
                is_active AS "isActive"
           FROM vocabularies
          ORDER BY id ASC`,
  );
  const sensesResult = await client.query(
    `SELECT id::text, vocabulary_id::text AS "vocabularyId",
                definition_en AS "definitionEn", meaning_vi AS "meaningVi",
                sense_order AS "senseOrder", is_primary AS "isPrimary"
           FROM vocabulary_senses
          ORDER BY vocabulary_id ASC, sense_order ASC, id ASC`,
  );
  const relationsResult = await client.query(
    `SELECT vt.vocabulary_id::text AS "vocabularyId", t.id::text AS "topicId",
                t.slug, t.is_active AS "isActive"
           FROM vocabulary_topics vt
           JOIN topics t ON t.id = vt.topic_id
          ORDER BY vt.vocabulary_id ASC, t.slug ASC`,
  );

  const sensesByVocabulary = new Map();
  for (const sense of sensesResult.rows) {
    const senses = sensesByVocabulary.get(sense.vocabularyId) ?? [];
    senses.push(sense);
    sensesByVocabulary.set(sense.vocabularyId, senses);
  }

  const topicsByVocabulary = new Map();
  for (const topic of relationsResult.rows) {
    const topics = topicsByVocabulary.get(topic.vocabularyId) ?? [];
    topics.push({ id: topic.topicId, slug: topic.slug, isActive: topic.isActive });
    topicsByVocabulary.set(topic.vocabularyId, topics);
  }

  return {
    topics: topicsResult.rows,
    vocabularies: vocabulariesResult.rows.map((vocabulary) => ({
      ...vocabulary,
      senses: sensesByVocabulary.get(vocabulary.id) ?? [],
      topics: topicsByVocabulary.get(vocabulary.id) ?? [],
    })),
  };
}

export async function writeVocabularyPlan(client, plan) {
  for (const item of plan) {
    if (item.action === "unchanged") continue;
    if (item.action === "conflict") {
      throw new Error("Conflicting catalog entries cannot be applied.");
    }

    const expected = item.expected;
    if (item.action === "create") {
      await client.query(
        `INSERT INTO vocabularies
          (id, word, ipa, part_of_speech, cefr_level, audio_url, source,
           owner_user_id, created_by_user_id, is_active, created_at, updated_at)
         VALUES ($1::uuid, $2, NULL, $3::"PartOfSpeech", $4::"CefrLevel", NULL,
                 'SYSTEM', NULL, NULL, TRUE, NOW(), NOW())`,
        [
          expected.vocabularyId,
          expected.word,
          expected.partOfSpeech,
          expected.cefrLevel,
        ],
      );
    } else {
      await client.query(
        `UPDATE vocabularies
            SET word = $2,
                part_of_speech = $3::"PartOfSpeech",
                cefr_level = $4::"CefrLevel",
                updated_at = NOW()
          WHERE id = $1::uuid
            AND source = 'SYSTEM'
            AND owner_user_id IS NULL
            AND created_by_user_id IS NULL
            AND is_active = TRUE`,
        [
          expected.vocabularyId,
          expected.word,
          expected.partOfSpeech,
          expected.cefrLevel,
        ],
      );
    }

    const hasExpectedSense = item.existing?.senses?.some(
      (sense) => sense.id === expected.senseId,
    );
    if (hasExpectedSense) {
      await client.query(
        `UPDATE vocabulary_senses
            SET definition_en = $3,
                meaning_vi = $4,
                updated_at = NOW()
          WHERE id = $1::uuid
            AND vocabulary_id = $2::uuid
            AND sense_order = 1
            AND is_primary = TRUE`,
        [
          expected.senseId,
          expected.vocabularyId,
          expected.definitionEn,
          expected.meaningVi,
        ],
      );
    } else {
      await client.query(
        `INSERT INTO vocabulary_senses
          (id, vocabulary_id, definition_en, meaning_vi, sense_order, is_primary,
           created_at, updated_at)
         VALUES ($1::uuid, $2::uuid, $3, $4, 1, TRUE, NOW(), NOW())`,
        [
          expected.senseId,
          expected.vocabularyId,
          expected.definitionEn,
          expected.meaningVi,
        ],
      );
    }

    const existingTopicSlugs = new Set(
      item.existing?.topics?.map(({ slug }) => slug) ?? [],
    );
    for (const topic of expected.topics) {
      if (existingTopicSlugs.has(topic.slug)) continue;
      await client.query(
        `INSERT INTO vocabulary_topics (vocabulary_id, topic_id, created_at)
         VALUES ($1::uuid, $2::uuid, NOW())
         ON CONFLICT (vocabulary_id, topic_id) DO NOTHING`,
        [expected.vocabularyId, topic.id],
      );
    }
  }
}

function printPlan(plan, mode) {
  const summary = summarizeVocabularyPlan(plan);
  console.log(`Vocabulary bootstrap mode: ${mode}`);
  console.log(
    `Summary: ${summary.create} create, ${summary.update} update, ${summary.unchanged} unchanged, ${summary.conflict} conflicts.`,
  );

  const reviewItems = plan
    .filter(({ action }) => action === "update" || action === "conflict")
    .map(({ action, reason, expected }) => ({
      word: expected.word,
      partOfSpeech: expected.partOfSpeech,
      action,
      reason: reason ?? "catalog-content-change",
    }));
  if (reviewItems.length > 0) console.table(reviewItems);
}

async function runDryRun(client, catalog) {
  await client.query("BEGIN READ ONLY");
  try {
    const state = await readDatabaseState(client);
    const plan = buildVocabularyBootstrapPlan(
      catalog,
      state.topics,
      state.vocabularies,
    );
    const result = await executeVocabularyPlan(plan, {
      apply: false,
      writePlan: async () => {
        throw new Error("Dry-run must not write to the database.");
      },
    });
    await client.query("ROLLBACK");
    return { plan, result };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function runApply(client, catalog) {
  await client.query("BEGIN");
  try {
    await client.query("LOCK TABLE topics IN SHARE MODE");
    await client.query(
      "LOCK TABLE vocabularies, vocabulary_senses, vocabulary_topics IN SHARE ROW EXCLUSIVE MODE",
    );

    const state = await readDatabaseState(client);
    const plan = buildVocabularyBootstrapPlan(
      catalog,
      state.topics,
      state.vocabularies,
    );
    await executeVocabularyPlan(plan, {
      apply: true,
      writePlan: (approvedPlan) => writeVocabularyPlan(client, approvedPlan),
    });

    const finalState = await readDatabaseState(client);
    const finalPlan = buildVocabularyBootstrapPlan(
      catalog,
      finalState.topics,
      finalState.vocabularies,
    );
    const finalSummary = summarizeVocabularyPlan(finalPlan);
    if (
      finalSummary.create !== 0 ||
      finalSummary.update !== 0 ||
      finalSummary.conflict !== 0
    ) {
      throw new Error("Vocabulary bootstrap verification did not reach an idempotent state.");
    }

    await client.query("COMMIT");
    return { plan, finalPlan };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const unknownArgs = args.filter((arg) => arg !== "--apply");
  if (unknownArgs.length > 0) {
    console.error("Usage: npm run vocabulary:bootstrap [-- --apply]");
    process.exitCode = 1;
    return;
  }

  let catalog;
  try {
    catalog = await loadVocabularyCatalog();
  } catch (error) {
    if (error instanceof CatalogValidationError) {
      console.error(error.message);
      for (const message of error.errors) console.error(`- ${message}`);
    } else {
      console.error("Vocabulary catalog could not be loaded or parsed.");
    }
    process.exitCode = 1;
    return;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is required to inspect or bootstrap Vocabulary.");
    process.exitCode = 1;
    return;
  }

  const distribution = getCatalogDistribution(catalog);
  console.log(
    `Catalog ${catalog.version}: ${catalog.items.length} entries from ${catalog.source}.`,
  );
  console.log("Topic distribution:", distribution.topics);
  console.log("CEFR distribution:", distribution.cefrLevels);
  console.log("Part-of-speech distribution:", distribution.partsOfSpeech);

  const pool = new Pool({ connectionString, max: 1 });
  let client;
  try {
    client = await pool.connect();
    const preview = await runDryRun(client, catalog);
    printPlan(preview.plan, args.includes("--apply") ? "apply preview" : "dry-run");

    if (!args.includes("--apply")) {
      console.log("No database changes were made.");
      return;
    }
    if (preview.result.summary.conflict > 0) {
      console.error("Apply stopped. Resolve every reported conflict first.");
      process.exitCode = 1;
      return;
    }

    const applied = await runApply(client, catalog);
    printPlan(applied.finalPlan, "apply result");
    console.log("Vocabulary bootstrap completed atomically.");
  } catch {
    console.error(
      "Vocabulary bootstrap could not complete. No connection details or database contents were logged.",
    );
    process.exitCode = 1;
  } finally {
    client?.release();
    await pool.end();
  }
}

const isDirectExecution =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectExecution) {
  await main();
}
