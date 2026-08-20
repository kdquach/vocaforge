"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { ChevronDownIcon, UserIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { ProfileAvatar } from "@/components/profile/profile-avatar";

export function UserMenu({ name, image }: { name: string; image: string | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleFocusIn(event: FocusEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((current) => !current)}
        className="flex min-h-11 max-w-36 items-center gap-2 rounded-[var(--radius-md)] border border-transparent px-1.5 py-1 text-left transition-colors duration-[var(--motion-fast)] hover:border-border hover:bg-surface-subtle sm:max-w-64 sm:gap-3 sm:px-2"
      >
        <ProfileAvatar name={name} image={image} size="compact" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold leading-5 text-foreground">
            {name}
          </span>
          <span className="hidden text-xs leading-4 text-foreground-muted sm:block">
            Tài khoản học viên
          </span>
        </span>
        <ChevronDownIcon
          className={`size-4 shrink-0 text-foreground-muted transition-transform duration-[var(--motion-fast)] ${isOpen ? "rotate-180" : ""}`}
        />
        <span className="sr-only">{isOpen ? "Đóng" : "Mở"} menu tài khoản</span>
      </button>

      {isOpen ? (
        <div
          id={menuId}
          className="absolute right-0 top-[calc(100%+0.5rem)] z-[var(--z-dropdown)] w-64 rounded-[var(--radius-lg)] border border-border bg-surface-elevated p-2 shadow-[var(--shadow-md)]"
        >
          <p className="truncate px-3 pb-2 pt-1 text-xs font-semibold text-foreground-muted">
            Đang đăng nhập với tên {name}
          </p>
          <nav aria-label="Thao tác tài khoản" className="border-t border-border pt-2">
            <Link
              href="/profile"
              onClick={() => setIsOpen(false)}
              className="flex min-h-11 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm font-semibold text-foreground transition-colors duration-[var(--motion-fast)] hover:bg-primary-soft hover:text-primary"
            >
              <UserIcon className="size-5" />
              Trang cá nhân
            </Link>
            <div className="mt-1 border-t border-border pt-1">
              <LogoutButton variant="menu" />
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
