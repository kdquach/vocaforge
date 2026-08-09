"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { FormAlert, FormField, SubmitButton } from "@/components/auth/form-controls";
import {
  AlertCircleIcon,
  CheckIcon,
  MailIcon,
  RefreshCwIcon,
} from "@/components/icons";
import { authClient } from "@/lib/auth-client";
import {
  AUTH_LIMITS,
  getAuthErrorCode,
  normalizeEmail,
  validateEmailAddress,
} from "@/lib/auth-validation";

type VerificationState = "waiting" | "verifying" | "success" | "expired" | "invalid";

type EmailVerificationPanelProps = {
  initialEmail: string;
  token: string;
  invalidToken: boolean;
  wasSent: boolean;
};

const RESEND_COOLDOWN_SECONDS = 60;

export function EmailVerificationPanel({
  initialEmail,
  token,
  invalidToken,
  wasSent,
}: EmailVerificationPanelProps) {
  const [state, setState] = useState<VerificationState>(
    invalidToken || (token && !initialEmail)
      ? "invalid"
      : token
        ? "verifying"
        : "waiting",
  );
  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [resendMessage, setResendMessage] = useState(
    wasSent
      ? "We sent a verification link. Check your inbox and spam folder."
      : "",
  );
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(wasSent ? RESEND_COOLDOWN_SECONDS : 0);
  const verificationStarted = useRef(false);
  const resendStarted = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!token || !initialEmail || verificationStarted.current) {
      return;
    }

    verificationStarted.current = true;

    async function verify() {
      try {
        const { error } = await authClient.emailOtp.verifyEmail({
          email: initialEmail,
          otp: token,
        });

        if (error) {
          const nextState =
            getAuthErrorCode(error) === "OTP_EXPIRED" ? "expired" : "invalid";
          const nextUrl = new URL("/verify-email", window.location.origin);
          nextUrl.searchParams.set("email", initialEmail);
          nextUrl.searchParams.set("status", nextState);
          window.history.replaceState(null, "", `${nextUrl.pathname}${nextUrl.search}`);
          setState(nextState);
          return;
        }

        window.history.replaceState(null, "", "/verify-email?status=success");
        setState("success");
      } catch (error: unknown) {
        const nextState =
          getAuthErrorCode(error) === "OTP_EXPIRED" ? "expired" : "invalid";
        const nextUrl = new URL("/verify-email", window.location.origin);
        nextUrl.searchParams.set("email", initialEmail);
        nextUrl.searchParams.set("status", nextState);
        window.history.replaceState(null, "", `${nextUrl.pathname}${nextUrl.search}`);
        setState(nextState);
      }
    }

    void verify();
  }, [initialEmail, token]);

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (resendStarted.current || isResending || cooldown > 0) {
      return;
    }

    setFormError("");
    setResendMessage("");
    const validationError = validateEmailAddress(email);

    if (validationError) {
      setEmailError(validationError);
      requestAnimationFrame(() => document.getElementById("verification-email")?.focus());
      return;
    }

    resendStarted.current = true;
    setEmailError("");
    setIsResending(true);

    try {
      const normalizedEmail = normalizeEmail(email);
      const { error } = await authClient.sendVerificationEmail({
        email: normalizedEmail,
        callbackURL: "/verify-email",
      });

      if (error) {
        setFormError("We could not send a verification email right now. Please try again later.");
        return;
      }

      setEmail(normalizedEmail);
      setResendMessage(
        "If an account can be verified, we sent a new link. Check your inbox and spam folder.",
      );
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch {
      setFormError("We could not send a verification email right now. Please try again later.");
    } finally {
      resendStarted.current = false;
      setIsResending(false);
    }
  }

  if (state === "verifying") {
    return (
      <StatusCard
        tone="info"
        icon={
          <span
            className="size-6 animate-spin rounded-full border-2 border-primary/30 border-t-primary"
            aria-hidden="true"
          />
        }
        title="Verifying your email"
        description="Please wait while we securely check this verification link."
        live
      />
    );
  }

  if (state === "success") {
    return (
      <StatusCard
        tone="success"
        icon={<CheckIcon className="size-6" />}
        title="Email verified"
        description="Your email address is confirmed. You can now log in and continue to your learning workspace."
      >
        <Link
          href="/login"
          className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
        >
          Continue to login
        </Link>
      </StatusCard>
    );
  }

  const hasLinkError = state === "expired" || state === "invalid";

  return (
    <div className="space-y-6">
      <StatusCard
        tone={hasLinkError ? "error" : "info"}
        icon={
          hasLinkError ? (
            <AlertCircleIcon className="size-6" />
          ) : (
            <MailIcon className="size-6" />
          )
        }
        title={
          state === "expired"
            ? "This link has expired"
            : state === "invalid"
              ? "This link cannot be used"
              : "Check your email"
        }
        description={
          state === "expired"
            ? "Verification links expire after one hour. Request a new link below."
            : state === "invalid"
              ? "This verification link is invalid or has already been used. Request a new link below."
              : "Open the verification link we sent to finish setting up your account. The link expires after one hour."
        }
      />

      <div className="border-t border-border pt-6">
        <h2 className="font-heading text-lg font-semibold text-foreground">
          Need a new link?
        </h2>
        <p className="mt-1 text-sm leading-6 text-foreground-muted">
          Enter your email and we will send another link if the account can be verified.
        </p>

        <form onSubmit={handleResend} noValidate aria-busy={isResending} className="mt-5 space-y-4">
          <FormAlert message={formError} />

          {resendMessage ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 rounded-[var(--radius-md)] border border-success-strong/30 bg-success-soft px-4 py-3 text-sm leading-6 text-success-foreground"
            >
              <CheckIcon className="mt-0.5 size-5 shrink-0" />
              <span>{resendMessage}</span>
            </div>
          ) : null}

          <FormField
            id="verification-email"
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
            disabled={isResending}
            error={emailError}
          />

          <SubmitButton
            pending={isResending}
            idleLabel={cooldown > 0 ? `Send again in ${cooldown}s` : "Send a new link"}
            pendingLabel="Sending link..."
            disabled={cooldown > 0}
            icon={<RefreshCwIcon className="size-4" />}
          />
        </form>
      </div>
    </div>
  );
}

function StatusCard({
  tone,
  icon,
  title,
  description,
  live = false,
  children,
}: {
  tone: "success" | "error" | "info";
  icon: ReactNode;
  title: string;
  description: string;
  live?: boolean;
  children?: ReactNode;
}) {
  const toneClasses = {
    success: "border-success-strong/30 bg-success-soft text-success-foreground",
    error: "border-error-strong/30 bg-error-soft text-error-foreground",
    info: "border-primary/25 bg-primary-soft text-primary",
  } as const;

  return (
    <section
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      aria-busy={live || undefined}
      className={`rounded-[var(--radius-lg)] border p-5 sm:p-6 ${toneClasses[tone]}`}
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
