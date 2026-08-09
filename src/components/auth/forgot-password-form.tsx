"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { FormAlert, FormField, SubmitButton } from "@/components/auth/form-controls";
import { CheckIcon, MailIcon } from "@/components/icons";
import { authClient } from "@/lib/auth-client";
import {
  AUTH_LIMITS,
  normalizeEmail,
  validateEmailAddress,
} from "@/lib/auth-validation";

const REQUEST_COOLDOWN_SECONDS = 60;

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const submissionStarted = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionStarted.current || cooldown > 0) {
      return;
    }

    setFormError("");
    setSuccessMessage("");
    const validationError = validateEmailAddress(email);

    if (validationError) {
      setEmailError(validationError);
      requestAnimationFrame(() => document.getElementById("recovery-email")?.focus());
      return;
    }

    submissionStarted.current = true;
    setEmailError("");
    setIsSubmitting(true);

    try {
      const normalizedEmail = normalizeEmail(email);
      const { error } = await authClient.requestPasswordReset({
        email: normalizedEmail,
        redirectTo: "/reset-password",
      });

      if (error) {
        setFormError(
          "We could not process your request right now. Please wait and try again.",
        );
        setCooldown(REQUEST_COOLDOWN_SECONDS);
        return;
      }

      setEmail(normalizedEmail);
      setSuccessMessage(
        "If this email is registered, we sent instructions for resetting the password. Check your inbox and spam folder.",
      );
      setCooldown(REQUEST_COOLDOWN_SECONDS);
    } catch {
      setFormError(
        "We could not process your request right now. Check your connection and try again.",
      );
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

      {successMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-success-strong/30 bg-success-soft px-4 py-3 text-sm leading-6 text-success-foreground"
        >
          <CheckIcon className="mt-0.5 size-5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <FormField
        id="recovery-email"
        name="email"
        type="email"
        label="Email address"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (emailError) setEmailError("");
        }}
        placeholder="you@example.com"
        autoComplete="email"
        inputMode="email"
        maxLength={AUTH_LIMITS.emailMax}
        required
        disabled={isSubmitting}
        error={emailError}
      />

      <SubmitButton
        pending={isSubmitting}
        idleLabel={
          cooldown > 0 ? `Send again in ${cooldown}s` : "Send reset instructions"
        }
        pendingLabel="Sending instructions..."
        disabled={cooldown > 0}
        icon={<MailIcon className="size-4" />}
      />
    </form>
  );
}
