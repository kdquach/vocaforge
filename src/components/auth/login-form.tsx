"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { FormAlert, FormField, SubmitButton } from "@/components/auth/form-controls";
import { authClient } from "@/lib/auth-client";
import {
  getAuthErrorMessage,
  getAuthErrorCode,
  hasFieldErrors,
  normalizeEmail,
  validateLogin,
  type FieldErrors,
  type LoginField,
} from "@/lib/auth-validation";

export function LoginForm({
  redirectTo,
  initialMessage = "",
}: {
  redirectTo: string;
  initialMessage?: string;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors<LoginField>>({});
  const [formError, setFormError] = useState(initialMessage);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionStarted = useRef(false);

  function focusFirstInvalid(nextErrors: FieldErrors<LoginField>) {
    const firstInvalidField = (["email", "password"] as const).find(
      (field) => nextErrors[field],
    );

    if (firstInvalidField) {
      requestAnimationFrame(() => document.getElementById(firstInvalidField)?.focus());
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
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };
    const nextErrors = validateLogin(values);

    setErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      focusFirstInvalid(nextErrors);
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);

    try {
      const { error } = await authClient.signIn.email({
        email: normalizeEmail(values.email),
        password: values.password,
        rememberMe: true,
      });

      if (error) {
        if (getAuthErrorCode(error) === "EMAIL_NOT_VERIFIED") {
          const email = normalizeEmail(values.email);
          router.replace(`/verify-email?email=${encodeURIComponent(email)}`);
          return;
        }

        setFormError(getAuthErrorMessage(error, "login"));
        return;
      }

      router.replace(redirectTo);
      router.refresh();
    } catch (error: unknown) {
      setFormError(getAuthErrorMessage(error, "login"));
    } finally {
      submissionStarted.current = false;
      setIsSubmitting(false);
    }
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
        id="email"
        name="email"
        type="email"
        label="Email address"
        placeholder="you@example.com"
        autoComplete="email"
        inputMode="email"
        maxLength={320}
        required
        disabled={isSubmitting}
        error={errors.email}
      />

      <FormField
        id="password"
        name="password"
        type="password"
        label="Password"
        placeholder="Enter your password"
        autoComplete="current-password"
        maxLength={128}
        required
        disabled={isSubmitting}
        error={errors.password}
      />

      <div className="flex justify-end">
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-xs)] text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <SubmitButton
        pending={isSubmitting}
        idleLabel="Log in"
        pendingLabel="Logging in..."
      />
    </form>
  );
}
