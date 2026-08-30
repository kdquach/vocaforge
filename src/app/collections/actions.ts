"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  COLLECTIONS_PATH,
  buildCollectionHref,
  buildPublicOfficialCollectionDetailWhere,
  buildUserCollectionMutationPlan,
  isCollectionJoinable,
  validateCollectionMembershipInput,
} from "@/lib/collections";
import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

class CollectionMembershipError extends Error {
  constructor(
    readonly code:
      | "ACCOUNT_UNAVAILABLE"
      | "EMAIL_UNVERIFIED"
      | "ONBOARDING_INCOMPLETE"
      | "COLLECTION_UNAVAILABLE",
  ) {
    super(code);
  }
}

export async function saveCollection(formData: FormData): Promise<void> {
  await updateCollectionMembership(formData, "SAVED");
}

export async function joinCollection(formData: FormData): Promise<void> {
  await updateCollectionMembership(formData, "ACTIVE");
}

async function updateCollectionMembership(
  formData: FormData,
  desiredStatus: "SAVED" | "ACTIVE",
) {
  const validation = validateCollectionMembershipInput({
    collectionId: formData.get("collectionId"),
    slug: formData.get("slug"),
  });

  if (!validation.success) {
    return;
  }

  const detailPath = buildCollectionHref(validation.data.slug);
  const { session, user } = await getSessionUser();
  const accessRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: detailPath,
  });

  if (accessRedirect) {
    redirect(accessRedirect);
  }

  if (!user) {
    redirect(`/login?next=${detailPath}`);
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const now = new Date();
      const currentUser = await transaction.user.findUnique({
        where: { id: user.id },
        select: {
          status: true,
          emailVerified: true,
          onboardingCompletedAt: true,
        },
      });

      if (!currentUser || currentUser.status !== "ACTIVE") {
        throw new CollectionMembershipError("ACCOUNT_UNAVAILABLE");
      }

      if (!currentUser.emailVerified) {
        throw new CollectionMembershipError("EMAIL_UNVERIFIED");
      }

      if (!currentUser.onboardingCompletedAt) {
        throw new CollectionMembershipError("ONBOARDING_INCOMPLETE");
      }

      const collection = await transaction.collection.findFirst({
        where: {
          ...buildPublicOfficialCollectionDetailWhere({
            slug: validation.data.slug,
            now,
          }),
          id: validation.data.collectionId,
        },
        select: {
          id: true,
          source: true,
          visibility: true,
          isActive: true,
          ownerUserId: true,
          publishedAt: true,
        },
      });

      if (!isCollectionJoinable(collection, now)) {
        throw new CollectionMembershipError("COLLECTION_UNAVAILABLE");
      }

      const existing = await transaction.userCollection.findUnique({
        where: {
          userId_collectionId: {
            userId: user.id,
            collectionId: validation.data.collectionId,
          },
        },
        select: {
          status: true,
          joinedAt: true,
          completedAt: true,
        },
      });

      const plan = buildUserCollectionMutationPlan({
        authenticatedUserId: user.id,
        collectionId: validation.data.collectionId,
        desiredStatus,
        existing,
        now,
      });

      if (plan.action === "create") {
        await transaction.userCollection.create({ data: plan.data });
      } else if (plan.action === "update") {
        await transaction.userCollection.update({
          where: plan.where,
          data: plan.data,
        });
      }
    });

    revalidatePath(COLLECTIONS_PATH);
    revalidatePath(detailPath);
  } catch (error: unknown) {
    if (error instanceof CollectionMembershipError) {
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

    console.error("Collection membership could not be updated.");
  }
}
