"use client";

import { useFormStatus } from "react-dom";

import { CheckIcon } from "@/components/icons";

export function CompleteLearningItemButton({
  isFinalItem,
}: {
  isFinalItem: boolean;
}) {
  const { pending } = useFormStatus();
  const idleLabel = isFinalItem ? "Hoàn tất" : "Tiếp theo";

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover disabled:bg-surface-subtle disabled:text-foreground-disabled sm:w-auto"
    >
      {pending ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground"
          aria-hidden="true"
        />
      ) : (
        <CheckIcon className="size-5" />
      )}
      <span>{pending ? "Đang lưu..." : idleLabel}</span>
    </button>
  );
}
