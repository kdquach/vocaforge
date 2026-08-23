export default function DailyLearningSessionLoading() {
  return (
    <div
      className="min-h-dvh bg-background text-foreground"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">Đang tải phiên học...</span>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="h-11 w-36 animate-pulse rounded-[var(--radius-md)] bg-surface-subtle" />
          <div className="size-11 animate-pulse rounded-[var(--radius-full)] bg-surface-subtle" />
        </div>
      </div>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="h-11 w-40 animate-pulse rounded-[var(--radius-md)] bg-surface-subtle" />
        <div className="mt-6 h-56 animate-pulse rounded-[var(--radius-xl)] border border-border bg-surface" />
        <div className="mt-8 h-96 animate-pulse rounded-[var(--radius-xl)] border border-border bg-surface" />
      </main>
    </div>
  );
}
