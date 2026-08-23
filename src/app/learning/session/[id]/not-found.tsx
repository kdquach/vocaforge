import Link from "next/link";

import { LEARNING_LIST_PATH } from "@/lib/user-learning-vocabulary";

export default function DailyLearningSessionNotFound() {
  return (
    <main
      id="main-content"
      className="grid min-h-dvh place-items-center bg-background px-4 py-10 text-foreground"
    >
      <section className="w-full max-w-xl rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center shadow-[var(--shadow-xs)] sm:p-8">
        <p className="font-heading text-2xl font-semibold text-foreground">
          Không tìm thấy phiên học
        </p>
        <p className="mt-3 leading-7 text-foreground-muted">
          Phiên học này có thể không tồn tại, đã thuộc tài khoản khác hoặc không
          còn phù hợp với phiên học hôm nay.
        </p>
        <Link
          href={LEARNING_LIST_PATH}
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
        >
          Về danh sách học
        </Link>
      </section>
    </main>
  );
}
