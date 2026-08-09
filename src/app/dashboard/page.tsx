import { redirect } from "next/navigation";

import { BrandMark } from "@/components/auth/auth-shell";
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

  const firstName = user.name.trim().split(/\s+/)[0] || "learner";

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4 sm:px-8">
          <BrandMark />
          <LogoutButton />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <section className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-9 text-white shadow-2xl shadow-slate-950/10 sm:px-10 sm:py-12">
          <div
            className="absolute inset-0 opacity-70"
            aria-hidden="true"
            style={{
              backgroundImage:
                "radial-gradient(circle at 84% 15%, rgba(16,185,129,.5), transparent 20rem), radial-gradient(circle at 10% 120%, rgba(14,165,233,.3), transparent 22rem)",
            }}
          />
          <div className="relative max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-300">
              Your learning space
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-[-0.035em] sm:text-5xl">
              Welcome, {firstName}.
            </h1>
            <p className="mt-4 max-w-xl leading-7 text-slate-300">
              Your account and protected session are ready. Your personalized learning
              plan will appear here as VocaForge grows.
            </p>
          </div>
        </section>

        <section className="mt-8 grid gap-5 md:grid-cols-3" aria-label="Learning overview">
          {[
            {
              label: "Daily goal",
              value: "Ready to set",
              detail: "Choose your pace during onboarding.",
              accent: "bg-emerald-100 text-emerald-700",
            },
            {
              label: "Words due",
              value: "0 reviews",
              detail: "Due vocabulary will show up here.",
              accent: "bg-sky-100 text-sky-700",
            },
            {
              label: "Current streak",
              value: "Start today",
              detail: "Consistency builds lasting recall.",
              accent: "bg-amber-100 text-amber-700",
            },
          ].map((item, index) => (
            <article
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className={`grid size-10 place-items-center rounded-xl ${item.accent}`}>
                <span className="text-sm font-black">0{index + 1}</span>
              </div>
              <p className="mt-5 text-sm font-medium text-slate-500">{item.label}</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{item.value}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">{item.detail}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Signed in as</p>
            <p className="mt-1 font-semibold text-slate-900">{user.email}</p>
          </div>
          <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            Session active
          </span>
        </section>
      </div>
    </main>
  );
}
