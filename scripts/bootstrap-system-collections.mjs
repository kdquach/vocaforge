import "dotenv/config";

import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

import pg from "pg";

const { Pool } = pg;
const POSTGRES_INTEGER_MAX = 2147483647;
const TEMP_POSITION_SAFETY_MARGIN = 1000;

// These six definitions are bootstrap-managed official Collections. Their
// metadata and memberships are derived from this file and the configured active
// SYSTEM Topic source. Future admin-created SYSTEM Collections are outside this
// script unless explicitly added here.
export const OFFICIAL_COLLECTION_TEMPLATES = Object.freeze([
  Object.freeze({
    slug: "technology-essentials",
    title: "Technology Essentials",
    description:
      "Core technology vocabulary drawn from the active Technology topic in the VocaForge system catalog.",
    topicSlug: "technology",
  }),
  Object.freeze({
    slug: "education-essentials",
    title: "Education Essentials",
    description:
      "Practical education vocabulary drawn from the active Education topic in the VocaForge system catalog.",
    topicSlug: "education",
  }),
  Object.freeze({
    slug: "health-essentials",
    title: "Health Essentials",
    description:
      "Foundational health vocabulary drawn from the active Health topic in the VocaForge system catalog.",
    topicSlug: "health",
  }),
  Object.freeze({
    slug: "workplace-english",
    title: "Workplace English",
    description:
      "Work and office vocabulary drawn from the active Work topic in the VocaForge system catalog.",
    topicSlug: "work",
  }),
  Object.freeze({
    slug: "environment-essentials",
    title: "Environment Essentials",
    description:
      "Environment vocabulary drawn from the active Environment topic in the VocaForge system catalog.",
    topicSlug: "environment",
  }),
  Object.freeze({
    slug: "society-essentials",
    title: "Society Essentials",
    description:
      "Society and civic-life vocabulary drawn from the active Society topic in the VocaForge system catalog.",
    topicSlug: "society",
  }),
]);

export const OFFICIAL_COLLECTION_PUBLISHED_AT = "2026-08-30T00:00:00.000Z";

