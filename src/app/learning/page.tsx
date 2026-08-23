import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { LearningStatus } from "@/generated/prisma/client";

import { AppHeader } from "@/components/app-header";
import { BookOpenIcon, SearchIcon } from "@/components/icons";
import { StartDailyLearningButton } from "@/components/learning/start-daily-learning-button";
import {
  DAILY_LEARNING_EMPTY_PARAM,
  DAILY_LEARNING_EMPTY_VALUE,
} from "@/lib/daily-learning-session";
import { getProtectedLearnerRedirect } from "@/lib/learner-access";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";
import { VOCABULARY_CATALOG_PATH } from "@/lib/vocabulary-catalog";
import { buildVocabularyDetailHref } from "@/lib/vocabulary-detail";
import {
  LEARNING_LIST_PATH,
  USER_LEARNING_STATUS_FILTERS,
  buildUserLearningVocabularyHref,
  buildUserLearningVocabularyWhere,
  getLearningStatusLabel,
  mapUserLearningVocabularyItems,
  resolveUserLearningVocabularySearch,
  resolveUserLearningVocabularyStatus,
  userLearningVocabularySelect,
  type UserLearningVocabularyItem,
  type UserLearningVocabularyQueryInput,
} from "@/lib/user-learning-vocabulary";

import { startDailyLearningSession } from "./actions";

export const metadata: Metadata = {
  title: "Danh sách học",
  description:
    "Xem các từ vựng tiếng Anh bạn đã thêm vào danh sách học trên VocaForge.",
};

type LearningPageProps = {
  searchParams?: Promise<UserLearningVocabularyQueryInput>;
};

const numberFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export default async function LearningPage({ searchParams }: LearningPageProps) {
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

  const query = (await searchParams) ?? {};
  const searchQuery = resolveUserLearningVocabularySearch(query);
  const selectedStatus = resolveUserLearningVocabularyStatus(query);
  const shouldShowNoDailyVocabularyState =
    query[DAILY_LEARNING_EMPTY_PARAM] === DAILY_LEARNING_EMPTY_VALUE;
  const rows = await prisma.userVocabulary.findMany({
    where: buildUserLearningVocabularyWhere({
      authenticatedUserId: user.id,
      searchQuery,
      selectedStatus,
    }),
    orderBy: [{ createdAt: "desc" }, { vocabulary: { word: "asc" } }],
    select: userLearningVocabularySelect,
  });
  const learningItems = mapUserLearningVocabularyItems(rows);
  const hasFilters = Boolean(searchQuery || selectedStatus);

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
            Danh sách học
          </p>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="break-words text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
                Từ vựng của bạn
              </h1>
              <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
                Đây là các từ bạn đã lưu để học. Trang này chỉ hiển thị trạng
                thái hiện tại, chưa tạo phiên học, XP hay lịch ôn tập mới.
              </p>
            </div>
            <p className="shrink-0 rounded-[var(--radius-md)] border border-border bg-surface px-4 py-3 text-sm font-semibold text-foreground-muted">
              <span className="font-heading text-2xl font-bold tabular-nums text-foreground">
                {numberFormatter.format(learningItems.length)}
              </span>{" "}
              từ đang hiển thị
            </p>
          </div>
        </section>

        <section
          aria-labelledby="daily-learning-heading"
          className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)] sm:p-6"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2
                id="daily-learning-heading"
                className="font-heading text-2xl font-semibold text-foreground"
              >
                Học từ mới hôm nay
              </h2>
              <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
                VocaForge chọn từ mới từ danh sách bạn đã thêm, ưu tiên chủ đề
                quan tâm và trình độ CEFR hiện tại. Nếu đang có phiên dở dang,
                bạn sẽ được quay lại đúng phiên đó.
              </p>
            </div>
            <form action={startDailyLearningSession}>
              <StartDailyLearningButton />
            </form>
          </div>

          {shouldShowNoDailyVocabularyState ? (
            <div
              className="mt-5 rounded-[var(--radius-md)] border border-warning-strong/30 bg-warning-soft p-4 text-warning-foreground"
              role="status"
              aria-live="polite"
            >
              <p className="font-semibold">
                Bạn chưa có từ mới trong danh sách để học hôm nay.
              </p>
              <p className="mt-2 text-sm leading-6">
                Hãy mở kho từ vựng để thêm từ mới, hoặc xem lại danh sách học
                hiện tại của bạn.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link
                  href={VOCABULARY_CATALOG_PATH}
                  className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
                >
                  Mở kho từ vựng
                </Link>
                <Link
                  href={LEARNING_LIST_PATH}
                  className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
                >
                  Xem danh sách học
                </Link>
              </div>
            </div>
          ) : null}
        </section>

        <section
          aria-labelledby="learning-search-heading"
          className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2
                id="learning-search-heading"
                className="font-heading text-xl font-semibold text-foreground"
              >
                Tìm trong danh sách học
              </h2>
              <p className="mt-1 text-sm leading-6 text-foreground-muted">
                Tìm nhanh theo từ tiếng Anh bạn đã thêm.
              </p>
            </div>

            <form
              action={LEARNING_LIST_PATH}
              className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-xl"
              role="search"
            >
              <label className="sr-only" htmlFor="learning-search">
                Tìm từ trong danh sách học
              </label>
              {selectedStatus ? (
                <input type="hidden" name="status" value={selectedStatus} />
              ) : null}
              <input
                id="learning-search"
                name="q"
                type="search"
                defaultValue={searchQuery}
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
            aria-label="Lọc danh sách học theo trạng thái"
            className="mt-5 flex gap-2 overflow-x-auto pb-1"
          >
            <LearningStatusFilterLink
              href={buildUserLearningVocabularyHref({ searchQuery })}
              isSelected={!selectedStatus}
            >
              Tất cả
            </LearningStatusFilterLink>
            {USER_LEARNING_STATUS_FILTERS.map((status) => (
              <LearningStatusFilterLink
                key={status}
                href={buildUserLearningVocabularyHref({
                  searchQuery,
                  status,
                })}
                isSelected={selectedStatus === status}
              >
                {getLearningStatusLabel(status)}
              </LearningStatusFilterLink>
            ))}
          </nav>
        </section>

        <section className="mt-8" aria-labelledby="learning-list-heading">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="learning-list-heading"
                className="font-heading text-2xl font-semibold text-foreground"
              >
                Các từ đã lưu
              </h2>
              <p className="mt-1 text-sm leading-6 text-foreground-muted">
                {getLearningResultsDescription({ searchQuery, selectedStatus })}
              </p>
            </div>
            {hasFilters ? (
              <Link
                href={LEARNING_LIST_PATH}
                className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
              >
                Xóa bộ lọc
              </Link>
            ) : null}
          </div>

          {learningItems.length > 0 ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {learningItems.map((item) => (
                <LearningVocabularyCard key={item.vocabularyId} item={item} />
              ))}
            </ul>
          ) : hasFilters ? (
            <NoLearningSearchResultsState />
          ) : (
            <EmptyLearningListState />
          )}
        </section>
      </main>
    </div>
  );
}

