"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import {
  FormAlert,
  PasswordField,
  SubmitButton,
} from "@/components/auth/form-controls";
import { CheckIcon } from "@/components/icons";
import { authClient } from "@/lib/auth-client";
import {
  AUTH_LIMITS,
  getAuthErrorCode,
  getChangePasswordErrorMessage,
  hasFieldErrors,
  validatePasswordChange,
  type ChangePasswordField,
  type FieldErrors,
} from "@/lib/auth-validation";

const SECURITY_ROUTE = "/settings/security";

export function ChangePasswordForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors<ChangePasswordField>>({});
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const submissionStarted = useRef(false);

  function focusFirstInvalid(nextErrors: FieldErrors<ChangePasswordField>) {
    const fieldIds: Record<ChangePasswordField, string> = {
      currentPassword: "current-password",
      newPassword: "new-password",
      confirmPassword: "confirm-new-password",
    };
    const firstInvalidField = (
      ["currentPassword", "newPassword", "confirmPassword"] as const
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

    const form = event.currentTarget;
    const formData = new FormData(form);
    const values = {
      currentPassword: String(formData.get("currentPassword") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    };
    const nextErrors = validatePasswordChange(values);

    setFormError("");
    setSuccessMessage("");
    setErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      focusFirstInvalid(nextErrors);
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);

    try {
      const { error } = await authClient.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        revokeOtherSessions: true,
      });

      if (error) {
        const code = getAuthErrorCode(error);

        if (code === "UNAUTHORIZED" || code === "SESSION_EXPIRED") {
          router.replace(`/login?next=${encodeURIComponent(SECURITY_ROUTE)}`);
          router.refresh();
          return;
        }

        if (code === "INVALID_PASSWORD") {
          const nextFieldErrors = {
            currentPassword: "Mật khẩu hiện tại không chính xác.",
          } satisfies FieldErrors<ChangePasswordField>;
          setErrors(nextFieldErrors);
          focusFirstInvalid(nextFieldErrors);
          return;
        }

        if (code === "PASSWORD_REUSE_NOT_ALLOWED") {
          const nextFieldErrors = {
            newPassword:
              "Hãy chọn mật khẩu mới khác với mật khẩu hiện tại.",
          } satisfies FieldErrors<ChangePasswordField>;
          setErrors(nextFieldErrors);
          focusFirstInvalid(nextFieldErrors);
          return;
        }

        setFormError(getChangePasswordErrorMessage(error));
        return;
      }

      form.reset();
      setFormVersion((current) => current + 1);
      setErrors({});
      setSuccessMessage(
        "Đã đổi mật khẩu. Các phiên đăng nhập khác đã bị đăng xuất và phiên này vẫn hoạt động.",
      );
      router.refresh();
    } catch (error: unknown) {
      setFormError(getChangePasswordErrorMessage(error));
    } finally {
      submissionStarted.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      key={formVersion}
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

      <PasswordField
        id="current-password"
        name="currentPassword"
        label="Mật khẩu hiện tại"
        placeholder="Nhập mật khẩu hiện tại"
        autoComplete="current-password"
        maxLength={AUTH_LIMITS.passwordMax}
        required
        disabled={isSubmitting}
        error={errors.currentPassword}
      />

      <PasswordField
        id="new-password"
        name="newPassword"
        label="Mật khẩu mới"
        placeholder="Tạo mật khẩu mới"
        autoComplete="new-password"
        minLength={AUTH_LIMITS.passwordMin}
        maxLength={AUTH_LIMITS.passwordMax}
        required
        disabled={isSubmitting}
        error={errors.newPassword}
        hint={`Từ ${AUTH_LIMITS.passwordMin} đến ${AUTH_LIMITS.passwordMax} ký tự và khác mật khẩu hiện tại.`}
      />

      <PasswordField
        id="confirm-new-password"
        name="confirmPassword"
        label="Xác nhận mật khẩu mới"
        placeholder="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        minLength={AUTH_LIMITS.passwordMin}
        maxLength={AUTH_LIMITS.passwordMax}
        required
        disabled={isSubmitting}
        error={errors.confirmPassword}
      />

      <SubmitButton
        pending={isSubmitting}
        idleLabel="Đổi mật khẩu"
        pendingLabel="Đang đổi mật khẩu..."
      />
    </form>
  );
}
