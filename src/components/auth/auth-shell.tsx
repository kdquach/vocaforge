import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 text-slate-950">
      <span className="grid size-9 place-items-center rounded-xl bg-emerald-500 text-sm font-black text-white shadow-lg shadow-emerald-500/20">
        V
      </span>
      <span className="text-lg font-bold tracking-tight">VocaForge</span>
    </span>
  );
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        aria-hidden="true"
        style={{
          backgroundImage:
            "radial-gradient(circle at 12% 15%, rgba(16,185,129,.16), transparent 28rem), radial-gradient(circle at 88% 84%, rgba(14,165,233,.12), transparent 24rem)",
        }}
      />

      <div className="relative mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden flex-col justify-between px-12 py-10 lg:flex xl:px-20 xl:py-14">
          <Link href="/" aria-label="VocaForge home">
            <BrandMark />
          </Link>

          <div className="max-w-xl pb-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3.5 py-2 text-sm font-semibold text-emerald-800 shadow-sm backdrop-blur">
              <span className="size-2 rounded-full bg-emerald-500" />
              Build a vocabulary that sticks
            </div>
            <h2 className="text-balance text-5xl font-bold leading-[1.08] tracking-[-0.04em] text-slate-950 xl:text-6xl">
              Learn deliberately. Remember confidently.
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
              Turn new English words into lasting knowledge with focused practice,
              active recall, and reviews timed for you.
            </p>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
              {[
                ["01", "Discover"],
                ["02", "Practice"],
                ["03", "Remember"],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="rounded-2xl border border-white/80 bg-white/65 p-4 shadow-sm backdrop-blur"
                >
                  <p className="text-xs font-bold tracking-[0.16em] text-emerald-600">
                    {number}
                  </p>
                  <p className="mt-2 font-semibold text-slate-800">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-sm text-slate-500">
            Small, consistent sessions make strong vocabulary.
          </p>
        </section>

        <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:bg-white/60 lg:px-12 lg:shadow-[-24px_0_80px_rgba(15,23,42,0.04)] lg:backdrop-blur-sm xl:px-20">
          <div className="w-full max-w-md">
            <Link
              href="/"
              aria-label="VocaForge home"
              className="mb-10 inline-flex lg:hidden"
            >
              <BrandMark />
            </Link>

            <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-600">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-[-0.035em] text-slate-950 sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 leading-7 text-slate-600">{description}</p>

            <div className="mt-8">{children}</div>
            <div className="mt-7 text-center text-sm text-slate-600">{footer}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
