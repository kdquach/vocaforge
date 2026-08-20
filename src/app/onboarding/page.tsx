import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { LogoutButton } from "@/components/logout-button";
import { isCefrLevel, isDailyGoal } from "@/lib/onboarding";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

export const metadata: Metadata = {
  title: "Thiết lập việc học",
  description: "Chọn trình độ tiếng Anh, mục tiêu hằng ngày và chủ đề từ vựng yêu thích.",
};

export default async function OnboardingPage() {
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
    redirect("/dashboard");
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

  const initialCefrLevel = isCefrLevel(preference?.currentCefrLevel)
    ? preference.currentCefrLevel
    : null;
  const initialDailyGoal = isDailyGoal(preference?.dailyVocabGoal)
    ? preference.dailyVocabGoal
    : null;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4 px-4 py-4 sm:items-center sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="Trang chủ VocaForge"
            className="rounded-[var(--radius-md)]"
          >
            <BrandMark />
          </Link>
          <LogoutButton />
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <div className="mx-auto max-w-5xl">
          <div className="max-w-3xl">
            <p className="font-heading text-sm font-semibold text-primary">
              Thiết lập không gian học tập
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
              Điều chỉnh VocaForge theo mục tiêu của bạn
            </h1>
            <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
              Hãy cho chúng tôi biết trình độ hiện tại và nội dung bạn muốn học. Bạn có
              thể xem lại mọi lựa chọn trước khi lưu.
            </p>
          </div>

          <div className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-8 lg:p-10">
            <OnboardingWizard
              topics={topics}
              initialCefrLevel={initialCefrLevel}
              initialDailyGoal={initialDailyGoal}
              initialTopicIds={interestedTopics.map(({ topicId }) => topicId)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
