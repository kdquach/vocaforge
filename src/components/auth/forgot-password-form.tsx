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
          "Hiện chưa thể xử lý yêu cầu của bạn. Vui lòng đợi một lúc rồi thử lại.",
        );
        setCooldown(REQUEST_COOLDOWN_SECONDS);
        return;
      }

      setEmail(normalizedEmail);
      setSuccessMessage(
        "Nếu email này đã được đăng ký, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Hãy kiểm tra hộp thư đến và thư rác.",
      );
      setCooldown(REQUEST_COOLDOWN_SECONDS);
    } catch {
      setFormError(
        "Hiện chưa thể xử lý yêu cầu. Hãy kiểm tra kết nối và thử lại.",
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
        label="Địa chỉ email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (emailError) setEmailError("");
        }}
        placeholder="ban@example.com"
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
          cooldown > 0 ? `Gửi lại sau ${cooldown} giây` : "Gửi hướng dẫn đặt lại"
        }
        pendingLabel="Đang gửi hướng dẫn..."
        disabled={cooldown > 0}
        icon={<MailIcon className="size-4" />}
      />
    </form>
  );
}
