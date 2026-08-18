import assert from "node:assert/strict";
import test from "node:test";

import {
  INITIAL_TOPICS,
  buildTopicBootstrapPlan,
} from "./bootstrap-topics.mjs";

test("plans all approved Topics for creation when the database is empty", () => {
  const plan = buildTopicBootstrapPlan([]);

  assert.equal(plan.length, INITIAL_TOPICS.length);
  assert.ok(plan.every(({ action }) => action === "create"));
});

test("treats an exact active catalog as idempotent", () => {
  const existingTopics = INITIAL_TOPICS.map((topic) => ({
    ...topic,
    isActive: true,
  }));
  const plan = buildTopicBootstrapPlan(existingTopics);

  assert.ok(plan.every(({ action }) => action === "unchanged"));
});

test("preserves inactive Topics without reactivating them", () => {
  const [firstTopic] = INITIAL_TOPICS;
  const plan = buildTopicBootstrapPlan([
    { ...firstTopic, isActive: false },
  ]);

  assert.equal(plan[0].action, "inactive");
});

test("detects a matching slug with a conflicting name", () => {
  const [firstTopic] = INITIAL_TOPICS;
  const plan = buildTopicBootstrapPlan([
    {
      name: "Different name",
      slug: firstTopic.slug,
      isActive: true,
    },
  ]);

  assert.equal(plan[0].action, "conflict");
});

test("detects a matching name with a conflicting slug", () => {
  const [firstTopic] = INITIAL_TOPICS;
  const plan = buildTopicBootstrapPlan([
    {
      name: firstTopic.name,
      slug: "different-slug",
      isActive: true,
    },
  ]);

  assert.equal(plan[0].action, "conflict");
});
