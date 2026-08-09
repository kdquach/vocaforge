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
      eyebrow="Start your journey"
      title="Create your account"
      description="Set up your learner profile and start building vocabulary that lasts."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
