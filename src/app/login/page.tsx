import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getSessionUser } from "@/lib/server-auth";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ session, user }, params] = await Promise.all([
    getSessionUser(),
    searchParams,
  ]);

  if (session && user?.status === "ACTIVE") {
    redirect(user.emailVerified ? "/dashboard" : "/verify-email");
  }

  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const initialMessage =
    error === "account-unavailable"
      ? "This account is not currently available. Contact support if you think this is a mistake."
      : "";

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Continue learning"
      description="Log in to pick up where you left off and keep your momentum going."
      footer={
        <>
          New to VocaForge?{" "}
          <Link
            href="/register"
            className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm redirectTo="/dashboard" initialMessage={initialMessage} />
    </AuthShell>
  );
}
