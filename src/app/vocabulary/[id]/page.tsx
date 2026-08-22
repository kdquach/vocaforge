import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { VolumeIcon } from "@/components/icons";
import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";
import {
  LEARNING_LIST_PATH,
} from "@/lib/user-learning-vocabulary";
import {
  VOCABULARY_DETAIL_PATH,
  buildVocabularyDetailWhere,
  isValidVocabularyId,
  mapVocabularyDetailItem,
  vocabularyDetailSelect,
} from "@/lib/vocabulary-detail";
import { VOCABULARY_CATALOG_PATH } from "@/lib/vocabulary-catalog";

export const metadata: Metadata = {
  title: "Chi tiết từ vựng",
  description: "Xem thông tin chi tiết của một từ vựng trong VocaForge.",
};

type VocabularyDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function VocabularyDetailPage({
  params,
}: VocabularyDetailPageProps) {
  const { id } = await params;
  const { session, user } = await getSessionUser();
  const accessRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: `${VOCABULARY_DETAIL_PATH}/${id}`,
  });

  if (accessRedirect) {
    redirect(accessRedirect);
  }

  if (!user) {
    redirect(`/login?next=${VOCABULARY_DETAIL_PATH}/${id}`);
  }

  if (!isValidVocabularyId(id)) {
    notFound();
  }

  const vocabulary = await prisma.vocabulary.findFirst({
    where: buildVocabularyDetailWhere(id),
    select: {
      ...vocabularyDetailSelect,
      userVocabularies: {
        where: { userId: user.id },
        select: {
          userId: true,
          status: true,
        },
      },
    },
  });

  if (!vocabulary) {
    notFound();
  }

  const detail = mapVocabularyDetailItem({
    row: vocabulary,
    authenticatedUserId: user.id,
  });

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <nav
          aria-label="Điều hướng chi tiết từ vựng"
          className="flex flex-wrap gap-2"
        >
          <Link
            href={VOCABULARY_CATALOG_PATH}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
          >
            Về kho từ vựng
          </Link>
          <Link
            href={LEARNING_LIST_PATH}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
          >
            Về danh sách học
          </Link>
        </nav>

        <section className="mt-6 rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-xs)] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="font-heading text-sm font-semibold text-primary">
                Chi tiết từ vựng
              </p>
              <h1 className="mt-2 break-words font-heading text-4xl font-bold leading-[3rem] tracking-[-0.04em] text-foreground sm:text-5xl sm:leading-[3.75rem]">
                {detail.word}
              </h1>
              {detail.ipa ? (
                <p className="mt-3 font-mono text-base text-foreground-muted">
                  {detail.ipa}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {detail.cefrLevel ? (
                <span className="rounded-[var(--radius-xs)] border border-primary/30 bg-primary-soft px-3 py-1.5 font-heading text-sm font-bold text-primary">
                  {detail.cefrLevel}
                </span>
              ) : null}
              <span className="rounded-[var(--radius-xs)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground">
                {detail.partOfSpeechLabel}
              </span>
              {detail.learnerStatusLabel ? (
                <span className="rounded-[var(--radius-xs)] border border-success-strong/30 bg-success-soft px-3 py-1.5 text-sm font-semibold text-success-foreground">
                  {detail.learnerStatusLabel}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-5">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Nghĩa tiếng Việt
              </h2>
              <p className="mt-3 text-xl font-semibold leading-8 text-foreground">
                {detail.primaryMeaningVi || "Chưa có nghĩa tiếng Việt"}
              </p>
              {detail.primaryDefinitionEn ? (
                <p className="mt-4 leading-7 text-foreground-muted">
                  {detail.primaryDefinitionEn}
                </p>
              ) : null}
            </div>

            <aside className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Trạng thái học
              </h2>
              <p className="mt-3 leading-7 text-foreground-muted">
                {detail.learnerStatusLabel
                  ? `Bạn đã lưu từ này với trạng thái ${detail.learnerStatusLabel}.`
                  : "Từ này chưa có trong danh sách học của bạn."}
              </p>
              {detail.audioUrl ? (
                <a
                  href={detail.audioUrl}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] px-3 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
                >
                  <VolumeIcon className="size-4" />
                  Nghe phát âm
                </a>
              ) : (
                <p className="mt-5 text-sm text-foreground-muted">
                  Chưa có âm thanh phát âm.
                </p>
              )}
            </aside>
          </div>
        </section>

        <section className="mt-8 grid gap-5 lg:grid-cols-2">
          <DetailPanel title="Các nghĩa trong dữ liệu">
            {detail.senses.length > 0 ? (
              <ol className="space-y-4">
                {detail.senses.map((sense) => (
                  <li
                    key={sense.id}
                    className="rounded-[var(--radius-md)] border border-border bg-surface-subtle p-4"
                  >
                    <p className="font-semibold text-foreground">
                      {sense.meaningVi}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-foreground-muted">
                      {sense.definitionEn}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="leading-7 text-foreground-muted">
                Chưa có nghĩa chi tiết trong dữ liệu.
              </p>
            )}
          </DetailPanel>

          <DetailPanel title="Ví dụ">
            {detail.examples.length > 0 ? (
              <ul className="space-y-4">
                {detail.examples.map((example) => (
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
              <p className="leading-7 text-foreground-muted">
                Chưa có câu ví dụ trong dữ liệu.
              </p>
            )}
          </DetailPanel>
        </section>

        <section className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <h2 className="font-heading text-xl font-semibold text-foreground">
            Chủ đề
          </h2>
          {detail.topics.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {detail.topics.map((topic) => (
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
      </main>
    </div>
  );
}

function DetailPanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)]">
      <h2 className="font-heading text-xl font-semibold text-foreground">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
