export const CEFR_LEVEL_OPTIONS = [
  {
    value: "A1",
    label: "Beginner",
    description: "I can understand and use familiar everyday words and simple phrases.",
  },
  {
    value: "A2",
    label: "Elementary",
    description: "I can communicate in simple, routine situations and describe basic needs.",
  },
  {
    value: "B1",
    label: "Intermediate",
    description: "I can handle familiar situations and explain experiences or plans.",
  },
  {
    value: "B2",
    label: "Upper Intermediate",
    description: "I can discuss a wide range of topics with clear, detailed language.",
  },
  {
    value: "C1",
    label: "Advanced",
    description: "I can use English flexibly for academic, professional, and social purposes.",
  },
  {
    value: "C2",
    label: "Proficient",
    description: "I can understand and express almost everything with precision and nuance.",
  },
] as const;

export const DAILY_GOAL_OPTIONS = [5, 10, 15, 20] as const;

export type CefrLevelValue = (typeof CEFR_LEVEL_OPTIONS)[number]["value"];
export type DailyGoalValue = (typeof DAILY_GOAL_OPTIONS)[number];
export type OnboardingField = "currentCefrLevel" | "dailyVocabGoal" | "topicIds";
export type OnboardingFieldErrors = Partial<Record<OnboardingField, string>>;

export type OnboardingInput = {
  currentCefrLevel: CefrLevelValue;
  dailyVocabGoal: DailyGoalValue;
  topicIds: string[];
};

export type OnboardingValidationResult =
  | { success: true; data: OnboardingInput }
  | { success: false; fieldErrors: OnboardingFieldErrors };

const CEFR_LEVELS = new Set<string>(
  CEFR_LEVEL_OPTIONS.map((option) => option.value),
);
const DAILY_GOALS = new Set<number>(DAILY_GOAL_OPTIONS);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isCefrLevel(value: unknown): value is CefrLevelValue {
  return typeof value === "string" && CEFR_LEVELS.has(value);
}

export function isDailyGoal(value: unknown): value is DailyGoalValue {
  return typeof value === "number" && DAILY_GOALS.has(value);
}

export function validateOnboardingInput(
  input: unknown,
): OnboardingValidationResult {
  const fieldErrors: OnboardingFieldErrors = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      success: false,
      fieldErrors: {
        currentCefrLevel: "Choose your current English level.",
        dailyVocabGoal: "Choose a daily vocabulary goal.",
        topicIds: "Choose at least one topic.",
      },
    };
  }

  const candidate = input as Record<string, unknown>;
  const currentCefrLevel = candidate.currentCefrLevel;
  const dailyVocabGoal = candidate.dailyVocabGoal;
  const submittedTopicIds = candidate.topicIds;

  if (!isCefrLevel(currentCefrLevel)) {
    fieldErrors.currentCefrLevel = "Choose a valid English level from A1 to C2.";
  }

  if (!isDailyGoal(dailyVocabGoal)) {
    fieldErrors.dailyVocabGoal = "Choose 5, 10, 15, or 20 words per day.";
  }

  const topicIds = Array.isArray(submittedTopicIds)
    ? [...new Set(submittedTopicIds)]
    : [];

  if (
    !Array.isArray(submittedTopicIds) ||
    topicIds.length === 0 ||
    topicIds.some((topicId) => typeof topicId !== "string" || !UUID_PATTERN.test(topicId))
  ) {
    fieldErrors.topicIds = "Choose at least one available topic.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  return {
    success: true,
    data: {
      currentCefrLevel: currentCefrLevel as CefrLevelValue,
      dailyVocabGoal: dailyVocabGoal as DailyGoalValue,
      topicIds: topicIds as string[],
    },
  };
}
