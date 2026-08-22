import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { BookOpenIcon, SearchIcon, VolumeIcon } from "@/components/icons";
import { AddVocabularySubmitButton } from "@/components/vocabulary/add-vocabulary-submit-button";
import { addVocabularyToLearningList } from "@/app/vocabulary/actions";
import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";
import {
  buildVocabularyDetailHref,
} from "@/lib/vocabulary-detail";
import {
  VOCABULARY_CATALOG_PATH,
  VOCABULARY_CEFR_LEVELS,
  buildVocabularyCatalogHref,
  buildVocabularyCatalogWhere,
  getActiveTopicOptions,
  mapVocabularyCatalogItems,
  resolveVocabularyCatalogFilters,
  vocabularyCatalogSelect,
  type VocabularyCatalogFilters,
  type VocabularyCatalogQueryInput,
} from "@/lib/vocabulary-catalog";

export const metadata: Metadata = {
  title: "Kho từ vựng",
  description:
    "Duyệt và tìm kiếm kho từ vựng tiếng Anh hệ thống theo chủ đề trên VocaForge.",
};

type VocabularyPageProps = {
  searchParams?: Promise<VocabularyCatalogQueryInput>;
};

const numberFormatter = new Intl.NumberFormat("vi-VN");

export default async function VocabularyPage({
  searchParams,
}: VocabularyPageProps) {
  const { session, user } = await getSessionUser();
  const accessRedirect = getProtectedLearnerRedirect({
    hasSession: Boolean(session),
    user,
    nextPath: VOCABULARY_CATALOG_PATH,
  });

  if (accessRedirect) {
    redirect(accessRedirect);
  }

  if (!user) {
    redirect(`/login?next=${VOCABULARY_CATALOG_PATH}`);
  }

  const query = (await searchParams) ?? {};
  const activeTopics = getActiveTopicOptions(
    await prisma.topic.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        isActive: true,
      },
    }),
  );
  const filters = resolveVocabularyCatalogFilters({ query, activeTopics });
  const vocabularyRows = await prisma.vocabulary.findMany({
    where: buildVocabularyCatalogWhere(filters),
    orderBy: [{ word: "asc" }, { partOfSpeech: "asc" }],
    select: vocabularyCatalogSelect,
  });
  const vocabularyItems = mapVocabularyCatalogItems(vocabularyRows);
  const userVocabularyRows =
    vocabularyItems.length > 0
      ? await prisma.userVocabulary.findMany({
          where: {
            userId: user.id,
            vocabularyId: {
              in: vocabularyItems.map((item) => item.id),
            },
          },
          select: {
            vocabularyId: true,
          },
        })
      : [];
  const learningVocabularyIds = new Set(
    userVocabularyRows.map(({ vocabularyId }) => vocabularyId),
  );
  const hasFilters = Boolean(
    filters.searchQuery ||
      filters.selectedTopicSlug ||
      filters.selectedCefrLevel,
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <section className="border-b border-border pb-8 sm:pb-10">
          <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
            <BookOpenIcon className="size-5" />
          </div>
          <p className="mt-5 font-heading text-sm font-semibold text-primary">
            Khám phá từ vựng
          </p>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="break-words text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
                Kho từ vựng
              </h1>
              <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
                Duyệt các từ tiếng Anh đã được biên tập cho người học Việt Nam.
                Trang này chỉ đọc dữ liệu, chưa ghi tiến độ học tập.
              </p>
            </div>
            <p className="shrink-0 rounded-[var(--radius-md)] border border-border bg-surface px-4 py-3 text-sm font-semibold text-foreground-muted">
              <span className="font-heading text-2xl font-bold tabular-nums text-foreground">
                {numberFormatter.format(vocabularyItems.length)}
              </span>{" "}
              từ phù hợp
            </p>
          </div>
        </section>

        <section
          aria-labelledby="vocabulary-filters-heading"
          className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2
                id="vocabulary-filters-heading"
                className="font-heading text-xl font-semibold text-foreground"
              >
                Lọc danh mục
              </h2>
              <p className="mt-1 text-sm leading-6 text-foreground-muted">
                Chọn một chủ đề hoặc tìm theo từ tiếng Anh.
              </p>
            </div>

            <form
              action={VOCABULARY_CATALOG_PATH}
              className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-xl"
              role="search"
            >
              <label className="sr-only" htmlFor="vocabulary-search">
                Tìm từ tiếng Anh
              </label>
              {filters.selectedTopicSlug ? (
                <input
                  type="hidden"
                  name="topic"
                  value={filters.selectedTopicSlug}
                />
              ) : null}
              {filters.selectedCefrLevel ? (
                <input
                  type="hidden"
                  name="cefr"
                  value={filters.selectedCefrLevel}
                />
              ) : null}
              <input
                id="vocabulary-search"
                name="q"
                type="search"
                defaultValue={filters.searchQuery}
                placeholder="Tìm theo từ tiếng Anh"
                className="min-h-12 min-w-0 flex-1 rounded-[var(--radius-md)] border border-border-strong bg-surface px-4 text-base text-foreground shadow-[var(--shadow-xs)] outline-none transition-colors duration-[var(--motion-fast)] placeholder:text-foreground-disabled focus:border-primary"
              />
              <button
                type="submit"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
              >
                <SearchIcon className="size-5" />
                Tìm kiếm
              </button>
            </form>
          </div>

          <nav
            aria-label="Lọc từ vựng theo chủ đề"
            className="mt-5 flex gap-2 overflow-x-auto pb-1"
          >
            <TopicFilterLink
              href={buildVocabularyCatalogHref({
                searchQuery: filters.searchQuery,
                cefrLevel: filters.selectedCefrLevel,
              })}
              isSelected={!filters.selectedTopicSlug}
            >
              Tất cả
            </TopicFilterLink>
            {activeTopics.map((topic) => (
              <TopicFilterLink
                key={topic.id}
                href={buildVocabularyCatalogHref({
                  topicSlug: topic.slug,
                  searchQuery: filters.searchQuery,
                  cefrLevel: filters.selectedCefrLevel,
                })}
                isSelected={filters.selectedTopicSlug === topic.slug}
              >
                {topic.name}
              </TopicFilterLink>
            ))}
          </nav>

          <nav
            aria-label="Lọc từ vựng theo trình độ CEFR"
            className="mt-4 flex gap-2 overflow-x-auto pb-1"
          >
            <TopicFilterLink
              href={buildVocabularyCatalogHref({
                topicSlug: filters.selectedTopicSlug,
                searchQuery: filters.searchQuery,
              })}
              isSelected={!filters.selectedCefrLevel}
            >
              Tất cả trình độ
            </TopicFilterLink>
            {VOCABULARY_CEFR_LEVELS.map((cefrLevel) => (
              <TopicFilterLink
                key={cefrLevel}
                href={buildVocabularyCatalogHref({
                  topicSlug: filters.selectedTopicSlug,
                  searchQuery: filters.searchQuery,
                  cefrLevel,
                })}
                isSelected={filters.selectedCefrLevel === cefrLevel}
              >
                {cefrLevel}
              </TopicFilterLink>
            ))}
          </nav>
        </section>

        <section className="mt-8" aria-labelledby="vocabulary-results-heading">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="vocabulary-results-heading"
                className="font-heading text-2xl font-semibold text-foreground"
              >
                Danh sách từ
              </h2>
              <p className="mt-1 text-sm leading-6 text-foreground-muted">
                {getVocabularyResultsDescription(filters)}
              </p>
            </div>
            {hasFilters ? (
              <Link
                href={VOCABULARY_CATALOG_PATH}
                className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
              >
                Xóa bộ lọc
              </Link>
            ) : null}
          </div>

          {vocabularyItems.length > 0 ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {vocabularyItems.map((item) => (
                <VocabularyCard
                  key={item.id}
                  item={item}
                  isInLearningList={learningVocabularyIds.has(item.id)}
                />
              ))}
            </ul>
          ) : hasFilters ? (
            <NoResultsState />
          ) : (
            <EmptyCatalogState />
          )}
        </section>
      </main>
    </div>
  );
}

