import type { VocabularySource } from "@/generated/prisma/client";

export type AddVocabularyToLearningInput = {
  vocabularyId?: unknown;
};

export type AddVocabularyToLearningValidationResult =
  | { success: true; data: { vocabularyId: string } }
  | { success: false; message: string };

export type LearningListVocabularyRecord = {
  id: string;
  isActive: boolean;
  source: VocabularySource;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateAddVocabularyToLearningInput(
  input: AddVocabularyToLearningInput,
): AddVocabularyToLearningValidationResult {
  const vocabularyId = input.vocabularyId;

  if (typeof vocabularyId !== "string" || !UUID_PATTERN.test(vocabularyId)) {
    return {
      success: false,
      message:
        "Từ vựng không hợp lệ hoặc không còn khả dụng. Vui lòng tải lại danh mục.",
    };
  }

  return { success: true, data: { vocabularyId } };
}

export function isVocabularyEligibleForLearningList(
  vocabulary: LearningListVocabularyRecord | null,
) {
  return Boolean(
    vocabulary && vocabulary.isActive && vocabulary.source === "SYSTEM",
  );
}

export function buildUserVocabularyCreateManyMutation({
  authenticatedUserId,
  vocabularyId,
}: {
  authenticatedUserId: string;
  vocabularyId: string;
}) {
  return {
    data: [{ userId: authenticatedUserId, vocabularyId }],
    skipDuplicates: true as const,
  };
}

export function getAddVocabularyToLearningResult(createCount: number) {
  return createCount > 0
    ? ({
        success: true,
        state: "added",
        message: "Đã thêm từ này vào danh sách học.",
      } as const)
    : ({
        success: true,
        state: "already-added",
        message: "Từ này đã có trong danh sách học của bạn.",
      } as const);
}
