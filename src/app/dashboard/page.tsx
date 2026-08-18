import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { BookOpenIcon } from "@/components/icons";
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
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <section className="border-b border-border pb-8 sm:pb-10">
          <div className="min-w-0 max-w-3xl">
            <p className="font-heading text-sm font-semibold text-primary">
              Your learning workspace
            </p>
            <h1 className="mt-3 break-words text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
              Welcome, {firstName}.
            </h1>
            <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
              Build your vocabulary through focused learning and deliberate review.
            </p>
          </div>
        </section>

        <div className="mt-8 max-w-4xl">
          <section
            aria-labelledby="learning-space-heading"
            className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8"
          >
            <div className="grid size-12 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
              <BookOpenIcon className="size-6" />
            </div>
            <h2
              id="learning-space-heading"
              className="mt-6 text-2xl font-semibold leading-8 text-foreground"
            >
              Your learning space is ready
            </h2>
            <p className="mt-3 max-w-2xl leading-7 text-foreground-muted">
              Vocabulary activity and review progress will appear here after you begin
              studying. No learning data has been recorded yet.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
