"use server";

import { redirect } from "next/navigation";

import {
  buildDailyLearningSessionHref,
  validateLearningItemCompletionInput,
} from "@/lib/daily-learning-session";
import { completeDailyLearningSessionItem } from "@/lib/daily-learning-session-server";
import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { getSessionUser } from "@/lib/server-auth";
import { LEARNING_LIST_PATH } from "@/lib/user-learning-vocabulary";

export async function completeLearningSessionItem(formData: FormData) {
  const validation = validateLearningItemCompletionInput({
    sessionId: formData.get("sessionId"),
    itemId: formData.get("itemId"),
  });

  if (!validation.success) {
    redirect(LEARNING_LIST_PATH);
  }

  const sessionHref = buildDailyLearningSessionHref(
    validation.data.sessionId,
  ) as `/${string}`;
  const { session, user } = await getSessionUser();
  const accessRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: sessionHref,
  });

  if (accessRedirect) {
    redirect(accessRedirect);
  }

  if (!user) {
    redirect(`/login?next=${sessionHref}`);
  }

  const result = await completeDailyLearningSessionItem({
    authenticatedUserId: user.id,
    sessionId: validation.data.sessionId,
    itemId: validation.data.itemId,
  });

  if (result.type === "not-found") {
    redirect(LEARNING_LIST_PATH);
  }

  redirect(sessionHref);
}
