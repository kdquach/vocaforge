export default function VocabularyLoading() {
  return (
    <div
      className="min-h-dvh bg-background text-foreground"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">Đang tải kho từ vựng...</span>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="h-11 w-36 animate-pulse rounded-[var(--radius-md)] bg-surface-subtle" />
          <div className="size-11 animate-pulse rounded-[var(--radius-full)] bg-surface-subtle" />
        </div>
      </div>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="max-w-3xl animate-pulse border-b border-border pb-8">
          <div className="size-11 rounded-[var(--radius-md)] bg-surface-subtle" />
          <div className="mt-5 h-5 w-40 rounded-[var(--radius-sm)] bg-surface-subtle" />
          <div className="mt-3 h-10 w-64 rounded-[var(--radius-sm)] bg-surface-subtle" />
          <div className="mt-4 h-6 max-w-2xl rounded-[var(--radius-sm)] bg-surface-subtle" />
        </div>
        <div className="mt-8 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <div className="h-12 animate-pulse rounded-[var(--radius-md)] bg-surface-subtle" />
          <div className="mt-5 flex gap-2 overflow-hidden">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-11 w-28 shrink-0 animate-pulse rounded-[var(--radius-full)] bg-surface-subtle"
              />
            ))}
          </div>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-[var(--radius-lg)] border border-border bg-surface"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
