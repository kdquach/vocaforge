export default function VocabularyDetailLoading() {
  return (
    <div
      className="min-h-dvh bg-background text-foreground"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">Đang tải chi tiết từ vựng...</span>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="h-11 w-36 animate-pulse rounded-[var(--radius-md)] bg-surface-subtle" />
          <div className="size-11 animate-pulse rounded-[var(--radius-full)] bg-surface-subtle" />
        </div>
      </div>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="h-11 w-40 animate-pulse rounded-[var(--radius-md)] bg-surface-subtle" />
        <div className="mt-6 rounded-[var(--radius-xl)] border border-border bg-surface p-6 sm:p-8">
          <div className="h-5 w-36 animate-pulse rounded-[var(--radius-sm)] bg-surface-subtle" />
          <div className="mt-3 h-14 w-64 animate-pulse rounded-[var(--radius-sm)] bg-surface-subtle" />
          <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="h-48 animate-pulse rounded-[var(--radius-lg)] bg-surface-subtle" />
            <div className="h-48 animate-pulse rounded-[var(--radius-lg)] bg-surface-subtle" />
          </div>
        </div>
      </main>
    </div>
  );
}
