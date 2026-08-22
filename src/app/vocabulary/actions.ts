"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  buildUserVocabularyCreateManyMutation,
  isVocabularyEligibleForLearningList,
  validateAddVocabularyToLearningInput,
} from "@/lib/learning-list";
import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";
import { VOCABULARY_CATALOG_PATH } from "@/lib/vocabulary-catalog";

class AddVocabularyToLearningError extends Error {
  constructor(
    readonly code:
      | "ACCOUNT_UNAVAILABLE"
      | "EMAIL_UNVERIFIED"
      | "ONBOARDING_INCOMPLETE"
      | "VOCABULARY_UNAVAILABLE",
  ) {
    super(code);
  }
}

export async function addVocabularyToLearningList(
  formData: FormData,
): Promise<void> {
  const { session, user } = await getSessionUser();
  const initialRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: VOCABULARY_CATALOG_PATH,
  });

  if (initialRedirect) {
    redirect(initialRedirect);
  }

  if (!user) {
    redirect(`/login?next=${VOCABULARY_CATALOG_PATH}`);
  }

  const validation = validateAddVocabularyToLearningInput({
    vocabularyId: formData.get("vocabularyId"),
  });

  if (!validation.success) {
    return;
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const currentUser = await transaction.user.findUnique({
        where: { id: user.id },
        select: {
          status: true,
          emailVerified: true,
          onboardingCompletedAt: true,
        },
      });

      if (!currentUser || currentUser.status !== "ACTIVE") {
        throw new AddVocabularyToLearningError("ACCOUNT_UNAVAILABLE");
      }

      if (!currentUser.emailVerified) {
        throw new AddVocabularyToLearningError("EMAIL_UNVERIFIED");
      }

      if (!currentUser.onboardingCompletedAt) {
        throw new AddVocabularyToLearningError("ONBOARDING_INCOMPLETE");
      }

      const vocabulary = await transaction.vocabulary.findUnique({
        where: { id: validation.data.vocabularyId },
        select: {
          id: true,
          isActive: true,
          source: true,
        },
      });

      if (!isVocabularyEligibleForLearningList(vocabulary)) {
        throw new AddVocabularyToLearningError("VOCABULARY_UNAVAILABLE");
      }

      await transaction.userVocabulary.createMany(
        buildUserVocabularyCreateManyMutation({
          authenticatedUserId: user.id,
          vocabularyId: validation.data.vocabularyId,
        }),
      );
    });

    revalidatePath(VOCABULARY_CATALOG_PATH);
  } catch (error: unknown) {
    if (error instanceof AddVocabularyToLearningError) {
      if (error.code === "ACCOUNT_UNAVAILABLE") {
        redirect("/login?error=account-unavailable");
      }

      if (error.code === "EMAIL_UNVERIFIED") {
        redirect("/verify-email");
      }

      if (error.code === "ONBOARDING_INCOMPLETE") {
        redirect("/onboarding");
      }

      return;
    }

    console.error("Vocabulary could not be added to the learning list.");
  }
}
