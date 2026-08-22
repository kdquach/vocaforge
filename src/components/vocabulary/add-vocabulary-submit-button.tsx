"use client";

import { useFormStatus } from "react-dom";

import { BookOpenIcon } from "@/components/icons";

export function AddVocabularySubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover disabled:bg-surface-subtle disabled:text-foreground-disabled"
    >
      {pending ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground"
          aria-hidden="true"
        />
      ) : (
        <BookOpenIcon className="size-4" />
      )}
      <span>{pending ? "Đang thêm..." : "Thêm vào học"}</span>
    </button>
  );
}
