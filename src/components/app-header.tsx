import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { UserMenu } from "@/components/user-menu";

export function AppHeader({
  user,
}: {
  user?: { name: string; image: string | null } | null;
}) {
  return (
    <header className="relative z-[var(--z-navigation)] border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          aria-label="Trang học tập VocaForge"
          className="min-w-0 rounded-[var(--radius-md)]"
        >
          <BrandMark compactOnMobile />
        </Link>
        {user ? (
          <UserMenu name={user.name} image={user.image} />
        ) : (
          <nav aria-label="Tài khoản" className="flex items-center gap-2">
            <Link
              href="/login?next=/collections"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="hidden min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover sm:inline-flex"
            >
              Đăng ký
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
