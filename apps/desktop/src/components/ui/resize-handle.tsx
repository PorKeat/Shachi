"use client";

import { PanelResizeHandle } from "react-resizable-panels";
import { cn } from "@/lib/utils";

export function ResizeHandle({
  direction = "horizontal",
  className,
}: {
  direction?: "horizontal" | "vertical";
  className?: string;
}) {
  return (
    <PanelResizeHandle
      className={cn(
        "group relative z-10 shrink-0 bg-border transition-colors hover:bg-accent/70 focus-visible:bg-accent data-[resize-handle-state=drag]:bg-accent",
        direction === "horizontal"
          ? "w-px cursor-col-resize after:absolute after:inset-y-0 after:-left-1.5 after:w-4 after:content-['']"
          : "h-px cursor-row-resize after:absolute after:inset-x-0 after:-top-1.5 after:h-4 after:content-['']",
        className,
      )}
    />
  );
}
