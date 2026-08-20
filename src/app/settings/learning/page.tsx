import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { TargetIcon } from "@/components/icons";
import { LearningPreferencesForm } from "@/components/profile/learning-preferences-form";
import {
  isCefrLevel,
  isDailyGoal,
} from "@/lib/learning-preferences";
import {
  getProtectedLearnerRedirect,
  LEARNING_SETTINGS_PATH,
} from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

export const metadata: Metadata = {
  title: "Cài đặt học tập",
  description: "Cập nhật trình độ CEFR, mục tiêu từ vựng hằng ngày và chủ đề quan tâm.",
};

export default async function LearningSettingsPage() {
  const { session, user } = await getSessionUser();
  const accessRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: LEARNING_SETTINGS_PATH,
  });

  if (accessRedirect) {
    redirect(accessRedirect);
  }

  if (!user) {
    redirect(`/login?next=${LEARNING_SETTINGS_PATH}`);
  }

  const [topics, preference, interestedTopics] = await Promise.all([
    prisma.topic.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
      },
    }),
    prisma.userLearningPreference.findUnique({
      where: { userId: user.id },
      select: {
        currentCefrLevel: true,
        dailyVocabGoal: true,
      },
    }),
    prisma.userInterestedTopic.findMany({
      where: {
        userId: user.id,
        topic: { isActive: true },
      },
      select: { topicId: true },
    }),
  ]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <section className="border-b border-border pb-8 sm:pb-10">
          <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
            <TargetIcon className="size-5" />
          </div>
          <p className="mt-5 font-heading text-sm font-semibold text-primary">
            Lựa chọn học tập
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
            Cài đặt học tập
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
            Điều chỉnh trình độ hiện tại, mục tiêu mỗi ngày và các chủ đề bạn muốn ưu
            tiên trong quá trình học từ vựng.
          </p>
        </section>

        <section className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-8 lg:p-10">
          <LearningPreferencesForm
            topics={topics}
            initialCefrLevel={
              isCefrLevel(preference?.currentCefrLevel)
                ? preference.currentCefrLevel
                : null
            }
            initialDailyGoal={
              isDailyGoal(preference?.dailyVocabGoal)
                ? preference.dailyVocabGoal
                : null
            }
            initialTopicIds={interestedTopics.map(({ topicId }) => topicId)}
          />
        </section>
      </main>
    </div>
  );
}