function TopicFilterLink({
  href,
  isSelected,
  children,
}: {
  href: string;
  isSelected: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={isSelected ? "page" : undefined}
      className={
        isSelected
          ? "inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-full)] border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground"
          : "inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-full)] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
      }
    >
      {children}
    </Link>
  );
}

function getVocabularyResultsDescription(filters: VocabularyCatalogFilters) {
  const parts: string[] = [];

  if (filters.selectedTopic) {
    parts.push(`chủ đề ${filters.selectedTopic.name}`);
  } else {
    parts.push("tất cả chủ đề đang hoạt động");
  }

  if (filters.selectedCefrLevel) {
    parts.push(`trình độ ${filters.selectedCefrLevel}`);
  }

  return `Đang xem ${parts.join(", ")}.`;
}

function VocabularyCard({
  item,
  isInLearningList,
}: {
  item: ReturnType<typeof mapVocabularyCatalogItems>[number];
  isInLearningList: boolean;
}) {
  return (
    <li className="flex min-h-64 flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-heading text-2xl font-bold leading-8 text-foreground">
            <Link
              href={buildVocabularyDetailHref(item.id)}
              className="rounded-[var(--radius-sm)] transition-colors duration-[var(--motion-fast)] hover:text-primary"
            >
              {item.word}
            </Link>
          </h3>
          {item.ipa ? (
            <p className="mt-1 font-mono text-sm text-foreground-muted">
              {item.ipa}
            </p>
          ) : null}
        </div>
        {item.cefrLevel ? (
          <span className="shrink-0 rounded-[var(--radius-xs)] border border-primary/30 bg-primary-soft px-2.5 py-1 font-heading text-sm font-bold text-primary">
            {item.cefrLevel}
          </span>
        ) : null}
      </div>

      <p className="mt-4 text-lg font-semibold leading-7 text-foreground">
        {item.meaningVi || "Chưa có nghĩa tiếng Việt"}
      </p>

      {item.definitionEn ? (
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-foreground-muted">
          {item.definitionEn}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground">
          {item.partOfSpeechLabel}
        </span>
        {item.topics.map((topic) => (
          <span
            key={topic.id}
            className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground-muted"
          >
            {topic.name}
          </span>
        ))}
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-5">
        <Link
          href={buildVocabularyDetailHref(item.id)}
          className="inline-flex min-h-11 items-center justify-center self-start rounded-[var(--radius-md)] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
        >
          Xem chi tiết
        </Link>

        {isInLearningList ? (
          <p className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-[var(--radius-md)] border border-success-strong/30 bg-success-soft px-4 text-sm font-semibold text-success-foreground">
            <BookOpenIcon className="size-4" />
            Đang học
          </p>
        ) : (
          <form action={addVocabularyToLearningList} className="self-start">
            <input type="hidden" name="vocabularyId" value={item.id} />
            <AddVocabularySubmitButton />
          </form>
        )}

        {item.audioUrl ? (
        <a
          href={item.audioUrl}
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-[var(--radius-md)] px-3 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
        >
          <VolumeIcon className="size-4" />
          Nghe phát âm
        </a>
      ) : (
        <p className="text-sm text-foreground-muted">
          Chưa có âm thanh phát âm.
        </p>
        )}
      </div>
    </li>
  );
}

function NoResultsState() {
  return (
    <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8">
      <p className="font-heading text-xl font-semibold text-foreground">
        Không tìm thấy từ phù hợp
      </p>
      <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
        Thử bỏ bớt bộ lọc, đổi chủ đề hoặc nhập một từ tiếng Anh ngắn hơn.
      </p>
    </div>
  );
}

function EmptyCatalogState() {
  return (
    <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8">
      <p className="font-heading text-xl font-semibold text-foreground">
        Kho từ vựng chưa có dữ liệu khả dụng
      </p>
      <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
        Chỉ các từ hệ thống đang hoạt động mới được hiển thị tại đây. Không có
        tiến độ học tập nào được tạo từ trạng thái trống này.
      </p>
    </div>
  );
}
