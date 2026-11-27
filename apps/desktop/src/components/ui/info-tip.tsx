"use client";

import { Info, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatedMenu } from "@/components/ui/animated-menu";
import { cn } from "@/lib/utils";

export function InfoTip({
  label,
  children,
  align = "start",
  className,
}: {
  label: string;
  children: ReactNode;
  align?: "start" | "end";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const id = useId().replace(/:/g, "");
  const tooltipId = `${id}-tooltip`;
  const dialogId = `${id}-dialog`;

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
    <span ref={containerRef} className={cn("group relative inline-flex", className)}>
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-describedby={tooltipId}
        onClick={() => setOpen((value) => !value)}
        className="flex h-6 w-6 items-center justify-center rounded-full text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover"
      >
        <Info className="h-4 w-4" />
      </button>

      <span
        id={tooltipId}
        role="tooltip"
        className={cn(
          "pointer-events-none absolute bottom-full z-50 mb-2 w-64 rounded-[8px] border border-border-strong bg-surface-raised p-3 text-left text-[16px] leading-6 text-muted opacity-0 shadow-[var(--shadow)] transition-opacity",
          align === "end" ? "right-0" : "left-0",
          !open && "group-hover:opacity-100 group-focus-within:opacity-100",
        )}
      >
        {children}
      </span>

      <AnimatedMenu
        open={open}
        label={`${label} details`}
        role="dialog"
        id={dialogId}
        align={align}
        className="w-72 rounded-[10px] border border-border-strong bg-surface-raised p-3 shadow-[var(--shadow)]"
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 text-[16px] leading-6 text-muted">
            {children}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close info"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-subtle hover:bg-surface-hover hover:text-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </AnimatedMenu>
    </span>
  );
}
