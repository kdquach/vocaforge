import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getSessionUser } from "@/lib/server-auth";

export default async function ForgotPasswordPage() {
  const { session, user } = await getSessionUser();

  if (session && user?.status === "ACTIVE") {
    redirect(user.emailVerified ? "/dashboard" : "/verify-email");
  }

  return (
    <AuthShell
      eyebrow="Khôi phục tài khoản"
      title="Đặt lại mật khẩu"
      description="Nhập email của bạn. Nếu tài khoản có thể được khôi phục, chúng tôi sẽ gửi hướng dẫn bảo mật."
      footer={
        <>
          Bạn đã nhớ mật khẩu?{" "}
          <Link
            href="/login"
            className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
          >
            Quay lại đăng nhập
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
