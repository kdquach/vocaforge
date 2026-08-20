import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { UserMenu } from "@/components/user-menu";

export function AppHeader({
  user,
}: {
  user: { name: string; image: string | null };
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
        <UserMenu name={user.name} image={user.image} />
      </div>
    </header>
  );
}
