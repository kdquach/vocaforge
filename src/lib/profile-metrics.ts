export const DEFAULT_PROFILE_TIME_ZONE = "Asia/Ho_Chi_Minh";

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

function getCalendarDateKey(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Unable to resolve a calendar date.");
  }

  return `${year}-${month}-${day}`;
}

function getSafeCalendarDateKey(date: Date, timeZone: string) {
  try {
    return getCalendarDateKey(date, timeZone);
  } catch {
    return getCalendarDateKey(date, DEFAULT_PROFILE_TIME_ZONE);
  }
}

function dateKeyToOrdinal(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_IN_MILLISECONDS);
}

function ordinalToDateKey(ordinal: number) {
  return new Date(ordinal * DAY_IN_MILLISECONDS).toISOString().slice(0, 10);
}

export function calculateCurrentStreak(
  completedActivityDates: readonly Date[],
  now = new Date(),
  timeZone = DEFAULT_PROFILE_TIME_ZONE,
) {
  const completedDateKeys = new Set(
    completedActivityDates
      .filter((date) => !Number.isNaN(date.getTime()))
      .map((date) => date.toISOString().slice(0, 10)),
  );

  if (completedDateKeys.size === 0) {
    return 0;
  }

  const todayOrdinal = dateKeyToOrdinal(
    getSafeCalendarDateKey(now, timeZone),
  );
  const yesterdayOrdinal = todayOrdinal - 1;
  let cursor = completedDateKeys.has(ordinalToDateKey(todayOrdinal))
    ? todayOrdinal
    : completedDateKeys.has(ordinalToDateKey(yesterdayOrdinal))
      ? yesterdayOrdinal
      : null;

  if (cursor === null) {
    return 0;
  }

  let streak = 0;

  while (completedDateKeys.has(ordinalToDateKey(cursor))) {
    streak += 1;
    cursor -= 1;
  }

  return streak;
}
