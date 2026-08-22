"use client";

export default function VocabularyDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      className="grid min-h-dvh place-items-center bg-background px-4 py-10 text-foreground"
    >
      <section className="w-full max-w-xl rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center shadow-[var(--shadow-xs)] sm:p-8">
        <p className="font-heading text-2xl font-semibold text-foreground">
          Chưa thể tải chi tiết từ vựng
        </p>
        <p className="mt-3 leading-7 text-foreground-muted">
          Vui lòng thử lại. Nếu lỗi vẫn tiếp diễn, dữ liệu từ vựng có thể đang
          tạm thời không khả dụng.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
        >
          Tải lại
        </button>
      </section>
    </main>
  );
}
