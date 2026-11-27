"use client";

import {
  Activity,
  ArrowLeftRight,
  Boxes,
  Container,
  Database,
  Server,
  Settings,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useShellStore, type Section } from "@/stores/use-shell-store";

const nav: Array<{ id: Section; label: string; icon: LucideIcon }> = [
  { id: "connections", label: "Hosts", icon: Server },
  { id: "ports", label: "Port forwarding", icon: ArrowLeftRight },
  { id: "databases", label: "Databases", icon: Database },
  { id: "docker", label: "Docker", icon: Container },
  { id: "kubernetes", label: "Kubernetes", icon: Boxes },
  { id: "monitoring", label: "Monitoring", icon: Activity },
];

export function AppSidebar() {
  const section = useShellStore((state) => state.section);
  const setSection = useShellStore((state) => state.setSection);

  return (
    <aside className="animate-pd-sidebar flex w-[216px] shrink-0 flex-col border-r border-border bg-sidebar">
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-2.5" aria-label="Main">
        {nav.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[16px] transition-colors",
                active
                  ? "bg-surface-hover text-text"
                  : "text-muted hover:bg-surface-hover/60 hover:text-text",
              )}
            >
              <Icon
                className={cn(
                  "h-[18px] w-[18px] shrink-0",
                  active ? "text-text" : "text-subtle",
                )}
                strokeWidth={1.8}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-border p-2">
        <button
          type="button"
          onClick={() => setSection("settings")}
          aria-current={section === "settings" ? "page" : undefined}
          className={cn(
            "flex h-10 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[16px] transition-colors",
            section === "settings"
              ? "bg-surface-hover text-text"
              : "text-muted hover:bg-surface-hover/60 hover:text-text",
          )}
        >
          <Settings
            className={cn(
              "h-[18px] w-[18px] shrink-0",
              section === "settings" ? "text-text" : "text-subtle",
            )}
            strokeWidth={1.8}
          />
          Settings
        </button>
      </div>
    </aside>
  );
}
