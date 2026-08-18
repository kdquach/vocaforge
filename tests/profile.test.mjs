import assert from "node:assert/strict";
import test from "node:test";

import { validateDisplayName } from "../src/lib/auth-validation.ts";
import { calculateCurrentStreak } from "../src/lib/profile-metrics.ts";

function activityDate(dateKey) {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

test("display name validation trims a valid name", () => {
  assert.deepEqual(validateDisplayName("  Nguyen An  "), {
    success: true,
    name: "Nguyen An",
  });
});

test("display name validation rejects empty, short, long, and non-string values", () => {
  const invalidValues = ["", "   ", "A", "A".repeat(101), null, 42];

  for (const value of invalidValues) {
    assert.equal(validateDisplayName(value).success, false);
  }
});

test("current streak is zero without a completed recent day", () => {
  const now = new Date("2026-08-18T12:00:00.000Z");

  assert.equal(calculateCurrentStreak([], now, "UTC"), 0);
  assert.equal(
    calculateCurrentStreak([activityDate("2026-08-15")], now, "UTC"),
    0,
  );
});

test("current streak counts consecutive completed days through today", () => {
  const dates = ["2026-08-18", "2026-08-17", "2026-08-16", "2026-08-14"].map(
    activityDate,
  );

  assert.equal(
    calculateCurrentStreak(dates, new Date("2026-08-18T12:00:00.000Z"), "UTC"),
    3,
  );
});

test("current streak remains active through yesterday before today's goal is complete", () => {
  const dates = ["2026-08-17", "2026-08-16", "2026-08-15"].map(activityDate);

  assert.equal(
    calculateCurrentStreak(dates, new Date("2026-08-18T12:00:00.000Z"), "UTC"),
    3,
  );
});

test("current streak uses the learner timezone calendar day", () => {
  const dates = ["2026-08-18", "2026-08-17"].map(activityDate);
  const now = new Date("2026-08-18T18:00:00.000Z");

  assert.equal(calculateCurrentStreak(dates, now, "Asia/Ho_Chi_Minh"), 2);
});
