export default function LearningSettingsLoading() {
  return (
    <div className="min-h-dvh bg-background text-foreground" role="status" aria-live="polite">
      <span className="sr-only">Đang tải cài đặt học tập...</span>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="h-11 w-36 animate-pulse rounded-[var(--radius-md)] bg-surface-subtle" />
          <div className="size-11 animate-pulse rounded-[var(--radius-full)] bg-surface-subtle" />
        </div>
      </div>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="max-w-2xl animate-pulse">
          <div className="h-11 w-64 rounded-[var(--radius-md)] bg-surface-subtle" />
          <div className="mt-4 h-6 w-full rounded-[var(--radius-sm)] bg-surface-subtle" />
        </div>
        <div className="mt-8 space-y-8 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-8 lg:p-10">
          {[1, 2, 3].map((section) => (
            <div key={section} className="animate-pulse border-b border-border pb-8 last:border-0 last:pb-0">
              <div className="h-7 w-56 rounded-[var(--radius-sm)] bg-surface-subtle" />
              <div className="mt-3 h-5 max-w-xl rounded-[var(--radius-sm)] bg-surface-subtle" />
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="h-28 rounded-[var(--radius-md)] bg-surface-subtle" />
                <div className="h-28 rounded-[var(--radius-md)] bg-surface-subtle" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
