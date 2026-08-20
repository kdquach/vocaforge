"use server";

import { redirect } from "next/navigation";

import { validateOnboardingInput } from "@/lib/onboarding";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

type CompleteOnboardingResult =
  | { success: true }
  | {
      success: false;
      message: string;
      fieldErrors?: Partial<
        Record<"currentCefrLevel" | "dailyVocabGoal" | "topicIds", string>
      >;
    };

class OnboardingTransactionError extends Error {
  constructor(
    readonly code: "ACCOUNT_UNAVAILABLE" | "EMAIL_UNVERIFIED" | "TOPICS_UNAVAILABLE",
  ) {
    super(code);
  }
}

export async function completeOnboarding(
  input: unknown,
): Promise<CompleteOnboardingResult> {
  const { session, user } = await getSessionUser();

  if (!session) {
    redirect("/login?next=/onboarding");
  }

  if (!user || user.status !== "ACTIVE") {
    redirect("/login?error=account-unavailable");
  }

  if (!user.emailVerified) {
    redirect("/verify-email");
  }

  if (user.onboardingCompletedAt) {
    return { success: true };
  }

  const validation = validateOnboardingInput(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Hãy kiểm tra các lựa chọn được đánh dấu trước khi tiếp tục.",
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
        throw new OnboardingTransactionError("ACCOUNT_UNAVAILABLE");
      }

      if (!currentUser.emailVerified) {
        throw new OnboardingTransactionError("EMAIL_UNVERIFIED");
      }

      if (currentUser.onboardingCompletedAt) {
        return;
      }

      const activeTopics = await transaction.topic.findMany({
        where: {
          id: { in: validation.data.topicIds },
          isActive: true,
        },
        select: { id: true },
      });

      if (activeTopics.length !== validation.data.topicIds.length) {
        throw new OnboardingTransactionError("TOPICS_UNAVAILABLE");
      }

      await transaction.userLearningPreference.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          currentCefrLevel: validation.data.currentCefrLevel,
          dailyVocabGoal: validation.data.dailyVocabGoal,
        },
        update: {
          currentCefrLevel: validation.data.currentCefrLevel,
          dailyVocabGoal: validation.data.dailyVocabGoal,
        },
      });

      await transaction.userInterestedTopic.deleteMany({
        where: { userId: user.id },
      });

      await transaction.userInterestedTopic.createMany({
        data: validation.data.topicIds.map((topicId) => ({
          userId: user.id,
          topicId,
        })),
        skipDuplicates: true,
      });

      await transaction.user.update({
        where: { id: user.id },
        data: { onboardingCompletedAt: new Date() },
      });
    });

    return { success: true };
  } catch (error: unknown) {
    if (error instanceof OnboardingTransactionError) {
      if (error.code === "ACCOUNT_UNAVAILABLE") {
        redirect("/login?error=account-unavailable");
      }

      if (error.code === "EMAIL_UNVERIFIED") {
        redirect("/verify-email");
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

    console.error("Onboarding preferences could not be saved.");
    return {
      success: false,
      message: "Hiện chưa thể lưu lựa chọn của bạn. Vui lòng thử lại.",
    };
  }
}
