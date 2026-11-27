"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { MouseEventHandler, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AnimatedMenu({
  open,
  label,
  align = "end",
  role = "menu",
  id,
  activeDescendant,
  className,
  onClick,
  children,
}: {
  open: boolean;
  label: string;
  align?: "start" | "end";
  role?: "menu" | "listbox" | "dialog";
  id?: string;
  activeDescendant?: string;
  className?: string;
  onClick?: MouseEventHandler<HTMLDivElement>;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="menu"
          id={id}
          role={role}
          aria-label={label}
          aria-activedescendant={activeDescendant}
          onClick={onClick}
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: -6, scale: 0.96 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            reduceMotion
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  y: -4,
                  scale: 0.98,
                  transition: { duration: 0.1, ease: "easeOut" },
                }
          }
          transition={
            reduceMotion
              ? { duration: 0.01 }
              : { type: "spring", stiffness: 520, damping: 34, mass: 0.7 }
          }
          className={cn(
            "absolute top-full z-50 mt-1 origin-top will-change-transform",
            align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left",
            className,
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
