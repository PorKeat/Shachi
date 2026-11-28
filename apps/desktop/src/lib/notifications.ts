import type { Section } from "@/stores/use-shell-store";

export type NotificationTone = "info" | "success" | "warning";

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  tone: NotificationTone;
  read: boolean;
  section?: Section;
}

export const appNotifications: AppNotification[] = [];

