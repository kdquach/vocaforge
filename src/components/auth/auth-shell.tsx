import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";
import { CheckIcon } from "@/components/icons";

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

const learningSteps = [
  "Discover useful English",
  "Practice with active recall",
  "Review at the right time",
] as const;

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main id="main-content" className="min-h-dvh bg-background">
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(30rem,0.9fr)]">
        <section className="relative hidden overflow-hidden border-r border-border bg-primary-soft lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-20 xl:py-14">
          <div className="pointer-events-none absolute inset-y-0 right-16 w-px bg-primary/15" />
          <div className="pointer-events-none absolute inset-y-0 right-32 w-px bg-primary/10" />

          <Link
            href="/"
            aria-label="VocaForge home"
            className="relative w-fit rounded-[var(--radius-md)]"
          >
            <BrandMark />
          </Link>

          <div className="relative max-w-xl py-12">
            <p className="font-heading text-sm font-semibold text-primary">
              A deliberate learning rhythm
            </p>
            <h2 className="mt-4 max-w-lg text-balance font-heading text-4xl font-bold leading-[1.15] tracking-[-0.035em] text-foreground xl:text-5xl">
              Learn deliberately. Remember confidently.
            </h2>
            <p className="mt-5 max-w-lg text-lg leading-7 text-foreground-muted">
              Build lasting vocabulary through focused practice and well-timed review.
            </p>

            <ol className="mt-9 max-w-lg border-y border-primary/20">
              {learningSteps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-center gap-4 border-b border-primary/20 py-4 last:border-b-0"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-surface text-primary">
                    <CheckIcon className="size-4" />
                  </span>
                  <span className="font-heading text-base font-medium text-foreground">
                    <span className="sr-only">Step {index + 1}: </span>
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <p className="relative max-w-md text-sm leading-6 text-foreground-muted">
            Small, consistent sessions make strong vocabulary.
          </p>
        </section>

        <section className="flex min-h-dvh items-center justify-center bg-surface px-4 py-8 sm:px-8 lg:px-12 xl:px-16">
          <div className="w-full max-w-[30rem]">
            <Link
              href="/"
              aria-label="VocaForge home"
              className="mb-9 inline-flex rounded-[var(--radius-md)] lg:hidden"
            >
              <BrandMark />
            </Link>

            <p className="font-heading text-sm font-semibold text-primary">{eyebrow}</p>
            <h1 className="mt-3 text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
              {title}
            </h1>
            <p className="mt-3 max-w-md leading-7 text-foreground-muted">
              {description}
            </p>

            <div className="mt-8">{children}</div>
            <div className="mt-7 text-center text-sm leading-6 text-foreground-muted">
              {footer}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
