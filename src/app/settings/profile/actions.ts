"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { validateDisplayName } from "@/lib/auth-validation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

type UpdateProfileResult =
  | { success: true; name: string }
  | { success: false; message: string; fieldError?: string };

const PROFILE_SETTINGS_PATH = "/settings/profile";

export async function updateProfileName(input: unknown): Promise<UpdateProfileResult> {
  const { session, user } = await getSessionUser();

  if (!session) {
    redirect(`/login?next=${PROFILE_SETTINGS_PATH}`);
  }

  if (!user || user.status !== "ACTIVE") {
    redirect("/login?error=account-unavailable");
  }

  if (!user.emailVerified) {
    redirect("/verify-email");
  }

  if (!user.onboardingCompletedAt) {
    redirect("/onboarding");
  }

  const validation = validateDisplayName(
    input && typeof input === "object" && !Array.isArray(input) && "name" in input
      ? input.name
      : undefined,
  );

  if (!validation.success) {
    return {
      success: false,
      message: "Review your display name and try again.",
      fieldError: validation.error,
    };
  }

  if (validation.name === user.name) {
    return { success: true, name: validation.name };
  }

  let updateCount: number;

  try {
    const result = await prisma.user.updateMany({
      where: {
        id: user.id,
        status: "ACTIVE",
        emailVerified: true,
        onboardingCompletedAt: { not: null },
      },
      data: { name: validation.name },
    });
    updateCount = result.count;
  } catch {
    console.error("Profile name could not be updated.");
    return {
      success: false,
      message: "We could not update your profile right now. Please try again.",
    };
  }

  if (updateCount === 0) {
    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        status: true,
        emailVerified: true,
        onboardingCompletedAt: true,
      },
    });

    if (!currentUser || currentUser.status !== "ACTIVE") {
      redirect("/login?error=account-unavailable");
    }

    if (!currentUser.emailVerified) {
      redirect("/verify-email");
    }

    if (!currentUser.onboardingCompletedAt) {
      redirect("/onboarding");
    }

    return {
      success: false,
      message: "We could not update your profile right now. Please try again.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath(PROFILE_SETTINGS_PATH);

  return { success: true, name: validation.name };
}
