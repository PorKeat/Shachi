"use client";

import type { CSSProperties } from "react";
import {
  CheckCircle2,
  Info,
  LoaderCircle,
  OctagonX,
  TriangleAlert,
} from "@/components/ui/icons";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useShellStore } from "@/stores/use-shell-store";

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useShellStore((state) => state.theme);

  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      offset={24}
      gap={8}
      closeButton
      className="toaster group"
      icons={{
        success: <CheckCircle2 className="h-4 w-4 text-success" />,
        info: <Info className="h-4 w-4 text-signal" />,
        warning: <TriangleAlert className="h-4 w-4 text-warning" />,
        error: <OctagonX className="h-4 w-4 text-danger" />,
        loading: <LoaderCircle className="h-4 w-4 animate-spin text-accent" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "flex items-start gap-2.5 rounded-[10px] border border-border-strong bg-surface-raised p-4 text-text shadow-[var(--shadow)]",
          title: "text-[16px] font-medium text-text",
          description: "mt-0.5 text-[16px] leading-6 text-muted",
          icon: "mt-0.5 shrink-0",
          content: "min-w-0 flex-1",
        },
      }}
      style={
        {
          "--normal-bg": "var(--surface-raised)",
          "--normal-text": "var(--text)",
          "--normal-border": "var(--border-strong)",
          "--success-bg": "var(--surface-raised)",
          "--success-text": "var(--text)",
          "--success-border": "var(--border-strong)",
          "--error-bg": "var(--surface-raised)",
          "--error-text": "var(--text)",
          "--error-border": "var(--border-strong)",
          "--warning-bg": "var(--surface-raised)",
          "--warning-text": "var(--text)",
          "--warning-border": "var(--border-strong)",
          "--info-bg": "var(--surface-raised)",
          "--info-text": "var(--text)",
          "--info-border": "var(--border-strong)",
          "--border-radius": "10px",
          "--width": "380px",
        } as CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
