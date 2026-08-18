import "dotenv/config";

import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

import pg from "pg";

const { Pool } = pg;

export const INITIAL_TOPICS = Object.freeze([
  Object.freeze({ name: "Education", slug: "education" }),
  Object.freeze({ name: "Environment", slug: "environment" }),
  Object.freeze({ name: "Technology", slug: "technology" }),
  Object.freeze({ name: "Health", slug: "health" }),
  Object.freeze({ name: "Work", slug: "work" }),
  Object.freeze({ name: "Society", slug: "society" }),
]);

export function buildTopicBootstrapPlan(existingTopics, catalog = INITIAL_TOPICS) {
  return catalog.map((topic) => {
    const matchingTopics = existingTopics.filter(
      (existingTopic) =>
        existingTopic.name === topic.name || existingTopic.slug === topic.slug,
    );
    const exactMatch = matchingTopics.find(
      (existingTopic) =>
        existingTopic.name === topic.name && existingTopic.slug === topic.slug,
    );

    if (exactMatch) {
      return {
        ...topic,
        action: exactMatch.isActive ? "unchanged" : "inactive",
      };
    }

    if (matchingTopics.length > 0) {
      return {
        ...topic,
        action: "conflict",
      };
    }

    return {
      ...topic,
      action: "create",
    };
  });
}

function summarizePlan(plan) {
  return plan.reduce(
    (summary, item) => {
      summary[item.action] += 1;
      return summary;
    },
    { unchanged: 0, inactive: 0, create: 0, conflict: 0 },
  );
}

function printPlan(plan, mode) {
  const summary = summarizePlan(plan);

  console.log(`Topic bootstrap mode: ${mode}`);
  console.table(
    plan.map(({ name, slug, action }) => ({ name, slug, action })),
  );
  console.log(
    `Summary: ${summary.unchanged} unchanged, ${summary.inactive} inactive, ${summary.create} to create, ${summary.conflict} conflicts.`,
  );

  if (summary.inactive > 0) {
    console.log(
      "Inactive Topics are preserved and will not be reactivated automatically.",
    );
  }
}

async function findCatalogTopics(client, { lock = false } = {}) {
  const names = INITIAL_TOPICS.map(({ name }) => name);
  const slugs = INITIAL_TOPICS.map(({ slug }) => slug);
  const lockClause = lock ? " FOR UPDATE" : "";
  const result = await client.query(
    `SELECT name, slug, is_active AS "isActive"
       FROM topics
      WHERE name = ANY($1::text[]) OR slug = ANY($2::text[])${lockClause}`,
    [names, slugs],
  );

  return result.rows;
}

async function applyPlan(client) {
  await client.query("BEGIN");

  try {
    const currentTopics = await findCatalogTopics(client, { lock: true });
    const plan = buildTopicBootstrapPlan(currentTopics);
    const conflicts = plan.filter(({ action }) => action === "conflict");

    if (conflicts.length > 0) {
      throw new Error(
        "A Topic already uses one of the approved names or slugs with a different mapping.",
      );
    }

    for (const topic of plan.filter(({ action }) => action === "create")) {
      await client.query(
        `INSERT INTO topics
          (id, name, slug, description, image_url, is_active, created_by_user_id, created_at, updated_at)
         VALUES ($1::uuid, $2, $3, NULL, NULL, TRUE, NULL, NOW(), NOW())
         ON CONFLICT DO NOTHING`,
        [randomUUID(), topic.name, topic.slug],
      );
    }

    const finalTopics = await findCatalogTopics(client, { lock: true });
    const finalPlan = buildTopicBootstrapPlan(finalTopics);

    if (
      finalPlan.some(
        ({ action }) => action === "create" || action === "conflict",
      )
    ) {
      throw new Error("The approved Topic catalog could not be applied atomically.");
    }

    await client.query("COMMIT");
    return finalPlan;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const unknownArgs = args.filter((arg) => arg !== "--apply");

  if (unknownArgs.length > 0) {
    console.error("Usage: npm run topics:bootstrap [-- --apply]");
    process.exitCode = 1;
    return;
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.error("DATABASE_URL is required to inspect or bootstrap Topics.");
    process.exitCode = 1;
    return;
  }

  const shouldApply = args.includes("--apply");
  const pool = new Pool({ connectionString, max: 1 });
  let client;

  try {
    client = await pool.connect();

    if (!shouldApply) {
      const existingTopics = await findCatalogTopics(client);
      printPlan(buildTopicBootstrapPlan(existingTopics), "dry-run");
      console.log("No database changes were made.");
      return;
    }

    const initialTopics = await findCatalogTopics(client);
    const initialPlan = buildTopicBootstrapPlan(initialTopics);
    printPlan(initialPlan, "apply preview");

    if (initialPlan.some(({ action }) => action === "conflict")) {
      console.error("Apply stopped. Resolve Topic name/slug conflicts first.");
      process.exitCode = 1;
      return;
    }

    const finalPlan = await applyPlan(client);
    const createdCount = initialPlan.filter(
      ({ action }) => action === "create",
    ).length;

    printPlan(finalPlan, "apply result");
    console.log(`Topic bootstrap completed. ${createdCount} Topics were created.`);
  } catch {
    console.error(
      "Topic bootstrap could not complete. No connection details or internal database errors were logged.",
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
