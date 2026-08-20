import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

type ResetPasswordPageProps = {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
};

function firstString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const params = await searchParams;
  const requestedToken = firstString(params.token);
  const token =
    requestedToken.length <= 128 && /^[A-Za-z0-9_-]+$/.test(requestedToken)
      ? requestedToken
      : "";
  const invalidToken = Boolean(firstString(params.error)) || !token;

  return (
    <AuthShell
      eyebrow="Khôi phục tài khoản"
      title="Chọn mật khẩu mới"
      description="Hãy dùng mật khẩu mạnh và không sử dụng cho tài khoản khác."
      footer={
        <Link
          href="/login"
          className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
        >
          Quay lại đăng nhập
        </Link>
      }
    >
      <ResetPasswordForm token={token} invalidToken={invalidToken} />
    </AuthShell>
  );
}
