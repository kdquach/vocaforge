import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { BookOpenIcon, CheckIcon, ShieldCheckIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { getSessionUser } from "@/lib/server-auth";

export default async function DashboardPage() {
  const { session, user } = await getSessionUser();

  if (!session) {
    redirect("/login?next=/dashboard");
  }

  if (!user || user.status !== "ACTIVE") {
    redirect("/login?error=account-unavailable");
  }

  if (!user.emailVerified) {
    redirect("/verify-email");
  }

  if (!user.onboardingCompletedAt) {
    redirect("/onboarding");
  }

  const firstName = user.name.trim().split(/\s+/)[0] || "learner";

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4 px-4 py-4 sm:items-center sm:px-6 lg:px-8">
          <Link href="/dashboard" aria-label="VocaForge dashboard" className="rounded-[var(--radius-md)]">
            <BrandMark />
          </Link>
          <LogoutButton />
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <section className="border-b border-border pb-8 sm:pb-10">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0 max-w-3xl">
              <p className="font-heading text-sm font-semibold text-primary">
                Your learning workspace
              </p>
              <h1 className="mt-3 break-words text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
                Welcome, {firstName}.
              </h1>
              <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
                You are signed in to your protected VocaForge dashboard.
              </p>
            </div>
            <div className="flex w-fit items-center gap-2 rounded-[var(--radius-sm)] border border-primary/30 bg-primary-soft px-3 py-2 text-sm font-semibold text-primary">
              <ShieldCheckIcon className="size-5" />
              Protected workspace
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8 lg:col-span-8">
            <div className="grid size-12 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
              <BookOpenIcon className="size-6" />
            </div>
            <h2 className="mt-6 text-2xl font-semibold leading-8 text-foreground">
              Your learning space is ready
            </h2>
            <p className="mt-3 max-w-2xl leading-7 text-foreground-muted">
              Vocabulary activity and review progress will appear here after you begin
              studying. No learning data has been recorded yet.
            </p>
          </section>

          <aside className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-6 sm:p-8 lg:col-span-4" aria-labelledby="account-heading">
            <h2 id="account-heading" className="text-xl font-semibold text-foreground">
              Account
            </h2>
            <dl className="mt-6 space-y-5">
              <div>
                <dt className="text-sm font-semibold text-foreground-muted">Signed in as</dt>
                <dd className="mt-1 break-all font-semibold text-foreground">{user.email}</dd>
              </div>
              <div className="border-t border-border pt-5">
                <dt className="sr-only">Session status</dt>
                <dd className="flex items-center gap-2 text-sm font-semibold text-success-foreground">
                  <span className="grid size-6 place-items-center rounded-[var(--radius-full)] bg-success-soft">
                    <CheckIcon className="size-4" />
                  </span>
                  Session active
                </dd>
              </div>
            </dl>
            <Link
              href="/settings/security"
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border-strong bg-surface px-4 text-sm font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle"
            >
              <ShieldCheckIcon className="size-4" />
              Change password
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
