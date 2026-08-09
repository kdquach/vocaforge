"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { FormAlert, FormField, SubmitButton } from "@/components/auth/form-controls";
import { authClient } from "@/lib/auth-client";
import {
  AUTH_LIMITS,
  getAuthErrorMessage,
  hasFieldErrors,
  normalizeEmail,
  validateRegistration,
  type FieldErrors,
  type RegisterField,
} from "@/lib/auth-validation";

export function RegisterForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionStarted = useRef(false);

  function focusFirstInvalid(nextErrors: FieldErrors<RegisterField>) {
    const fieldIds: Record<RegisterField, string> = {
      name: "name",
      email: "email",
      password: "password",
      confirmPassword: "confirm-password",
    };
    const firstInvalidField = (
      ["name", "email", "password", "confirmPassword"] as const
    ).find((field) => nextErrors[field]);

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
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    };
    const nextErrors = validateRegistration(values);

    setErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      focusFirstInvalid(nextErrors);
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);

    try {
      const { error } = await authClient.signUp.email({
        name: values.name.trim(),
        email: normalizeEmail(values.email),
        password: values.password,
      });

      if (error) {
        setFormError(getAuthErrorMessage(error, "register"));
        return;
      }

      const email = normalizeEmail(values.email);
      router.replace(`/verify-email?email=${encodeURIComponent(email)}&sent=1`);
      router.refresh();
    } catch (error: unknown) {
      setFormError(getAuthErrorMessage(error, "register"));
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
        id="name"
        name="name"
        type="text"
        label="Display name"
        placeholder="How should we call you?"
        autoComplete="name"
        minLength={AUTH_LIMITS.nameMin}
        maxLength={AUTH_LIMITS.nameMax}
        required
        disabled={isSubmitting}
        error={errors.name}
      />

      <FormField
        id="email"
        name="email"
        type="email"
        label="Email address"
        placeholder="you@example.com"
        autoComplete="email"
        inputMode="email"
        maxLength={AUTH_LIMITS.emailMax}
        required
        disabled={isSubmitting}
        error={errors.email}
      />

      <FormField
        id="password"
        name="password"
        type="password"
        label="Password"
        placeholder="Create a password"
        autoComplete="new-password"
        minLength={AUTH_LIMITS.passwordMin}
        maxLength={AUTH_LIMITS.passwordMax}
        required
        disabled={isSubmitting}
        error={errors.password}
        hint={`${AUTH_LIMITS.passwordMin}-${AUTH_LIMITS.passwordMax} characters.`}
      />

      <FormField
        id="confirm-password"
        name="confirmPassword"
        type="password"
        label="Confirm password"
        placeholder="Enter your password again"
        autoComplete="new-password"
        minLength={AUTH_LIMITS.passwordMin}
        maxLength={AUTH_LIMITS.passwordMax}
        required
        disabled={isSubmitting}
        error={errors.confirmPassword}
      />

      <SubmitButton
        pending={isSubmitting}
        idleLabel="Create account"
        pendingLabel="Creating account..."
      />
    </form>
  );
}
