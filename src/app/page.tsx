import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";

const learningLoop = [
  {
    number: "01",
    title: "Khám phá",
    description: "Tìm những từ vựng tiếng Anh hữu ích trong ngữ cảnh.",
  },
  {
    number: "02",
    title: "Luyện tập",
    description: "Củng cố khả năng ghi nhớ bằng các bài tập tập trung.",
  },
  {
    number: "03",
    title: "Ôn tập",
    description: "Ôn lại từ vào thời điểm việc luyện tập mang lại hiệu quả cao nhất.",
  },
  {
    number: "04",
    title: "Tiến bộ",
    description: "Xây dựng vốn từ mà bạn có thể tự tin sử dụng.",
  },
] as const;

const learningStages = [
  {
    title: "Từ vựng là trọng tâm",
    description:
      "Luôn đặt từ, nghĩa và cách dùng của từ ở trung tâm mỗi bước học.",
  },
  {
    title: "Luyện tập có mục tiêu",
    description:
      "Dùng phương pháp chủ động gợi nhớ để vượt qua mức nhận biết và củng cố khả năng sử dụng từ.",
  },
  {
    title: "Ôn tập có chủ đích",
    description:
      "Ôn lại theo thời gian để từ vựng mới được ghi nhớ lâu hơn.",
  },
] as const;

export default function Home() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <nav
          aria-label="Điều hướng công khai"
          className="mx-auto flex max-w-[75rem] items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8"
        >
          <Link href="/" aria-label="Trang chủ VocaForge" className="rounded-[var(--radius-md)]">
            <BrandMark compactOnMobile />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-2 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle sm:px-4"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-primary px-2 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover sm:px-4"
            >
              Tạo tài khoản
            </Link>
          </div>
        </nav>
      </header>

      <main id="main-content">
        <section className="border-b border-border bg-surface">
          <div className="mx-auto grid max-w-[75rem] items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-24">
            <div className="lg:col-span-7 lg:pr-8">
              <p className="font-heading text-sm font-semibold text-primary">
                Học từ vựng tiếng Anh có mục tiêu
              </p>
              <h1 className="mt-5 max-w-[42rem] text-balance font-heading text-[2.5rem] font-bold leading-[1.2] tracking-[-0.04em] text-foreground sm:text-5xl sm:leading-[1.15] lg:text-[3.5rem] lg:leading-[4rem]">
                Biến mỗi từ mới thành vốn từ của chính bạn.
              </h1>
              <p className="mt-6 max-w-[40rem] text-lg leading-7 text-foreground-muted">
                Khám phá từ vựng hữu ích, luyện tập bằng phương pháp chủ động gợi nhớ và
                ôn lại đúng lúc để ghi nhớ bền lâu.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
                >
                  Tạo tài khoản
                  <ArrowRightIcon className="size-5" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface px-5 font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle"
                >
                  Đăng nhập
                </Link>
              </div>
            </div>

            <aside
              aria-label="Chu trình học của VocaForge"
              className="relative border-y border-border bg-primary-soft px-5 py-2 sm:px-7 lg:col-span-5 lg:ml-4 lg:rounded-[var(--radius-xl)] lg:border"
            >
              <div className="absolute bottom-0 left-8 top-0 w-px bg-primary/15" aria-hidden="true" />
              <ol className="relative divide-y divide-primary/20">
                {learningLoop.map((step) => (
                  <li key={step.number} className="grid grid-cols-[2.25rem_1fr] gap-4 py-5">
                    <span className="pt-0.5 font-heading text-xs font-semibold tracking-[0.12em] text-primary">
                      {step.number}
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">{step.title}</h2>
                      <p className="mt-1 text-sm leading-6 text-foreground-muted">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </section>

        <section className="mx-auto max-w-[70rem] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <p className="font-heading text-sm font-semibold text-primary">Cách hoạt động</p>
              <h2 className="mt-3 max-w-md text-balance text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
                Lộ trình rõ ràng từ khám phá đến ghi nhớ bền vững.
              </h2>
            </div>

            <div className="border-t border-border lg:col-span-7">
              {learningStages.map((stage, index) => (
                <article
                  key={stage.title}
                  className="grid gap-3 border-b border-border py-6 sm:grid-cols-[2.5rem_1fr] sm:gap-5"
                >
                  <span className="font-heading text-sm font-semibold text-primary">
                    0{index + 1}
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">{stage.title}</h3>
                    <p className="mt-2 max-w-xl leading-7 text-foreground-muted">
                      {stage.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-surface-subtle">
          <div className="mx-auto flex max-w-[70rem] flex-col gap-8 px-4 py-12 sm:px-6 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-8">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <CheckIcon className="size-5" />
                <span>Không gian tập trung để xây dựng vốn từ bền vững</span>
              </div>
              <h2 className="mt-3 text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground">
                Sẵn sàng bắt đầu?
              </h2>
              <p className="mt-2 leading-7 text-foreground-muted">
                Tạo tài khoản và đưa việc luyện từ vựng có chủ đích vào thói quen hằng
                ngày của bạn.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover"
            >
              Tạo tài khoản
              <ArrowRightIcon className="size-5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-surface">
        <div className="mx-auto flex max-w-[75rem] flex-col gap-3 px-4 py-8 text-sm text-foreground-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <BrandMark />
          <p>Luyện tập có chủ đích để ghi nhớ từ vựng tiếng Anh bền lâu.</p>
        </div>
      </footer>
    </div>
  );
}
