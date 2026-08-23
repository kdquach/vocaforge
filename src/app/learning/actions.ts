"use server";

import { redirect } from "next/navigation";

import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { LEARNING_LIST_PATH } from "@/lib/user-learning-vocabulary";
import { getSessionUser } from "@/lib/server-auth";
import { startOrResumeDailyLearningSession } from "@/lib/daily-learning-session-server";

export async function startDailyLearningSession() {
  const { session, user } = await getSessionUser();
  const accessRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: LEARNING_LIST_PATH,
  });

  if (accessRedirect) {
    redirect(accessRedirect);
  }

  if (!user) {
    redirect(`/login?next=${LEARNING_LIST_PATH}`);
  }

  const result = await startOrResumeDailyLearningSession(user.id);

  redirect(result.href);
}
