import Link from "next/link";
import { redirect } from "next/navigation";

import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { BrandMark } from "@/components/brand-mark";
import { ShieldCheckIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { getSessionUser } from "@/lib/server-auth";

export default async function SecuritySettingsPage() {
  const { session, user } = await getSessionUser();

  if (!session) {
    redirect("/login?next=/settings/security");
  }

  if (!user || user.status !== "ACTIVE") {
    redirect("/login?error=account-unavailable");
  }

  if (!user.emailVerified) {
    redirect("/verify-email");
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4 px-4 py-4 sm:items-center sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            aria-label="VocaForge dashboard"
            className="rounded-[var(--radius-md)]"
          >
            <BrandMark />
          </Link>
          <div className="flex flex-wrap items-start justify-end gap-2 sm:items-center">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
            >
              Back to dashboard
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <section className="border-b border-border pb-8 sm:pb-10">
          <p className="font-heading text-sm font-semibold text-primary">
            Account security
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
            Change your password
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
            Confirm your current password, then choose a new one for your VocaForge
            account.
          </p>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start">
          <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-8 lg:col-span-7">
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Password details
            </h2>
            <p className="mt-2 leading-7 text-foreground-muted">
              Passwords are handled securely by VocaForge authentication and are never
              displayed after you leave this form.
            </p>
            <div className="mt-7">
              <ChangePasswordForm />
            </div>
          </section>

          <aside className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-5 sm:p-8 lg:col-span-5">
            <div className="grid size-12 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
              <ShieldCheckIcon className="size-6" />
            </div>
            <h2 className="mt-6 font-heading text-xl font-semibold text-foreground">
              What happens next
            </h2>
            <p className="mt-3 leading-7 text-foreground-muted">
              After a successful change, your other VocaForge sessions are signed out.
              This device receives a new session so you can continue securely.
            </p>
            <dl className="mt-6 border-t border-border pt-6">
              <dt className="text-sm font-semibold text-foreground-muted">
                Signed in as
              </dt>
              <dd className="mt-1 break-all font-semibold text-foreground">
                {user.email}
              </dd>
            </dl>
          </aside>
        </div>
      </main>
    </div>
  );
}
