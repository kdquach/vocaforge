"use client";

import type { InputHTMLAttributes, ReactNode } from "react";

import { AlertCircleIcon } from "@/components/icons";

type FormFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function FormField({
  label,
  error,
  hint,
  id,
  className,
  ...props
}: FormFieldProps) {
  const describedBy = [error ? `${id}-error` : undefined, hint ? `${id}-hint` : undefined]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-foreground">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        className={`h-12 w-full rounded-[var(--radius-md)] border bg-surface px-4 text-base text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] placeholder:text-foreground-disabled hover:border-border-strong disabled:bg-surface-subtle disabled:text-foreground-disabled ${
          error
            ? "border-error-strong focus-visible:border-error-strong"
            : "border-border focus-visible:border-primary"
        } ${className ?? ""}`}
        {...props}
      />
      {error ? (
        <p
          id={`${id}-error`}
          className="mt-1.5 flex items-start gap-1.5 text-sm leading-5 text-error-foreground"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm leading-5 text-foreground-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  pending,
  idleLabel,
  pendingLabel,
  disabled = false,
  icon,
}: {
  pending: boolean;
  idleLabel: string;
  pendingLabel: string;
  disabled?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover disabled:bg-surface-subtle disabled:text-foreground-disabled"
    >
      {pending ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground"
          aria-hidden="true"
        />
      ) : icon ? (
        <span aria-hidden="true">{icon}</span>
      ) : null}
      <span>{pending ? pendingLabel : idleLabel}</span>
    </button>
  );
}

export function FormAlert({ message }: { message: string }) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="flex items-start gap-3 rounded-[var(--radius-md)] border border-error-strong/30 bg-error-soft px-4 py-3 text-sm leading-6 text-error-foreground"
    >
      <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
