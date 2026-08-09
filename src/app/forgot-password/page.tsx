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
      eyebrow="Account recovery"
      title="Reset your password"
      description="Enter your email and we will send secure instructions if the account can be recovered."
      footer={
        <>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="rounded-[var(--radius-xs)] font-semibold text-primary underline-offset-4 hover:underline"
          >
            Back to login
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
