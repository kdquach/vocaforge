import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { BookOpenIcon, CheckIcon, VolumeIcon } from "@/components/icons";
import { CompleteLearningItemButton } from "@/components/learning/complete-learning-item-button";
import {
  buildLearningSessionViewWhere,
  isValidLearningSessionId,
  learningSessionViewSelect,
  mapLearningSessionView,
} from "@/lib/daily-learning-session";
import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";
import { LEARNING_LIST_PATH } from "@/lib/user-learning-vocabulary";
import { VOCABULARY_CATALOG_PATH } from "@/lib/vocabulary-catalog";
import { buildVocabularyDetailHref } from "@/lib/vocabulary-detail";

import { completeLearningSessionItem } from "./actions";

export const metadata: Metadata = {
  title: "Phiên học hôm nay",
  description:
    "Học từng từ mới đã lưu trong phiên học hằng ngày của VocaForge.",
};

type DailyLearningSessionPageProps = {
  params: Promise<{ id: string }>;
};

export default async function DailyLearningSessionPage({
  params,
}: DailyLearningSessionPageProps) {
  const { id } = await params;
  const { session, user } = await getSessionUser();
  const nextPath = `/learning/session/${id}` as const;
  const accessRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath,
  });

  if (accessRedirect) {
    redirect(accessRedirect);
  }

  if (!user) {
    redirect(`/login?next=${nextPath}`);
  }

  if (!isValidLearningSessionId(id)) {
    notFound();
  }

  const sessionRow = await prisma.learningSession.findFirst({
    where: buildLearningSessionViewWhere({
      authenticatedUserId: user.id,
      sessionId: id,
    }),
    select: learningSessionViewSelect,
  });

  if (!sessionRow) {
    notFound();
  }

  const learningSession = mapLearningSessionView(sessionRow);
  const currentItem = learningSession.currentItem;
  const currentPosition = currentItem
    ? learningSession.completedItemCount + 1
    : learningSession.totalItemCount;
  const progressPercent =
    learningSession.totalItemCount > 0
      ? Math.round(
          (learningSession.completedItemCount /
            learningSession.totalItemCount) *
            100,
        )
      : 100;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <nav
          aria-label="Điều hướng phiên học"
          className="flex flex-wrap gap-2"
        >
          <Link
            href={LEARNING_LIST_PATH}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
          >
            Về danh sách học
          </Link>
          <Link
            href={VOCABULARY_CATALOG_PATH}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
          >
            Mở kho từ vựng
          </Link>
        </nav>

        <section className="mt-6 rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)] sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
                <BookOpenIcon className="size-5" />
              </div>
              <p className="mt-5 font-heading text-sm font-semibold text-primary">
                Phiên học hôm nay
              </p>
              <h1 className="mt-2 font-heading text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
                Học từ mới trong danh sách của bạn
              </h1>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-4 sm:min-w-48">
              <p className="text-sm font-semibold text-foreground-muted">
                Tiến độ
              </p>
              <p className="mt-1 font-heading text-3xl font-bold text-foreground">
                {learningSession.completedItemCount}/
                {learningSession.totalItemCount}
              </p>
              <div
                className="mt-3 h-2 overflow-hidden rounded-[var(--radius-full)] bg-border"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-[var(--radius-full)] bg-primary"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {currentItem ? (
          <article className="mt-8 rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)] sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-heading text-sm font-semibold text-primary">
                  Từ {currentPosition} trong {learningSession.totalItemCount}
                </p>
                <h2 className="mt-2 break-words font-heading text-4xl font-bold leading-[3rem] tracking-[-0.04em] text-foreground sm:text-5xl sm:leading-[3.75rem]">
                  {currentItem.word}
                </h2>
                {currentItem.ipa ? (
                  <p className="mt-3 font-mono text-base text-foreground-muted">
                    {currentItem.ipa}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {currentItem.cefrLevel ? (
                  <span className="rounded-[var(--radius-xs)] border border-primary/30 bg-primary-soft px-3 py-1.5 font-heading text-sm font-bold text-primary">
                    {currentItem.cefrLevel}
                  </span>
                ) : null}
                <span className="rounded-[var(--radius-xs)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground">
                  {currentItem.partOfSpeechLabel}
                </span>
              </div>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <section className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-5">
                <h3 className="font-heading text-xl font-semibold text-foreground">
                  Nghĩa chính
                </h3>
                <p className="mt-3 text-xl font-semibold leading-8 text-foreground">
                  {currentItem.primaryMeaningVi || "Chưa có nghĩa tiếng Việt"}
                </p>
                {currentItem.primaryDefinitionEn ? (
                  <p className="mt-4 leading-7 text-foreground-muted">
                    {currentItem.primaryDefinitionEn}
                  </p>
                ) : null}
              </section>

              <aside className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
                <h3 className="font-heading text-xl font-semibold text-foreground">
                  Phát âm
                </h3>
                {currentItem.audioUrl ? (
                  <a
                    href={currentItem.audioUrl}
                    className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] px-3 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
                  >
                    <VolumeIcon className="size-4" />
                    Nghe phát âm
                  </a>
                ) : (
                  <p className="mt-3 text-sm leading-6 text-foreground-muted">
                    Chưa có âm thanh phát âm cho từ này.
                  </p>
                )}
              </aside>
            </div>

            <section className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
              <h3 className="font-heading text-xl font-semibold text-foreground">
                Ví dụ
              </h3>
              {currentItem.examples.length > 0 ? (
                <ul className="mt-4 space-y-4">
                  {currentItem.examples.map((example) => (
                    <li
                      key={example.id}
                      className="rounded-[var(--radius-md)] border border-border bg-surface-subtle p-4"
                    >
                      <p className="font-semibold leading-7 text-foreground">
                        {example.sentenceEn}
                      </p>
                      {example.translationVi ? (
                        <p className="mt-2 text-sm leading-6 text-foreground-muted">
                          {example.translationVi}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 leading-7 text-foreground-muted">
                  Chưa có câu ví dụ trong dữ liệu.
                </p>
              )}
            </section>

            <section className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
              <h3 className="font-heading text-xl font-semibold text-foreground">
                Chủ đề
              </h3>
              {currentItem.topics.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {currentItem.topics.map((topic) => (
                    <span
                      key={topic.id}
                      className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground-muted"
                    >
                      {topic.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 leading-7 text-foreground-muted">
                  Chưa có chủ đề đang hoạt động cho từ này.
                </p>
              )}
            </section>

            <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href={buildVocabularyDetailHref(currentItem.vocabularyId)}
                className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface px-5 text-base font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
              >
                Xem chi tiết từ
              </Link>
              <form action={completeLearningSessionItem}>
                <input type="hidden" name="sessionId" value={learningSession.id} />
                <input type="hidden" name="itemId" value={currentItem.id} />
                <CompleteLearningItemButton
                  isFinalItem={learningSession.remainingItemCount <= 1}
                />
              </form>
            </div>
          </article>
        ) : (
          <section className="mt-8 rounded-[var(--radius-xl)] border border-success-strong/30 bg-success-soft p-6 text-success-foreground shadow-[var(--shadow-xs)] sm:p-8">
            <div className="grid size-12 place-items-center rounded-[var(--radius-md)] bg-surface text-success-foreground">
              <CheckIcon className="size-6" />
            </div>
            <p className="mt-5 font-heading text-2xl font-semibold">
              Bạn đã hoàn tất phiên học hôm nay
            </p>
            <p className="mt-3 max-w-2xl leading-7">
              Các từ trong phiên này đã được ghi nhận theo đúng tiến độ. XP, ôn
              tập SRS và quiz sẽ được triển khai ở các mốc sau.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href={LEARNING_LIST_PATH}
                className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
              >
                Về danh sách học
              </Link>
              <Link
                href={VOCABULARY_CATALOG_PATH}
                className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface px-5 text-base font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
              >
                Mở kho từ vựng
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
