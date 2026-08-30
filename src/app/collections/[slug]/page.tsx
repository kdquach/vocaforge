import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { joinCollection, saveCollection } from "@/app/collections/actions";
import { AppHeader } from "@/components/app-header";
import { BookOpenIcon, VolumeIcon } from "@/components/icons";
import { CollectionMembershipSubmitButton } from "@/components/collections/collection-membership-submit-button";
import {
  COLLECTIONS_PATH,
  buildCollectionHref,
  buildPublicOfficialCollectionDetailWhere,
  collectionDetailSelect,
  isValidCollectionSlug,
  mapCollectionDetailItem,
  type CollectionDetailItem,
} from "@/lib/collections";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";
import { buildVocabularyDetailHref } from "@/lib/vocabulary-detail";

export const metadata: Metadata = {
  title: "Chi tiết bộ sưu tập",
  description:
    "Xem từ vựng và tiến độ cá nhân trong một bộ sưu tập chính thức của VocaForge.",
};

type CollectionDetailPageProps = {
  params: Promise<{ slug: string }>;
};

const numberFormatter = new Intl.NumberFormat("vi-VN");

export default async function CollectionDetailPage({
  params,
}: CollectionDetailPageProps) {
  const { slug } = await params;

  if (!isValidCollectionSlug(slug)) {
    notFound();
  }

  const { user } = await getSessionUser();
  const authenticatedUserId =
    user && user.status === "ACTIVE" && user.emailVerified && user.onboardingCompletedAt
      ? user.id
      : null;
  const now = new Date();
  const collection = await prisma.collection.findFirst({
    where: buildPublicOfficialCollectionDetailWhere({ slug, now }),
    select: collectionDetailSelect,
  });

  if (!collection) {
    notFound();
  }

  const vocabularyIds = collection.collectionVocabularies.map(
    (item) => item.vocabulary.id,
  );
  const [membership, userVocabularies] = authenticatedUserId
    ? await Promise.all([
        prisma.userCollection.findUnique({
          where: {
            userId_collectionId: {
              userId: authenticatedUserId,
              collectionId: collection.id,
            },
          },
          select: {
            userId: true,
            status: true,
            joinedAt: true,
            completedAt: true,
          },
        }),
        vocabularyIds.length > 0
          ? prisma.userVocabulary.findMany({
              where: {
                userId: authenticatedUserId,
                vocabularyId: { in: vocabularyIds },
              },
              select: {
                vocabularyId: true,
                status: true,
              },
            })
          : [],
      ])
    : [null, []];
  const detail = mapCollectionDetailItem({
    row: {
      ...collection,
      userCollections: membership ? [membership] : [],
    },
    authenticatedUserId,
    userVocabularies,
  });

  if (!detail) {
    notFound();
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={user ? { name: user.name, image: user.image } : null} />

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <nav
          aria-label="Điều hướng chi tiết bộ sưu tập"
          className="flex flex-wrap gap-2"
        >
          <Link
            href={COLLECTIONS_PATH}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
          >
            Về bộ sưu tập
          </Link>
          <Link
            href="/vocabulary"
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
          >
            Mở kho từ vựng
          </Link>
        </nav>

        <section className="mt-6 rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-xs)] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="font-heading text-sm font-semibold text-primary">
                {detail.sourceLabel}
              </p>
              <h1 className="mt-2 break-words font-heading text-4xl font-bold leading-[3rem] tracking-[-0.04em] text-foreground sm:text-5xl sm:leading-[3.75rem]">
                {detail.title}
              </h1>
              <p className="mt-4 max-w-3xl text-lg leading-8 text-foreground-muted">
                {detail.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-[var(--radius-xs)] border border-primary/30 bg-primary-soft px-3 py-1.5 font-heading text-sm font-bold text-primary">
                {detail.kindLabel}
              </span>
              {detail.targetCefrLevel ? (
                <span className="rounded-[var(--radius-xs)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground">
                  {detail.targetCefrLevel}
                </span>
              ) : null}
              {detail.membership ? (
                <span className="rounded-[var(--radius-xs)] border border-success-strong/30 bg-success-soft px-3 py-1.5 text-sm font-semibold text-success-foreground">
                  {detail.membership.statusLabel}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <MetricCard
              label="Tổng số từ"
              value={numberFormatter.format(detail.vocabularyCount)}
            />
            <MetricCard
              label="Đã học"
              value={
                detail.progress
                  ? `${numberFormatter.format(detail.progress.learned)} từ`
                  : "Đăng nhập để xem"
              }
            />
            <MetricCard
              label="Đã thành thạo"
              value={
                detail.progress
                  ? `${numberFormatter.format(detail.progress.mastered)} từ`
                  : "Chưa có dữ liệu cá nhân"
              }
            />
          </div>

          <CollectionMembershipPanel detail={detail} userId={authenticatedUserId} />
        </section>

        {detail.progress ? (
          <section className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)] sm:p-6">
            <h2 className="font-heading text-2xl font-semibold text-foreground">
              Tiến độ cá nhân
            </h2>
            <p className="mt-2 leading-7 text-foreground-muted">
              Tiến độ được suy ra từ từ vựng trong bộ sưu tập và trạng thái
              `UserVocabulary` toàn cục của bạn; không có SRS riêng cho từng bộ sưu tập.
            </p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <ProgressItem label="Có trạng thái" value={detail.progress.wordsWithState} />
              <ProgressItem label="Đang học" value={detail.progress.learning} />
              <ProgressItem label="Đang ôn" value={detail.progress.reviewing} />
              <ProgressItem label="Thành thạo" value={detail.progress.mastered} />
            </dl>
            <p className="mt-5 text-sm font-semibold text-foreground-muted">
              Đã học {detail.progress.learnedPercent}% · Thành thạo{" "}
              {detail.progress.masteredPercent}%
            </p>
          </section>
        ) : null}

        <section className="mt-8" aria-labelledby="collection-vocabulary-heading">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="collection-vocabulary-heading"
                className="font-heading text-2xl font-semibold text-foreground"
              >
                Từ vựng trong bộ sưu tập
              </h2>
              <p className="mt-1 text-sm leading-6 text-foreground-muted">
                Thứ tự do `CollectionVocabulary.position` quyết định. Mở chi tiết từ
                không tự động ghi tiến độ học.
              </p>
            </div>
          </div>

          {detail.vocabulary.length > 0 ? (
            <ol className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {detail.vocabulary.map((item) => (
                <li
                  key={`${item.position}-${item.id}`}
                  className="flex min-h-64 flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground-muted">
                        #{numberFormatter.format(item.position)}
                      </p>
                      <h3 className="mt-1 break-words font-heading text-2xl font-bold leading-8 text-foreground">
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
                      Xem chi tiết từ
                    </Link>
                    {item.audioUrl ? (
                      <a
                        href={item.audioUrl}
                        className="inline-flex min-h-11 items-center gap-2 self-start rounded-[var(--radius-md)] px-3 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
                      >
                        <VolumeIcon className="size-4" />
                        Nghe phát âm
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyCollectionVocabularyState />
          )}
        </section>
      </main>
    </div>
  );
}

function CollectionMembershipPanel({
  detail,
  userId,
}: {
  detail: CollectionDetailItem;
  userId: string | null;
}) {
  if (!userId) {
    return (
      <div className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-5">
        <p className="font-heading text-xl font-semibold text-foreground">
          Lưu bộ sưu tập để bắt đầu học
        </p>
        <p className="mt-2 leading-7 text-foreground-muted">
          Khách có thể xem bộ sưu tập chính thức. Đăng nhập để lưu hoặc tham gia
          mà không tạo trước trạng thái học cho từng từ.
        </p>
        <Link
          href={`/login?next=${buildCollectionHref(detail.slug)}`}
          className="mt-5 inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
        >
          Đăng nhập để lưu
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-foreground">
            Lưu / tham gia bộ sưu tập
          </h2>
          <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
            Lưu tạo trạng thái SAVED; tham gia tạo/cập nhật ACTIVE và đặt thời
            điểm bắt đầu. Cả hai thao tác không tạo hàng `UserVocabulary` hàng loạt.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <form action={saveCollection}>
            <input type="hidden" name="collectionId" value={detail.id} />
            <input type="hidden" name="slug" value={detail.slug} />
            <CollectionMembershipSubmitButton
              pendingLabel="Đang lưu..."
              variant="secondary"
            >
              Lưu
            </CollectionMembershipSubmitButton>
          </form>
          <form action={joinCollection}>
            <input type="hidden" name="collectionId" value={detail.id} />
            <input type="hidden" name="slug" value={detail.slug} />
            <CollectionMembershipSubmitButton pendingLabel="Đang tham gia...">
              Tham gia
            </CollectionMembershipSubmitButton>
          </form>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-4">
      <dt className="text-sm font-semibold text-foreground-muted">{label}</dt>
      <dd className="mt-2 font-heading text-2xl font-bold text-foreground">
        {value}
      </dd>
    </div>
  );
}

function ProgressItem({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-border bg-surface-subtle p-4">
      <dt className="text-sm font-semibold text-foreground-muted">{label}</dt>
      <dd className="mt-2 font-heading text-2xl font-bold tabular-nums text-foreground">
        {numberFormatter.format(value)}
      </dd>
    </div>
  );
}

function EmptyCollectionVocabularyState() {
  return (
    <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8">
      <BookOpenIcon className="size-6 text-primary" />
      <p className="mt-4 font-heading text-xl font-semibold text-foreground">
        Bộ sưu tập này chưa có từ vựng
      </p>
      <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
        Bộ sưu tập vẫn đọc được, nhưng chưa thể dùng làm nguồn học cho đến khi
        có `CollectionVocabulary`.
      </p>
    </div>
  );
}
