"use client";

import { useFormStatus } from "react-dom";

export function CollectionMembershipSubmitButton({
  children,
  pendingLabel,
  variant = "primary",
}: {
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={
        variant === "primary"
          ? "inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
          : "inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface px-5 text-base font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:border-primary/40 hover:bg-primary-soft hover:text-primary disabled:cursor-not-allowed disabled:opacity-70"
      }
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
