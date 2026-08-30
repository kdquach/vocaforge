import type { Metadata } from "next";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { BookOpenIcon } from "@/components/icons";
import {
  COLLECTIONS_PATH,
  buildPublicOfficialCollectionsWhere,
  mapPublicCollectionCards,
  publicCollectionSelect,
  type PublicCollectionCard,
} from "@/lib/collections";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/server-auth";

export const metadata: Metadata = {
  title: "Bộ sưu tập từ vựng",
  description:
    "Khám phá các bộ sưu tập từ vựng chính thức của VocaForge theo chủ đề.",
};

const numberFormatter = new Intl.NumberFormat("vi-VN");

export default async function CollectionsPage() {
  const { user } = await getSessionUser();
  const now = new Date();
  const rows = await prisma.collection.findMany({
    where: buildPublicOfficialCollectionsWhere(now),
    orderBy: [{ title: "asc" }, { id: "asc" }],
    select: publicCollectionSelect,
  });
  const collections = mapPublicCollectionCards(rows);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={user ? { name: user.name, image: user.image } : null} />

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <section className="border-b border-border pb-8 sm:pb-10">
          <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
            <BookOpenIcon className="size-5" />
          </div>
          <p className="mt-5 font-heading text-sm font-semibold text-primary">
            Khám phá bộ sưu tập
          </p>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="break-words text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
                Bộ sưu tập từ vựng
              </h1>
              <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
                Bắt đầu bằng các bộ sưu tập chính thức đã được biên tập theo chủ đề.
                Trang này chỉ hiển thị nội dung SYSTEM công khai đang hoạt động.
              </p>
            </div>
            <p className="shrink-0 rounded-[var(--radius-md)] border border-border bg-surface px-4 py-3 text-sm font-semibold text-foreground-muted">
              <span className="font-heading text-2xl font-bold tabular-nums text-foreground">
                {numberFormatter.format(collections.length)}
              </span>{" "}
              bộ sưu tập
            </p>
          </div>
        </section>

        <section className="mt-8" aria-labelledby="collections-results-heading">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="collections-results-heading"
                className="font-heading text-2xl font-semibold text-foreground"
              >
                Bộ sưu tập chính thức
              </h2>
              <p className="mt-1 text-sm leading-6 text-foreground-muted">
                Community/Public USER Collections chưa được mở trong MVP này.
              </p>
            </div>
            <Link
              href="/vocabulary"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
            >
              Mở kho từ vựng
            </Link>
          </div>

          {collections.length > 0 ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {collections.map((collection) => (
                <CollectionCard key={collection.id} collection={collection} />
              ))}
            </ul>
          ) : (
            <EmptyCollectionsState />
          )}
        </section>
      </main>
    </div>
  );
}

function CollectionCard({
  collection,
}: {
  collection: PublicCollectionCard;
}) {
  return (
    <li className="flex min-h-64 flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-[var(--shadow-xs)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-primary">
            {collection.sourceLabel}
          </p>
          <h3 className="mt-2 break-words font-heading text-2xl font-bold leading-8 text-foreground">
            <Link
              href={collection.href}
              className="rounded-[var(--radius-sm)] transition-colors duration-[var(--motion-fast)] hover:text-primary"
            >
              {collection.title}
            </Link>
          </h3>
        </div>
        {collection.targetCefrLevel ? (
          <span className="shrink-0 rounded-[var(--radius-xs)] border border-primary/30 bg-primary-soft px-2.5 py-1 font-heading text-sm font-bold text-primary">
            {collection.targetCefrLevel}
          </span>
        ) : null}
      </div>

      <p className="mt-4 line-clamp-4 leading-7 text-foreground-muted">
        {collection.description}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground">
          {collection.kindLabel}
        </span>
        <span className="rounded-[var(--radius-sm)] border border-border bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-foreground-muted">
          {numberFormatter.format(collection.vocabularyCount)} từ
        </span>
      </div>

      <Link
        href={collection.href}
        className="mt-auto inline-flex min-h-11 items-center justify-center self-start rounded-[var(--radius-md)] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
      >
        Xem bộ sưu tập
      </Link>
    </li>
  );
}

function EmptyCollectionsState() {
  return (
    <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8">
      <p className="font-heading text-xl font-semibold text-foreground">
        Chưa có bộ sưu tập chính thức để hiển thị
      </p>
      <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
        Bootstrap chính thức chưa được áp dụng. Không có nội dung cộng đồng hoặc
        bộ sưu tập riêng tư nào được hiển thị trong trạng thái trống này.
      </p>
      <Link
        href={COLLECTIONS_PATH}
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
      >
        Tải lại
      </Link>
    </div>
  );
}
