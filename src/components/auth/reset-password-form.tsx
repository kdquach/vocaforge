"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { FormAlert, FormField, SubmitButton } from "@/components/auth/form-controls";
import { AlertCircleIcon, CheckIcon } from "@/components/icons";
import { authClient } from "@/lib/auth-client";
import {
  AUTH_LIMITS,
  getAuthErrorCode,
  getPasswordResetErrorMessage,
  hasFieldErrors,
  validatePasswordReset,
  type FieldErrors,
  type ResetPasswordField,
} from "@/lib/auth-validation";

type ResetState = "form" | "success" | "invalid";

export function ResetPasswordForm({
  token,
  invalidToken,
}: {
  token: string;
  invalidToken: boolean;
}) {
  const [state, setState] = useState<ResetState>(invalidToken ? "invalid" : "form");
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordField>>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionStarted = useRef(false);

  function focusFirstInvalid(nextErrors: FieldErrors<ResetPasswordField>) {
    const fieldIds: Record<ResetPasswordField, string> = {
      password: "new-password",
      confirmPassword: "confirm-new-password",
    };
    const firstInvalidField = (["password", "confirmPassword"] as const).find(
      (field) => nextErrors[field],
    );

    if (firstInvalidField) {
      requestAnimationFrame(() =>
        document.getElementById(fieldIds[firstInvalidField])?.focus(),
      );
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionStarted.current) {
      return;
    }

    setFormError("");
    const formData = new FormData(event.currentTarget);
    const values = {
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    };
    const nextErrors = validatePasswordReset(values);

    setErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      focusFirstInvalid(nextErrors);
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);

    try {
      const { error } = await authClient.resetPassword({
        newPassword: values.password,
        token,
      });

      if (error) {
        if (getAuthErrorCode(error) === "INVALID_TOKEN") {
          window.history.replaceState(null, "", "/reset-password?error=invalid-token");
          setState("invalid");
          return;
        }

        setFormError(getPasswordResetErrorMessage(error));
        return;
      }

      window.history.replaceState(null, "", "/reset-password?status=success");
      setState("success");
    } catch (error: unknown) {
      setFormError(getPasswordResetErrorMessage(error));
    } finally {
      submissionStarted.current = false;
      setIsSubmitting(false);
    }
  }

  if (state === "invalid") {
    return (
      <RecoveryStatus
        tone="error"
        icon={<AlertCircleIcon className="size-6" />}
        title="This reset link cannot be used"
        description="The link is invalid, expired, or has already been used. Request a new one to continue."
      >
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
        >
          Request a new link
        </Link>
      </RecoveryStatus>
    );
  }

  if (state === "success") {
    return (
      <RecoveryStatus
        tone="success"
        icon={<CheckIcon className="size-6" />}
        title="Password updated"
        description="Your password has been changed and existing sessions have been signed out. You can now log in with the new password."
      >
        <Link
          href="/login"
          className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
        >
          Continue to login
        </Link>
      </RecoveryStatus>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-5"
    >
      <FormAlert message={formError} />

      <FormField
        id="new-password"
        name="password"
        type="password"
        label="New password"
        placeholder="Create a new password"
        autoComplete="new-password"
        minLength={AUTH_LIMITS.passwordMin}
        maxLength={AUTH_LIMITS.passwordMax}
        required
        disabled={isSubmitting}
        error={errors.password}
        hint={`${AUTH_LIMITS.passwordMin}-${AUTH_LIMITS.passwordMax} characters.`}
      />

      <FormField
        id="confirm-new-password"
        name="confirmPassword"
        type="password"
        label="Confirm new password"
        placeholder="Enter your new password again"
        autoComplete="new-password"
        minLength={AUTH_LIMITS.passwordMin}
        maxLength={AUTH_LIMITS.passwordMax}
        required
        disabled={isSubmitting}
        error={errors.confirmPassword}
      />

      <SubmitButton
        pending={isSubmitting}
        idleLabel="Set new password"
        pendingLabel="Updating password..."
      />
    </form>
  );
}

function RecoveryStatus({
  tone,
  icon,
  title,
  description,
  children,
}: {
  tone: "success" | "error";
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const toneClasses =
    tone === "success"
      ? "border-success-strong/30 bg-success-soft text-success-foreground"
      : "border-error-strong/30 bg-error-soft text-error-foreground";

  return (
    <section
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className={`rounded-[var(--radius-lg)] border p-5 sm:p-6 ${toneClasses}`}
    >
      <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-surface/80">
        {icon}
      </div>
      <h2 className="mt-5 font-heading text-xl font-semibold text-foreground">{title}</h2>
      <p className="mt-2 leading-7 text-foreground-muted">{description}</p>
      {children}
    </section>
  );
}
