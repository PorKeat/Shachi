import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-[6px] border border-border bg-surface-raised px-2 font-mono text-[16px] text-muted",
        className,
      )}
      {...props}
    />
  );
}
