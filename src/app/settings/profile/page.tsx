import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { EditProfileForm } from "@/components/profile/edit-profile-form";
import {
  PencilIcon,
  ShieldCheckIcon,
  TargetIcon,
  UserIcon,
} from "@/components/icons";
import { getSessionUser } from "@/lib/server-auth";

export const metadata: Metadata = {
  title: "Chỉnh sửa hồ sơ",
  description: "Cập nhật tên hiển thị trên VocaForge.",
};

export default async function ProfileSettingsPage() {
  const { session, user } = await getSessionUser();

  if (!session) {
    redirect("/login?next=/settings/profile");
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

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <section className="border-b border-border pb-8 sm:pb-10">
          <p className="font-heading text-sm font-semibold text-primary">
            Cài đặt hồ sơ
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
            Chỉnh sửa hồ sơ
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
            Cập nhật tên hiển thị trong không gian học VocaForge. Email và các lựa chọn
            học tập của bạn sẽ không thay đổi.
          </p>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start">
          <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-8 lg:col-span-7">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
                <PencilIcon className="size-5" />
              </div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Thông tin hồ sơ
              </h2>
            </div>
            <div className="mt-7">
              <EditProfileForm initialName={user.name} email={user.email} />
            </div>
          </section>

          <aside className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-5 sm:p-8 lg:col-span-5">
            <div className="grid size-12 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
              <UserIcon className="size-6" />
            </div>
            <h2 className="mt-6 font-heading text-xl font-semibold text-foreground">
              Nội dung có thể thay đổi
            </h2>
            <p className="mt-3 leading-7 text-foreground-muted">
              Trong phiên bản này, bạn chỉ có thể cập nhật tên hiển thị. Việc thay đổi
              ảnh đại diện và email chưa được hỗ trợ; lựa chọn học tập được quản lý ở
              trang cài đặt riêng.
            </p>
            <div className="mt-6 border-t border-border pt-6">
              <Link
                href="/profile"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface px-4 text-sm font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle"
              >
                Xem trang cá nhân
              </Link>
              <Link
                href="/settings/learning"
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
              >
                <TargetIcon className="size-4" />
                Cài đặt học tập
              </Link>
              <Link
                href="/settings/security"
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] px-4 text-sm font-semibold text-primary transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft"
              >
                <ShieldCheckIcon className="size-4" />
                Đổi mật khẩu
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
