import Link from "next/link";

import { COLLECTIONS_PATH } from "@/lib/collections";

export default function CollectionNotFound() {
  return (
    <main
      id="main-content"
      className="grid min-h-dvh place-items-center bg-background px-4 py-10 text-foreground"
    >
      <section className="w-full max-w-xl rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center shadow-[var(--shadow-xs)] sm:p-8">
        <p className="font-heading text-2xl font-semibold text-foreground">
          Không tìm thấy bộ sưu tập
        </p>
        <p className="mt-3 leading-7 text-foreground-muted">
          Bộ sưu tập có thể chưa được xuất bản, đã ngừng hoạt động, hoặc không
          nằm trong phạm vi SYSTEM PUBLIC của MVP hiện tại.
        </p>
        <Link
          href={COLLECTIONS_PATH}
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
        >
          Xem bộ sưu tập
        </Link>
      </section>
    </main>
  );
}
