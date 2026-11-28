"use client";

import { MoreHorizontal } from "@/components/ui/icons";
import type { AppIcon } from "@/components/ui/icons";
import type { ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  icon?: AppIcon;
}) {
  return (
    <div className={cn("relative", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-[8px] text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover focus-visible:text-text data-[state=open]:bg-surface-hover data-[state=open]:text-text",
              triggerLabel && "w-auto gap-2 px-3",
              buttonClassName,
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {triggerLabel && (
              <span className="whitespace-nowrap text-[16px]">
                {triggerLabel}
              </span>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={align}
          className="min-w-[190px] rounded-[8px] border border-border-strong bg-surface-raised p-1 shadow-[var(--shadow)]"
        >
          {children}
        </DropdownMenuContent>
      </DropdownMenu>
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
  icon?: AppIcon;
  children: ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <DropdownMenuItem
      variant={danger ? "destructive" : "default"}
      disabled={disabled}
      onSelect={() => onClick?.()}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </DropdownMenuItem>
  );
}

export function PopoverMenuLabel({ children }: { children: ReactNode }) {
  return <DropdownMenuLabel>{children}</DropdownMenuLabel>;
}

export function PopoverMenuSeparator() {
  return <DropdownMenuSeparator />;
}
