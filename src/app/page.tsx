import Link from "next/link";

import { BrandMark } from "@/components/auth/auth-shell";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-slate-50 text-slate-950">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <BrandMark />
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-white"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/10 transition hover:bg-emerald-600"
          >
            Get started
          </Link>
        </div>
      </nav>

      <section className="relative mx-auto flex max-w-6xl flex-col items-center px-5 pb-24 pt-20 text-center sm:px-8 sm:pt-28">
        <div
          className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[34rem] w-[52rem] -translate-x-1/2 rounded-full bg-emerald-200/40 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative">
          <p className="mx-auto w-fit rounded-full border border-emerald-200 bg-white/80 px-4 py-2 text-sm font-semibold text-emerald-800 shadow-sm">
            Vocabulary learning, forged for recall
          </p>
          <h1 className="mx-auto mt-8 max-w-4xl text-balance text-5xl font-bold leading-[1.03] tracking-[-0.055em] sm:text-7xl">
            Make every new word part of your vocabulary.
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
            Discover useful English, practice with active recall, and review at the
            right moment so learning lasts.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="rounded-xl bg-emerald-600 px-6 py-3.5 font-semibold text-white shadow-xl shadow-emerald-600/20 transition hover:bg-emerald-700"
            >
              Create your account
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
            >
              I already have an account
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
