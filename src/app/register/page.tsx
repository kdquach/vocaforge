import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getSessionUser } from "@/lib/server-auth";

export default async function RegisterPage() {
  const { session, user } = await getSessionUser();

  if (session && user?.status === "ACTIVE") {
    redirect(user.emailVerified ? "/dashboard" : "/verify-email");
  }

  return (
    <AuthShell
      eyebrow="Bắt đầu hành trình"
      title="Tạo tài khoản"
      description="Thiết lập hồ sơ học tập và bắt đầu xây dựng vốn từ bền vững."
      footer={
        <>
          Bạn đã có tài khoản?{" "}
          <Link
            href="/login"
            className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
          >
            Đăng nhập
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