function LearningVocabularyCard({
  item,
}: {
  item: UserLearningVocabularyItem;
}) {
  return (
    <li className="flex min-h-60 flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-heading text-2xl font-bold leading-8 text-foreground">
            <Link
              href={buildVocabularyDetailHref(item.vocabularyId)}
              className="rounded-[var(--radius-sm)] transition-colors duration-[var(--motion-fast)] hover:text-primary"
            >
              {item.word}
            </Link>
          </h3>
          <p className="mt-1 text-sm font-semibold text-foreground-muted">
            Đã thêm ngày {dateFormatter.format(item.createdAt)}
          </p>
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

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground">
          {item.partOfSpeechLabel}
        </span>
        <span className="rounded-[var(--radius-sm)] border border-success-strong/30 bg-success-soft px-3 py-1.5 text-sm font-semibold text-success-foreground">
          {item.statusLabel}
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

      <Link
        href={buildVocabularyDetailHref(item.vocabularyId)}
        className="mt-auto inline-flex min-h-11 items-center justify-center self-start rounded-[var(--radius-md)] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
      >
        Xem chi tiết
      </Link>
    </li>
  );
}

function LearningStatusFilterLink({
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

function getLearningResultsDescription({
  searchQuery,
  selectedStatus,
}: {
  searchQuery: string;
  selectedStatus: LearningStatus | null;
}) {
  const parts: string[] = [];

  if (searchQuery) {
    parts.push(`từ khóa “${searchQuery}”`);
  }

  if (selectedStatus) {
    parts.push(`trạng thái ${getLearningStatusLabel(selectedStatus)}`);
  }

  return parts.length > 0
    ? `Đang lọc theo ${parts.join(", ")}.`
    : "Hiển thị toàn bộ danh sách học của tài khoản hiện tại.";
}

function NoLearningSearchResultsState() {
  return (
    <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8">
      <p className="font-heading text-xl font-semibold text-foreground">
        Không tìm thấy từ trong danh sách học
      </p>
      <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
        Thử nhập một từ tiếng Anh ngắn hơn hoặc xóa tìm kiếm để xem toàn bộ
        danh sách đã lưu.
      </p>
    </div>
  );
}

function EmptyLearningListState() {
  return (
    <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8">
      <p className="font-heading text-xl font-semibold text-foreground">
        Bạn chưa thêm từ nào vào danh sách học
      </p>
      <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
        Hãy mở kho từ vựng và chọn những từ phù hợp với mục tiêu học hiện tại
        của bạn.
      </p>
      <Link
        href={VOCABULARY_CATALOG_PATH}
        className="mt-6 inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
      >
        Mở kho từ vựng
      </Link>
    </div>
  );
}
