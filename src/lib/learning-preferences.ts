export const CEFR_LEVEL_OPTIONS = [
  {
    value: "A1",
    label: "Mới bắt đầu",
    description: "Tôi có thể hiểu và dùng các từ quen thuộc hằng ngày cùng những cụm từ đơn giản.",
  },
  {
    value: "A2",
    label: "Sơ cấp",
    description: "Tôi có thể giao tiếp trong các tình huống đơn giản, quen thuộc và mô tả nhu cầu cơ bản.",
  },
  {
    value: "B1",
    label: "Trung cấp",
    description: "Tôi có thể xử lý các tình huống quen thuộc và trình bày trải nghiệm hoặc kế hoạch.",
  },
  {
    value: "B2",
    label: "Trung cấp cao",
    description: "Tôi có thể thảo luận nhiều chủ đề bằng ngôn ngữ rõ ràng và chi tiết.",
  },
  {
    value: "C1",
    label: "Cao cấp",
    description: "Tôi có thể sử dụng tiếng Anh linh hoạt trong học tập, công việc và giao tiếp xã hội.",
  },
  {
    value: "C2",
    label: "Thành thạo",
    description: "Tôi có thể hiểu và diễn đạt hầu hết mọi nội dung một cách chính xác và tinh tế.",
  },
] as const;

export const DAILY_GOAL_OPTIONS = [5, 10, 15, 20] as const;
export const MIN_INTERESTED_TOPICS = 1;

export type CefrLevelValue = (typeof CEFR_LEVEL_OPTIONS)[number]["value"];
export type DailyGoalValue = (typeof DAILY_GOAL_OPTIONS)[number];
export type LearningPreferenceField =
  | "currentCefrLevel"
  | "dailyVocabGoal"
  | "topicIds";
export type LearningPreferenceFieldErrors = Partial<
  Record<LearningPreferenceField, string>
>;

export type LearningPreferencesInput = {
  currentCefrLevel: CefrLevelValue;
  dailyVocabGoal: DailyGoalValue;
  topicIds: string[];
};

export type LearningPreferencesValidationResult =
  | { success: true; data: LearningPreferencesInput }
  | {
      success: false;
      fieldErrors: LearningPreferenceFieldErrors;
      message?: string;
    };

const LEARNING_PREFERENCE_FIELDS = new Set<LearningPreferenceField>([
  "currentCefrLevel",
  "dailyVocabGoal",
  "topicIds",
]);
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

export function validateLearningPreferencesInput(
  input: unknown,
): LearningPreferencesValidationResult {
  const fieldErrors: LearningPreferenceFieldErrors = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      success: false,
      fieldErrors: {
        currentCefrLevel: "Chọn trình độ tiếng Anh hiện tại của bạn.",
        dailyVocabGoal: "Chọn mục tiêu từ vựng hằng ngày.",
        topicIds: "Chọn ít nhất một chủ đề.",
      },
    };
  }

  const candidate = input as Record<string, unknown>;
  const hasUnsupportedFields = Object.keys(candidate).some(
    (field) => !LEARNING_PREFERENCE_FIELDS.has(field as LearningPreferenceField),
  );

  if (hasUnsupportedFields) {
    return {
      success: false,
      fieldErrors,
      message: "Yêu cầu chứa dữ liệu không được hỗ trợ. Vui lòng tải lại trang và thử lại.",
    };
  }

  const currentCefrLevel = candidate.currentCefrLevel;
  const dailyVocabGoal = candidate.dailyVocabGoal;
  const submittedTopicIds = candidate.topicIds;

  if (!isCefrLevel(currentCefrLevel)) {
    fieldErrors.currentCefrLevel = "Chọn trình độ tiếng Anh hợp lệ từ A1 đến C2.";
  }

  if (!isDailyGoal(dailyVocabGoal)) {
    fieldErrors.dailyVocabGoal = "Chọn 5, 10, 15 hoặc 20 từ mỗi ngày.";
  }

  const topicIds = Array.isArray(submittedTopicIds)
    ? [...new Set(submittedTopicIds)]
    : [];

  if (
    !Array.isArray(submittedTopicIds) ||
    topicIds.length < MIN_INTERESTED_TOPICS ||
    topicIds.some((topicId) => typeof topicId !== "string" || !UUID_PATTERN.test(topicId))
  ) {
    fieldErrors.topicIds = "Chọn ít nhất một chủ đề đang khả dụng.";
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

export function hasEverySubmittedTopicActive(
  submittedTopicIds: readonly string[],
  activeTopicIds: readonly string[],
) {
  const activeTopicSet = new Set(activeTopicIds);

  return (
    activeTopicSet.size === submittedTopicIds.length &&
    submittedTopicIds.every((topicId) => activeTopicSet.has(topicId))
  );
}

export function buildLearningPreferenceMutation(
  userId: string,
  input: LearningPreferencesInput,
) {
  const preference = {
    currentCefrLevel: input.currentCefrLevel,
    dailyVocabGoal: input.dailyVocabGoal,
  };

  return {
    preference: {
      where: { userId },
      create: { userId, ...preference },
      update: preference,
    },
    topicDelete: { where: { userId } },
    topicCreate: {
      data: input.topicIds.map((topicId) => ({ userId, topicId })),
      skipDuplicates: true as const,
    },
  };
}

// Retain the established Onboarding API while sharing one validation source.
export type OnboardingField = LearningPreferenceField;
export type OnboardingFieldErrors = LearningPreferenceFieldErrors;
export type OnboardingInput = LearningPreferencesInput;
export type OnboardingValidationResult = LearningPreferencesValidationResult;
export const validateOnboardingInput = validateLearningPreferencesInput;
