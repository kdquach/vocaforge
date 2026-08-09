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
      <LoginForm redirectTo={redirectTo} initialMessage={initialMessage} />
    </AuthShell>
  );
}
