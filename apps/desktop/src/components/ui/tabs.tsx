"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: number;
}

export function Tabs({
  items,
  value,
  onValueChange,
  className,
}: {
  items: TabItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex h-12 shrink-0 items-center gap-1 border-b border-border px-4", className)}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onValueChange(item.id)}
            className={cn(
              "flex h-full items-center gap-1.5 border-b-2 px-3.5 text-[16px] font-medium transition-colors",
              active
                ? "border-accent text-text"
                : "border-transparent text-muted hover:text-text",
            )}
          >
            {item.icon}
            {item.label}
            {typeof item.count === "number" && (
              <span className="rounded-[5px] bg-surface-hover px-1.5 py-0.5 text-[16px] text-subtle">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
