import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import {
  BoltIcon,
  BookOpenIcon,
  FlameIcon,
  PencilIcon,
  ShieldCheckIcon,
  TargetIcon,
} from "@/components/icons";
import { ProfileAvatar } from "@/components/profile/profile-avatar";
import {
  calculateCurrentStreak,
  DEFAULT_PROFILE_TIME_ZONE,
} from "@/lib/profile-metrics";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

export const metadata: Metadata = {
  title: "Trang cá nhân",
  description: "Xem hồ sơ học viên và tổng quan học tập trên VocaForge.",
};

const numberFormatter = new Intl.NumberFormat("vi-VN");

export default async function ProfilePage() {
  const { session, user } = await getSessionUser();

  if (!session) {
    redirect("/login?next=/profile");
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

  const [preference, interestedTopics, totalLearned, totalXp, streakDates] =
    await Promise.all([
      prisma.userLearningPreference.findUnique({
        where: { userId: user.id },
        select: {
          currentCefrLevel: true,
          dailyVocabGoal: true,
          timezone: true,
        },
      }),
      prisma.userInterestedTopic.findMany({
        where: {
          userId: user.id,
          topic: { isActive: true },
        },
        orderBy: { topic: { name: "asc" } },
        select: {
          topic: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.userVocabulary.count({
        where: {
          userId: user.id,
          status: { in: ["LEARNING", "REVIEWING", "MASTERED"] },
        },
      }),
      prisma.xpTransaction.aggregate({
        where: { userId: user.id },
        _sum: { amount: true },
      }),
      prisma.userDailyStat.findMany({
        where: {
          userId: user.id,
          dailyGoalCompleted: true,
        },
        orderBy: { activityDate: "desc" },
        select: { activityDate: true },
      }),
    ]);

  const currentStreak = calculateCurrentStreak(
    streakDates.map(({ activityDate }) => activityDate),
    new Date(),
    preference?.timezone ?? DEFAULT_PROFILE_TIME_ZONE,
  );
  const xp = totalXp._sum.amount ?? 0;
  const hasLearningActivity = totalLearned !== 0 || currentStreak !== 0 || xp !== 0;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <section className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-center sm:justify-between sm:pb-10">
          <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
            <ProfileAvatar name={user.name} image={user.image} />
            <div className="min-w-0">
              <p className="font-heading text-sm font-semibold text-primary">
                Hồ sơ học viên
              </p>
              <h1 className="mt-2 break-words text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
                {user.name}
              </h1>
              <p className="mt-2 break-all leading-6 text-foreground-muted">
                {user.email}
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-success-foreground">
                <span className="grid size-6 place-items-center rounded-[var(--radius-full)] bg-success-soft">
                  <ShieldCheckIcon className="size-4" />
                </span>
                Email đã xác minh
              </p>
            </div>
          </div>

          <Link
            href="/settings/profile"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
          >
            <PencilIcon className="size-5" />
            Chỉnh sửa hồ sơ
          </Link>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start">
          <section
            aria-labelledby="learning-summary-heading"
            className="lg:col-span-8"
          >
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
                <BookOpenIcon className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-primary">Kết quả học tập</p>
                <h2
                  id="learning-summary-heading"
                  className="font-heading text-2xl font-semibold text-foreground"
                >
                  Tổng quan học tập
                </h2>
              </div>
            </div>

            <dl className="mt-6 grid overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface sm:grid-cols-3">
              <Metric
                icon={<BookOpenIcon className="size-5" />}
                label="Tổng từ đã học"
                value={numberFormatter.format(totalLearned)}
                context="Các từ đang học, đang ôn và đã thành thạo"
              />
              <Metric
                icon={<FlameIcon className="size-5" />}
                label="Chuỗi ngày hiện tại"
                value={numberFormatter.format(currentStreak)}
                suffix="ngày"
                context="Số ngày liên tiếp hoàn thành mục tiêu"
              />
              <Metric
                icon={<BoltIcon className="size-5" />}
                label="Tổng XP"
                value={numberFormatter.format(xp)}
                context="Tổng điểm XP đã được ghi nhận"
              />
            </dl>

            {!hasLearningActivity ? (
              <div className="mt-4 rounded-[var(--radius-md)] border border-border bg-surface-subtle px-5 py-4">
                <p className="font-semibold text-foreground">Chưa có hoạt động học tập</p>
                <p className="mt-1 text-sm leading-6 text-foreground-muted">
                  Các số liệu sẽ được cập nhật từ hoạt động học thực tế sau khi bạn bắt
                  đầu học. Việc xem trang này không tạo hoạt động mới.
                </p>
              </div>
            ) : null}
          </section>

          <aside
            aria-labelledby="preferences-heading"
            className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6 lg:col-span-4"
          >
            <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
              <TargetIcon className="size-5" />
            </div>
            <h2
              id="preferences-heading"
              className="mt-5 font-heading text-xl font-semibold text-foreground"
            >
              Lựa chọn học tập
            </h2>
            <dl className="mt-5 divide-y divide-border">
              <div className="flex items-center justify-between gap-4 py-4 first:pt-0">
                <dt className="text-sm font-semibold text-foreground-muted">
                  Trình độ hiện tại
                </dt>
                <dd className="rounded-[var(--radius-xs)] border border-primary/30 bg-primary-soft px-2.5 py-1 font-heading text-sm font-bold text-primary">
                  {preference?.currentCefrLevel ?? "Chưa thiết lập"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-4 last:pb-0">
                <dt className="text-sm font-semibold text-foreground-muted">
                  Mục tiêu hằng ngày
                </dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {preference ? `${preference.dailyVocabGoal} từ` : "Chưa thiết lập"}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-border pt-5">
              <h3 className="text-sm font-semibold text-foreground-muted">
                Chủ đề quan tâm
              </h3>
              {interestedTopics.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {interestedTopics.map(({ topic }) => (
                    <li
                      key={topic.id}
                      className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground"
                    >
                      {topic.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm leading-6 text-foreground-muted">
                  Hiện không có chủ đề quan tâm nào đang hoạt động.
                </p>
              )}
            </div>

            <Link
              href="/settings/learning"
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border-strong bg-surface px-4 text-sm font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle"
            >
              <TargetIcon className="size-4" />
              Chỉnh sửa lựa chọn học tập
            </Link>
          </aside>
        </div>

        <section
          aria-labelledby="account-actions-heading"
          className="mt-8 border-t border-border pt-8"
        >
          <h2
            id="account-actions-heading"
            className="font-heading text-xl font-semibold text-foreground"
          >
            Cài đặt tài khoản
          </h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/settings/profile"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border-strong bg-surface px-4 text-sm font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle"
            >
              <PencilIcon className="size-4" />
              Sửa tên hiển thị
            </Link>
            <Link
              href="/settings/security"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border-strong bg-surface px-4 text-sm font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle"
            >
              <ShieldCheckIcon className="size-4" />
              Đổi mật khẩu
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
            >
              Quay lại trang học tập
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  suffix,
  context,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  suffix?: string;
  context: string;
}) {
  return (
    <div className="border-b border-border p-5 last:border-b-0 sm:border-b-0 sm:border-r sm:p-6 sm:last:border-r-0">
      <dt className="flex items-center gap-2 text-sm font-semibold text-foreground-muted">
        <span className="text-primary">{icon}</span>
        {label}
      </dt>
      <dd className="mt-4">
        <span className="font-heading text-3xl font-bold tabular-nums text-foreground">
          {value}
        </span>
        {suffix ? (
          <span className="ml-2 text-sm font-semibold text-foreground-muted">
            {suffix}
          </span>
        ) : null}
        <span className="mt-2 block text-sm leading-5 text-foreground-muted">
          {context}
        </span>
      </dd>
    </div>
  );
}
