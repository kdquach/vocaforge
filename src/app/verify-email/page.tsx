import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { EmailVerificationPanel } from "@/components/auth/email-verification-panel";
import { normalizeEmail, validateEmailAddress } from "@/lib/auth-validation";
import { getSessionUser } from "@/lib/server-auth";

type VerifyEmailPageProps = {
  searchParams: Promise<{
    email?: string | string[];
    token?: string | string[];
    sent?: string | string[];
    delivery?: string | string[];
  }>;
};

function firstString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const [{ session, user }, params] = await Promise.all([
    getSessionUser(),
    searchParams,
  ]);

  if (session && user?.status !== "ACTIVE") {
    redirect("/login?error=account-unavailable");
  }

  const requestedToken = firstString(params.token);
  const hasTokenParameter = params.token !== undefined;
  const token =
    requestedToken.length <= 128 && /^[A-Za-z0-9_-]+$/.test(requestedToken)
      ? requestedToken
      : "";

  if (session && user?.emailVerified && !hasTokenParameter) {
    redirect("/dashboard");
  }

  const requestedEmail = firstString(params.email);
  const normalizedRequestedEmail = normalizeEmail(requestedEmail);
  const hasValidRequestedEmail = !validateEmailAddress(normalizedRequestedEmail);
  const initialEmail =
    hasValidRequestedEmail
      ? normalizedRequestedEmail
      : session && user && !user.emailVerified
        ? user.email
        : "";

  return (
    <AuthShell
      eyebrow="Bảo mật tài khoản"
      title="Xác minh email"
      description="Xác nhận địa chỉ email trước khi truy cập không gian học tập được bảo vệ."
      footer={
        <>
          Bạn đã xác minh email?{" "}
          <Link
            href="/login"
            className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
          >
            Đăng nhập
          </Link>
        </>
      }
    >
      <EmailVerificationPanel
        initialEmail={initialEmail}
        token={token}
        invalidToken={hasTokenParameter && !token}
        wasSent={firstString(params.sent) === "1"}
        deliveryFailed={firstString(params.delivery) === "failed"}
      />
    </AuthShell>
  );
}
