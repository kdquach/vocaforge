"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { LogOutIcon } from "@/components/icons";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-validation";

export function LogoutButton({ variant = "default" }: { variant?: "default" | "menu" }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const logoutStarted = useRef(false);

  async function handleLogout() {
    if (logoutStarted.current) {
      return;
    }

    logoutStarted.current = true;
    setIsPending(true);
    setErrorMessage("");

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setErrorMessage(getAuthErrorMessage(error, "logout"));
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch (error: unknown) {
      setErrorMessage(getAuthErrorMessage(error, "logout"));
    } finally {
      logoutStarted.current = false;
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={handleLogout}
        disabled={isPending}
        aria-busy={isPending}
        className={
          variant === "menu"
            ? "inline-flex min-h-11 w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 text-left text-sm font-semibold text-error-foreground transition-colors duration-[var(--motion-fast)] hover:bg-error-soft disabled:bg-surface-subtle disabled:text-foreground-disabled"
            : "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border-strong bg-surface px-4 text-sm font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle disabled:border-border disabled:bg-surface-subtle disabled:text-foreground-disabled"
        }
      >
        {isPending ? (
          <span
            className="size-4 animate-spin rounded-full border-2 border-foreground-disabled/40 border-t-foreground-muted"
            aria-hidden="true"
          />
        ) : (
          <LogOutIcon className="size-4" />
        )}
        <span>{isPending ? "Đang đăng xuất..." : "Đăng xuất"}</span>
      </button>
      {errorMessage ? (
        <p
          role="alert"
          aria-live="assertive"
          className={
            variant === "menu"
              ? "max-w-64 px-3 text-left text-sm leading-5 text-error-foreground"
              : "max-w-64 text-right text-sm leading-5 text-error-foreground"
          }
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
