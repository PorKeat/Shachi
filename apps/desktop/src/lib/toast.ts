"use client";

import { toast as sonnerToast } from "sonner";

export type ToastTone = "success" | "warning" | "info" | "error";

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
}

export function toast({ title, description, tone = "info" }: ToastInput) {
  const options = description ? { description } : undefined;

  if (tone === "success") {
    sonnerToast.success(title, options);
    return;
  }

  if (tone === "warning") {
    sonnerToast.warning(title, options);
    return;
  }

  if (tone === "error") {
    sonnerToast.error(title, options);
    return;
  }

  sonnerToast.info(title, options);
}
