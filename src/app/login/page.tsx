import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getSafeInternalPath } from "@/lib/auth-navigation";
import { getSessionUser } from "@/lib/server-auth";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string | string[];
    next?: string | string[];
  }>;
};

function firstString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ session, user }, params] = await Promise.all([
    getSessionUser(),
    searchParams,
  ]);
  const redirectTo = getSafeInternalPath(firstString(params.next));

  if (session && user?.status === "ACTIVE") {
    redirect(user.emailVerified ? redirectTo : "/verify-email");
  }

  const error = firstString(params.error);
  const initialMessage =
    error === "account-unavailable"
      ? "Tài khoản này hiện không khả dụng. Hãy liên hệ bộ phận hỗ trợ nếu bạn cho rằng đây là nhầm lẫn."
      : "";

  return (
    <AuthShell
      eyebrow="Chào mừng bạn trở lại"
      title="Tiếp tục học"
      description="Đăng nhập để tiếp tục từ nơi bạn đã dừng và duy trì nhịp học."
      footer={
        <>
          Bạn chưa có tài khoản VocaForge?{" "}
          <Link
            href="/register"
            className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
          >
            Tạo tài khoản
          </Link>
        </>
      }
    >
      <LoginForm redirectTo={redirectTo} initialMessage={initialMessage} />
    </AuthShell>
  );
}
