"use client";

import { Info, X } from "@/components/ui/icons";
import { useState, type ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  const [tooltipOpen, setTooltipOpen] = useState(false);

  function close() {
    setOpen(false);
    setTooltipOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setOpen(true);
        else close();
      }}
    >
      <Tooltip
        open={open ? false : tooltipOpen}
        onOpenChange={setTooltipOpen}
      >
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`About ${label}`}
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover focus-visible:text-text",
                className,
              )}
            >
              <Info className="h-4 w-4" />
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" align={align} className="pointer-events-none">
          {children}
        </TooltipContent>
      </Tooltip>

      <PopoverContent side="top" align={align} className="w-72 p-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 text-[16px] leading-6 text-muted">
            {children}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close info"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover focus-visible:text-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
