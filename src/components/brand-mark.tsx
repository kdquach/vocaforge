export function BrandMark({ compactOnMobile = false }: { compactOnMobile?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-foreground">
      <span
        className="grid size-9 place-items-center rounded-[var(--radius-md)] border border-primary bg-primary text-sm font-bold text-primary-foreground"
        aria-hidden="true"
      >
        V
      </span>
      <span
        className={`font-heading text-lg font-semibold tracking-[-0.02em] ${compactOnMobile ? "hidden min-[360px]:inline" : ""}`}
      >
        VocaForge
      </span>
    </span>
  );
}