export function createDeterministicUuid(value) {
  const bytes = createHash("sha256").update(value, "utf8").digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function normalizeWord(value) {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

export function orderVocabularyForCollection(vocabularies) {
  return [...vocabularies].sort((left, right) => {
    const wordCompare = normalizeWord(left.word).localeCompare(
      normalizeWord(right.word),
      "en",
    );

    if (wordCompare !== 0) return wordCompare;

    return left.id.localeCompare(right.id, "en");
  });
}

export function buildCollectionMembershipPlan(vocabularies) {
  return orderVocabularyForCollection(vocabularies).map((vocabulary, index) => ({
    vocabularyId: vocabulary.id,
    word: vocabulary.word,
    position: index + 1,
  }));
}

export function validateMembershipPlan(membership) {
  const vocabularyIds = new Set();
  const positions = new Set();
  const problems = [];

  for (const item of membership) {
    if (vocabularyIds.has(item.vocabularyId)) {
      problems.push(`duplicate vocabulary ${item.vocabularyId}`);
    }
    if (positions.has(item.position)) {
      problems.push(`duplicate position ${item.position}`);
    }
    if (!Number.isInteger(item.position) || item.position <= 0) {
      problems.push(`invalid position ${item.position}`);
    }

    vocabularyIds.add(item.vocabularyId);
    positions.add(item.position);
  }

  return problems;
}

export function buildSystemCollectionBootstrapPlan({
  templates = OFFICIAL_COLLECTION_TEMPLATES,
  topics,
  vocabularyByTopicSlug,
  existingCollections,
  existingMembershipsByCollectionId,
  publishedAt = new Date(OFFICIAL_COLLECTION_PUBLISHED_AT),
}) {
  const topicsBySlug = new Map(topics.map((topic) => [topic.slug, topic]));
  const existingCollectionsBySlug = new Map(
    existingCollections.map((collection) => [collection.slug, collection]),
  );

  return templates.map((template) => {
    const topic = topicsBySlug.get(template.topicSlug) ?? null;
    const matchedVocabulary = topic
      ? (vocabularyByTopicSlug.get(template.topicSlug) ?? [])
      : [];
    const membership = buildCollectionMembershipPlan(matchedVocabulary);
    const membershipProblems = validateMembershipPlan(membership);
    const existing = existingCollectionsBySlug.get(template.slug) ?? null;
    const expected = {
      id: createDeterministicUuid(`vocaforge:system-collection:${template.slug}`),
      title: template.title,
      slug: template.slug,
      description: template.description,
      source: "SYSTEM",
      ownerUserId: null,
      visibility: "PUBLIC",
      kind: "TOPIC",
      targetCefrLevel: null,
      isActive: true,
      publishedAt,
      topicSlug: template.topicSlug,
      topicName: topic?.name ?? null,
      membership,
    };

    if (!topic) {
      return {
        action: "skip",
        reason: "active-topic-missing",
        expected,
        existing,
        existingMemberships: [],
        membershipInserts: [],
        membershipDeletes: [],
        membershipUpdates: [],
        problems: [],
      };
    }

    if (membership.length === 0) {
      return {
        action: "skip",
        reason: "zero-vocabulary",
        expected,
        existing,
        existingMemberships: [],
        membershipInserts: [],
        membershipDeletes: [],
        membershipUpdates: [],
        problems: [],
      };
    }

    if (
      existing &&
      (existing.source !== "SYSTEM" || existing.ownerUserId !== null)
    ) {
      return {
        action: "conflict",
        reason: "slug-owned-by-non-system-collection",
        expected,
        existing,
        existingMemberships: [],
        membershipInserts: [],
        membershipDeletes: [],
        membershipUpdates: [],
        problems: membershipProblems,
      };
    }

    const existingMemberships = existing
      ? (existingMembershipsByCollectionId.get(existing.id) ?? [])
      : [];
    const existingByVocabularyId = new Map(
      existingMemberships.map((item) => [item.vocabularyId, item]),
    );
    const expectedVocabularyIds = new Set(
      membership.map((item) => item.vocabularyId),
    );
    const membershipInserts = membership.filter(
      (item) => !existingByVocabularyId.has(item.vocabularyId),
    );
    const membershipUpdates = membership.filter((item) => {
      const current = existingByVocabularyId.get(item.vocabularyId);
      return current && current.position !== item.position;
    });
    const membershipDeletes = existingMemberships.filter(
      (item) => !expectedVocabularyIds.has(item.vocabularyId),
    );
    const metadataChanged = Boolean(
      existing &&
        (existing.title !== expected.title ||
          existing.description !== expected.description ||
          existing.visibility !== "PUBLIC" ||
          existing.kind !== "TOPIC" ||
          existing.targetCefrLevel !== null ||
          existing.isActive !== true ||
          existing.publishedAt === null),
    );

    if (membershipProblems.length > 0) {
      return {
        action: "conflict",
        reason: "invalid-membership-plan",
        expected,
        existing,
        existingMemberships,
        membershipInserts,
        membershipDeletes,
        membershipUpdates,
        problems: membershipProblems,
      };
    }

    if (!existing) {
      return {
        action: "create",
        reason: null,
        expected,
        existing,
        existingMemberships: [],
        membershipInserts: membership,
        membershipDeletes: [],
        membershipUpdates: [],
        problems: [],
      };
    }

    if (
      metadataChanged ||
      membershipInserts.length > 0 ||
      membershipDeletes.length > 0 ||
      membershipUpdates.length > 0
    ) {
      return {
        action: "update",
        reason: metadataChanged ? "metadata-or-membership-change" : "membership-change",
        expected,
        existing,
        existingMemberships,
        membershipInserts,
        membershipDeletes,
        membershipUpdates,
        problems: [],
      };
    }

    return {
      action: "unchanged",
      reason: null,
      expected,
      existing,
      existingMemberships,
      membershipInserts: [],
      membershipDeletes: [],
      membershipUpdates: [],
      problems: [],
    };
  });
}

export function summarizeSystemCollectionPlan(plan) {
  return plan.reduce(
    (summary, item) => {
      summary[item.action] += 1;
      summary.membershipInserts += item.membershipInserts.length;
      summary.membershipUpdates += item.membershipUpdates.length;
      summary.membershipDeletes += item.membershipDeletes.length;
      if (item.expected.membership.length === 0) summary.zeroVocabulary += 1;
      summary.problems += item.problems.length;
      return summary;
    },
    {
      create: 0,
      update: 0,
      unchanged: 0,
      skip: 0,
      conflict: 0,
      membershipInserts: 0,
      membershipUpdates: 0,
      membershipDeletes: 0,
      zeroVocabulary: 0,
      problems: 0,
    },
  );
}

export function assertNoLearnerSideEffectPlan(plan) {
  for (const item of plan) {
    if (item.expected.source !== "SYSTEM" || item.expected.ownerUserId !== null) {
      throw new Error("Official Collection plan must create only unowned SYSTEM Collections.");
    }
  }
}

export function countPlannedMembershipDeletes(plan) {
  return plan.reduce((count, item) => count + item.membershipDeletes.length, 0);
}

export function assertMembershipDeleteScope(plan) {
  const managedSlugs = new Set(OFFICIAL_COLLECTION_TEMPLATES.map(({ slug }) => slug));

  for (const item of plan) {
    if (item.membershipDeletes.length === 0) continue;

    if (!managedSlugs.has(item.expected.slug)) {
      throw new Error("Membership delete plan includes a Collection outside managed bootstrap slugs.");
    }

    if (!item.existing) {
      throw new Error("Membership delete plan is missing the existing managed Collection.");
    }

    if (item.existing.source !== "SYSTEM" || item.existing.ownerUserId !== null) {
      throw new Error("Membership delete plan can only target unowned SYSTEM Collections.");
    }
  }
}

export function assertSystemCollectionApplyAllowed(
  plan,
  { allowMembershipDeletes = false } = {},
) {
  assertNoLearnerSideEffectPlan(plan);
  assertMembershipDeleteScope(plan);

  const membershipDeletes = countPlannedMembershipDeletes(plan);
  if (membershipDeletes > 0 && !allowMembershipDeletes) {
    const error = new Error(
      `Bootstrap apply blocked: ${membershipDeletes} membership deletion(s) planned.`,
    );
    error.code = "MEMBERSHIP_DELETES_REQUIRE_CONFIRMATION";
    error.membershipDeletes = membershipDeletes;
    throw error;
  }
}

function maxPosition(memberships) {
  return memberships.reduce(
    (max, item) => Math.max(max, Number.isInteger(item.position) ? item.position : 0),
    0,
  );
}

function assertSafeTemporaryPosition(position) {
  if (!Number.isInteger(position) || position <= 0 || position > POSTGRES_INTEGER_MAX) {
    throw new Error("Temporary CollectionVocabulary position is outside PostgreSQL integer range.");
  }
}

export function buildMembershipSyncOperations(item) {
  const existingByVocabularyId = new Map(
    item.existingMemberships.map((membership) => [
      membership.vocabularyId,
      membership,
    ]),
  );
  const temporaryMoveIds = [
    ...item.membershipDeletes.map((membership) => membership.vocabularyId),
    ...item.membershipUpdates.map((membership) => membership.vocabularyId),
  ];
  const temporaryMoves = temporaryMoveIds
    .map((vocabularyId) => existingByVocabularyId.get(vocabularyId))
    .filter(Boolean);
  const temporaryOperationCount = temporaryMoves.length + item.membershipInserts.length;
  const tempBase =
    Math.max(
      maxPosition(item.existingMemberships),
      maxPosition(item.expected.membership),
    ) +
    item.existingMemberships.length +
    item.expected.membership.length +
    TEMP_POSITION_SAFETY_MARGIN;

  if (
    temporaryOperationCount > 0 &&
    tempBase + temporaryOperationCount > POSTGRES_INTEGER_MAX
  ) {
    throw new Error("CollectionVocabulary temporary positions would exceed PostgreSQL integer range.");
  }

  const operations = [];
  let tempOffset = 1;

  for (const membership of temporaryMoves) {
    const tempPosition = tempBase + tempOffset;
    assertSafeTemporaryPosition(tempPosition);
    operations.push({
      type: "move-existing-to-temp",
      vocabularyId: membership.vocabularyId,
      fromPosition: membership.position,
      position: tempPosition,
    });
    tempOffset += 1;
  }

  for (const membership of item.membershipDeletes) {
    operations.push({
      type: "delete-membership",
      vocabularyId: membership.vocabularyId,
      position: membership.position,
    });
  }

  for (const membership of item.membershipInserts) {
    const tempPosition = tempBase + tempOffset;
    assertSafeTemporaryPosition(tempPosition);
    operations.push({
      type: "insert-membership-at-temp",
      vocabularyId: membership.vocabularyId,
      finalPosition: membership.position,
      position: tempPosition,
    });
    tempOffset += 1;
  }

  for (const membership of item.expected.membership) {
    operations.push({
      type: "assign-final-position",
      vocabularyId: membership.vocabularyId,
      position: membership.position,
    });
  }

  return operations;
}

export async function applyMembershipSyncOperations(client, collectionId, operations) {
  for (const operation of operations) {
    if (operation.type === "move-existing-to-temp") {
      await client.query(
        `UPDATE collection_vocabularies
            SET position = $3
          WHERE collection_id = $1::uuid AND vocabulary_id = $2::uuid`,
        [collectionId, operation.vocabularyId, operation.position],
      );
    }
  }

  for (const operation of operations) {
    if (operation.type === "delete-membership") {
      await client.query(
        `DELETE FROM collection_vocabularies
          WHERE collection_id = $1::uuid AND vocabulary_id = $2::uuid`,
        [collectionId, operation.vocabularyId],
      );
    }
  }

  for (const operation of operations) {
    if (operation.type === "insert-membership-at-temp") {
      await client.query(
        `INSERT INTO collection_vocabularies
           (collection_id, vocabulary_id, position, added_at)
         VALUES ($1::uuid, $2::uuid, $3, NOW())`,
        [collectionId, operation.vocabularyId, operation.position],
      );
    }
  }

  for (const operation of operations) {
    if (operation.type === "assign-final-position") {
      await client.query(
        `UPDATE collection_vocabularies
            SET position = $3
          WHERE collection_id = $1::uuid AND vocabulary_id = $2::uuid`,
        [collectionId, operation.vocabularyId, operation.position],
      );
    }
  }
}

async function readDatabaseState(client) {
  const topicSlugs = OFFICIAL_COLLECTION_TEMPLATES.map(({ topicSlug }) => topicSlug);
  const collectionSlugs = OFFICIAL_COLLECTION_TEMPLATES.map(({ slug }) => slug);
  const topicsResult = await client.query(
    `SELECT id::text, name, slug, is_active AS "isActive"
       FROM topics
      WHERE slug = ANY($1::text[]) AND is_active = TRUE
      ORDER BY slug ASC`,
    [topicSlugs],
  );
  const vocabularyResult = await client.query(
    `SELECT v.id::text, v.word, t.slug AS "topicSlug"
       FROM vocabulary_topics vt
       JOIN vocabularies v ON v.id = vt.vocabulary_id
       JOIN topics t ON t.id = vt.topic_id
      WHERE t.slug = ANY($1::text[])
        AND t.is_active = TRUE
        AND v.source = 'SYSTEM'
        AND v.is_active = TRUE
      ORDER BY t.slug ASC, lower(v.word) ASC, v.id ASC`,
    [topicSlugs],
  );
  const collectionsResult = await client.query(
    `SELECT id::text, title, slug, description, source,
            owner_user_id::text AS "ownerUserId",
            visibility, kind, target_cefr_level AS "targetCefrLevel",
            is_active AS "isActive", published_at AS "publishedAt"
       FROM collections
      WHERE slug = ANY($1::text[])
      ORDER BY slug ASC`,
    [collectionSlugs],
  );
  const collectionIds = collectionsResult.rows.map((collection) => collection.id);
  const membershipsResult =
    collectionIds.length > 0
      ? await client.query(
          `SELECT collection_id::text AS "collectionId",
                  vocabulary_id::text AS "vocabularyId",
                  position
             FROM collection_vocabularies
            WHERE collection_id = ANY($1::uuid[])
            ORDER BY collection_id ASC, position ASC, vocabulary_id ASC`,
          [collectionIds],
        )
      : { rows: [] };

  const vocabularyByTopicSlug = new Map();
  for (const row of vocabularyResult.rows) {
    const rows = vocabularyByTopicSlug.get(row.topicSlug) ?? [];
    rows.push({ id: row.id, word: row.word });
    vocabularyByTopicSlug.set(row.topicSlug, rows);
  }

  const existingMembershipsByCollectionId = new Map();
  for (const row of membershipsResult.rows) {
    const rows = existingMembershipsByCollectionId.get(row.collectionId) ?? [];
    rows.push({
      vocabularyId: row.vocabularyId,
      position: row.position,
    });
    existingMembershipsByCollectionId.set(row.collectionId, rows);
  }

  return {
    topics: topicsResult.rows,
    vocabularyByTopicSlug,
    existingCollections: collectionsResult.rows,
    existingMembershipsByCollectionId,
  };
}

export async function runSystemCollectionDryRun(client) {
  await client.query("BEGIN READ ONLY");
  try {
    const state = await readDatabaseState(client);
    const plan = buildSystemCollectionBootstrapPlan(state);
    assertNoLearnerSideEffectPlan(plan);
    await client.query("ROLLBACK");
    return plan;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

export async function applySystemCollectionPlan(
  client,
  { allowMembershipDeletes = false } = {},
) {
  const preflightState = await readDatabaseState(client);
  const preflightPlan = buildSystemCollectionBootstrapPlan(preflightState);
  assertSystemCollectionApplyAllowed(preflightPlan, { allowMembershipDeletes });

  await client.query("BEGIN");
  try {
    await client.query(
      "LOCK TABLE collections, collection_vocabularies IN SHARE ROW EXCLUSIVE MODE",
    );
    const state = await readDatabaseState(client);
    const plan = buildSystemCollectionBootstrapPlan(state);
    assertSystemCollectionApplyAllowed(plan, { allowMembershipDeletes });
    const conflicts = plan.filter((item) => item.action === "conflict");
    if (conflicts.length > 0) {
      throw new Error("System Collection bootstrap stopped because conflicts require manual review.");
    }

    for (const item of plan) {
      if (item.action === "skip" || item.action === "unchanged") continue;

      const collectionId = item.existing?.id ?? item.expected.id;
      if (item.action === "create") {
        await client.query(
          `INSERT INTO collections
            (id, title, slug, description, source, visibility, kind,
             owner_user_id, target_cefr_level, is_active, published_at,
             created_at, updated_at)
           VALUES ($1::uuid, $2, $3, $4, 'SYSTEM', 'PUBLIC', 'TOPIC',
             NULL, NULL, TRUE, $5::timestamptz, NOW(), NOW())`,
          [
            collectionId,
            item.expected.title,
            item.expected.slug,
            item.expected.description,
            item.expected.publishedAt.toISOString(),
          ],
        );
      } else {
        await client.query(
          `UPDATE collections
              SET title = $2,
                  description = $3,
                  visibility = 'PUBLIC',
                  kind = 'TOPIC',
                  target_cefr_level = NULL,
                  is_active = TRUE,
                  published_at = COALESCE(published_at, $4::timestamptz),
                  updated_at = NOW()
            WHERE id = $1::uuid
              AND slug = $5
              AND source = 'SYSTEM'
              AND owner_user_id IS NULL`,
          [
            collectionId,
            item.expected.title,
            item.expected.description,
            item.expected.publishedAt.toISOString(),
            item.expected.slug,
          ],
        );
      }

      await applyMembershipSyncOperations(
        client,
        collectionId,
        buildMembershipSyncOperations(item),
      );
    }

    const finalState = await readDatabaseState(client);
    const finalPlan = buildSystemCollectionBootstrapPlan(finalState);
    const summary = summarizeSystemCollectionPlan(finalPlan);
    if (
      summary.create !== 0 ||
      summary.update !== 0 ||
      summary.conflict !== 0 ||
      summary.membershipInserts !== 0 ||
      summary.membershipUpdates !== 0 ||
      summary.membershipDeletes !== 0
    ) {
      throw new Error("System Collection bootstrap verification did not reach an idempotent state.");
    }

    await client.query("COMMIT");
    return { plan, finalPlan };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

function printPlan(plan, mode) {
  const summary = summarizeSystemCollectionPlan(plan);
  console.log(`System Collection bootstrap mode: ${mode}`);
  console.table(
    plan.map((item) => ({
      slug: item.expected.slug,
      title: item.expected.title,
      topic: item.expected.topicName ?? item.expected.topicSlug,
      action: item.action,
      reason: item.reason ?? "",
      vocabulary: item.expected.membership.length,
      inserts: item.membershipInserts.length,
      updates: item.membershipUpdates.length,
      deletes: item.membershipDeletes.length,
    })),
  );
  console.log(
    `Summary: ${summary.create} create, ${summary.update} update, ${summary.unchanged} unchanged, ${summary.skip} skipped, ${summary.conflict} conflicts.`,
  );
  console.log(
    `Membership sync: ${summary.membershipInserts} inserts, ${summary.membershipUpdates} position updates, ${summary.membershipDeletes} removals.`,
  );
  if (summary.zeroVocabulary > 0) {
    console.log(`${summary.zeroVocabulary} predefined Collection(s) have zero matched Vocabulary.`);
  }
  if (summary.problems > 0) {
    console.log(`${summary.problems} membership planning problem(s) require review.`);
  }
  if (summary.membershipDeletes > 0) {
    console.log(
      "Membership removals require --apply --allow-membership-deletes before destructive synchronization.",
    );
  }
}

async function main() {
  const args = process.argv.slice(2);
  const unknownArgs = args.filter(
    (arg) => arg !== "--apply" && arg !== "--allow-membership-deletes",
  );

  if (unknownArgs.length > 0) {
    console.error(
      "Usage: node scripts/bootstrap-system-collections.mjs [--apply] [--allow-membership-deletes]",
    );
    console.error("Optional destructive sync flag: --allow-membership-deletes");
    process.exitCode = 1;
    return;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is required to inspect or bootstrap System Collections.");
    process.exitCode = 1;
    return;
  }

  const pool = new Pool({ connectionString, max: 1 });
  let client;

  try {
    client = await pool.connect();
    const dryRunPlan = await runSystemCollectionDryRun(client);
    printPlan(dryRunPlan, args.includes("--apply") ? "apply preview" : "dry-run");

    if (!args.includes("--apply")) {
      console.log("No database changes were made.");
      return;
    }

    const summary = summarizeSystemCollectionPlan(dryRunPlan);
    if (summary.conflict > 0) {
      console.error("Apply stopped. Resolve every reported conflict first.");
      process.exitCode = 1;
      return;
    }
    if (summary.membershipDeletes > 0 && !args.includes("--allow-membership-deletes")) {
      console.error("Bootstrap apply blocked:");
      console.error(`${summary.membershipDeletes} membership deletion(s) planned.`);
      console.error("Review dry-run output and rerun with");
      console.error("--apply --allow-membership-deletes");
      console.error("only if destructive synchronization is intended.");
      process.exitCode = 1;
      return;
    }

    const applied = await applySystemCollectionPlan(client, {
      allowMembershipDeletes: args.includes("--allow-membership-deletes"),
    });
    printPlan(applied.finalPlan, "apply result");
    console.log("System Collection bootstrap completed atomically.");
  } catch {
    console.error(
      "System Collection bootstrap could not complete. No connection details or database internals were logged.",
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
