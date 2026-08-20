"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  buildLearningPreferenceMutation,
  hasEverySubmittedTopicActive,
  validateLearningPreferencesInput,
} from "@/lib/learning-preferences";
import {
  getProtectedLearnerRedirect,
  LEARNING_SETTINGS_PATH,
} from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

type UpdateLearningPreferencesResult =
  | { success: true }
  | {
      success: false;
      message: string;
      fieldErrors?: Partial<
        Record<"currentCefrLevel" | "dailyVocabGoal" | "topicIds", string>
      >;
    };

class LearningPreferencesTransactionError extends Error {
  constructor(
    readonly code:
      | "ACCOUNT_UNAVAILABLE"
      | "EMAIL_UNVERIFIED"
      | "ONBOARDING_INCOMPLETE"
      | "TOPICS_UNAVAILABLE",
  ) {
    super(code);
  }
}

export async function updateLearningPreferences(
  input: unknown,
): Promise<UpdateLearningPreferencesResult> {
  const { session, user } = await getSessionUser();
  const initialRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: LEARNING_SETTINGS_PATH,
  });

  if (initialRedirect) {
    redirect(initialRedirect);
  }

  // The access helper guarantees a current active learner before persistence.
  if (!user) {
    redirect(`/login?next=${LEARNING_SETTINGS_PATH}`);
  }

  const validation = validateLearningPreferencesInput(input);

  if (!validation.success) {
    return {
      success: false,
      message:
        validation.message ??
        "Hãy kiểm tra các lựa chọn được đánh dấu trước khi lưu thay đổi.",
      fieldErrors: validation.fieldErrors,
    };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const currentUser = await transaction.user.findUnique({
        where: { id: user.id },
        select: {
          emailVerified: true,
          status: true,
          onboardingCompletedAt: true,
        },
      });

      if (!currentUser || currentUser.status !== "ACTIVE") {
        throw new LearningPreferencesTransactionError("ACCOUNT_UNAVAILABLE");
      }

      if (!currentUser.emailVerified) {
        throw new LearningPreferencesTransactionError("EMAIL_UNVERIFIED");
      }

      if (!currentUser.onboardingCompletedAt) {
        throw new LearningPreferencesTransactionError("ONBOARDING_INCOMPLETE");
      }

      const activeTopics = await transaction.topic.findMany({
        where: {
          id: { in: validation.data.topicIds },
          isActive: true,
        },
        select: { id: true },
      });

      if (
        !hasEverySubmittedTopicActive(
          validation.data.topicIds,
          activeTopics.map(({ id }) => id),
        )
      ) {
        throw new LearningPreferencesTransactionError("TOPICS_UNAVAILABLE");
      }

      const mutation = buildLearningPreferenceMutation(user.id, validation.data);

      await transaction.userLearningPreference.upsert(mutation.preference);
      await transaction.userInterestedTopic.deleteMany(mutation.topicDelete);
      await transaction.userInterestedTopic.createMany(mutation.topicCreate);
    });
  } catch (error: unknown) {
    if (error instanceof LearningPreferencesTransactionError) {
      if (error.code === "ACCOUNT_UNAVAILABLE") {
        redirect("/login?error=account-unavailable");
      }

      if (error.code === "EMAIL_UNVERIFIED") {
        redirect("/verify-email");
      }

      if (error.code === "ONBOARDING_INCOMPLETE") {
        redirect("/onboarding");
      }

      return {
        success: false,
        message:
          "Một hoặc nhiều chủ đề đã chọn không còn khả dụng. Hãy tải lại trang để nhận danh sách mới nhất rồi thử lại.",
        fieldErrors: {
          topicIds: "Chỉ chọn những chủ đề hiện đang khả dụng.",
        },
      };
    }

    console.error("Learning preferences could not be updated.");
    return {
      success: false,
      message: "Hiện chưa thể lưu cài đặt học tập. Vui lòng thử lại.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath(LEARNING_SETTINGS_PATH);

  return { success: true };
}
