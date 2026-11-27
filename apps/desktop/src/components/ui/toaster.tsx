"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { useToastStore } from "@/stores/use-toast-store";
import { cn } from "@/lib/utils";

const icons = {
  success: CheckCircle2,
  warning: TriangleAlert,
  info: Info,
};

const tones = {
  success: "text-success",
  warning: "text-warning",
  info: "text-signal",
};

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-6 right-6 z-[70] flex w-[380px] flex-col gap-2"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const Icon = icons[item.tone];
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
              className="pointer-events-auto flex items-start gap-2.5 rounded-[10px] border border-border-strong bg-surface-raised p-4 shadow-[var(--shadow)]"
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tones[item.tone])} />
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-medium text-text">{item.title}</div>
                {item.description && (
                  <div className="mt-0.5 text-[16px] leading-6 text-muted">
                    {item.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="rounded p-0.5 text-subtle transition-colors hover:text-text"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
