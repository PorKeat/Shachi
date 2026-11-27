"use client";

import { MoreHorizontal } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatedMenu } from "@/components/ui/animated-menu";
import { cn } from "@/lib/utils";

export function PopoverMenu({
  label = "More actions",
  triggerLabel,
  children,
  className,
  align = "end",
  buttonClassName,
  icon: Icon = MoreHorizontal,
}: {
  label?: string;
  triggerLabel?: string;
  children: ReactNode;
  className?: string;
  align?: "start" | "end";
  buttonClassName?: string;
  icon?: LucideIcon;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-[8px] text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover",
          triggerLabel && "w-auto gap-2 px-3",
          open && "bg-surface-hover text-text",
          buttonClassName,
        )}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {triggerLabel && (
          <span className="whitespace-nowrap text-[16px]">{triggerLabel}</span>
        )}
      </button>

      <AnimatedMenu
        open={open}
        label={label}
        align={align}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(false);
        }}
        className="min-w-[190px] rounded-[8px] border border-border-strong bg-surface-raised p-1 shadow-[var(--shadow)]"
      >
        {children}
      </AnimatedMenu>
    </div>
  );
}

export function PopoverMenuItem({
  icon: Icon,
  children,
  onClick,
  danger = false,
  disabled = false,
}: {
  icon?: LucideIcon;
  children: ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-[5px] px-3 py-2 text-left text-[16px] transition-colors disabled:pointer-events-none disabled:opacity-40",
        danger
          ? "text-danger hover:bg-danger/10"
          : "text-muted hover:bg-surface-hover hover:text-text",
      )}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}

export function PopoverMenuLabel({ children }: { children: ReactNode }) {
  return (
    <div className="px-3 pb-1 pt-2 text-[16px] font-medium text-subtle">
      {children}
    </div>
  );
}

export function PopoverMenuSeparator() {
  return <div className="my-1 h-px bg-border" />;
}
