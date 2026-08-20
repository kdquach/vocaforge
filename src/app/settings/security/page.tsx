import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { ShieldCheckIcon } from "@/components/icons";
import { getSessionUser } from "@/lib/server-auth";

export default async function SecuritySettingsPage() {
  const { session, user } = await getSessionUser();

  if (!session) {
    redirect("/login?next=/settings/security");
  }

  if (!user || user.status !== "ACTIVE") {
    redirect("/login?error=account-unavailable");
  }

  if (!user.emailVerified) {
    redirect("/verify-email");
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppHeader user={{ name: user.name, image: user.image }} />

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <section className="border-b border-border pb-8 sm:pb-10">
          <p className="font-heading text-sm font-semibold text-primary">
            Bảo mật tài khoản
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-10 tracking-[-0.03em] text-foreground sm:text-4xl sm:leading-[3rem]">
            Đổi mật khẩu
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-7 text-foreground-muted">
            Xác nhận mật khẩu hiện tại, sau đó chọn mật khẩu mới cho tài khoản
            VocaForge.
          </p>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start">
          <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-8 lg:col-span-7">
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Thông tin mật khẩu
            </h2>
            <p className="mt-2 leading-7 text-foreground-muted">
              Mật khẩu được hệ thống xác thực VocaForge xử lý an toàn và không bao giờ
              hiển thị sau khi bạn rời biểu mẫu này.
            </p>
            <div className="mt-7">
              <ChangePasswordForm />
            </div>
          </section>

          <aside className="rounded-[var(--radius-lg)] border border-border bg-surface-subtle p-5 sm:p-8 lg:col-span-5">
            <div className="grid size-12 place-items-center rounded-[var(--radius-md)] bg-primary-soft text-primary">
              <ShieldCheckIcon className="size-6" />
            </div>
            <h2 className="mt-6 font-heading text-xl font-semibold text-foreground">
              Điều gì xảy ra tiếp theo?
            </h2>
            <p className="mt-3 leading-7 text-foreground-muted">
              Sau khi đổi mật khẩu thành công, các phiên VocaForge khác sẽ bị đăng xuất.
              Thiết bị này nhận phiên mới để bạn có thể tiếp tục an toàn.
            </p>
            <dl className="mt-6 border-t border-border pt-6">
              <dt className="text-sm font-semibold text-foreground-muted">
                Đang đăng nhập bằng
              </dt>
              <dd className="mt-1 break-all font-semibold text-foreground">
                {user.email}
              </dd>
            </dl>
          </aside>
        </div>
      </main>
    </div>
  );
}
