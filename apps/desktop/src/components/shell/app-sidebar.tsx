"use client";

import {
  Fingerprint,
  KeyRound,
  LoaderCircle,
  LogOut,
  ScrollText,
  Server,
  Settings,
} from "@/components/ui/icons";
import type { AppIcon } from "@/components/ui/icons";
import { LayoutGroup, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { OsIcon } from "@/components/ui/os-icon";
import { useAppReducedMotion } from "@/components/motion-preference";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { useDisconnectHost } from "@/hooks/use-disconnect-host";
import { useIsNativeBackend } from "@/hooks/use-is-native-backend";
import { hostTabMeta, hostTabOrder } from "@/lib/host-tabs";
import { MOTION_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCapabilityStore } from "@/stores/use-capability-store";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useKeyStore } from "@/stores/use-key-store";
import { useShellStore, type Section } from "@/stores/use-shell-store";

interface SidebarNavItem {
  id: Section;
  label: string;
  icon: AppIcon;
  checking?: boolean;
}

const workspaceNav: SidebarNavItem[] = [
  { id: "connections", label: "Hosts", icon: Server },
  { id: "keys", label: "SSH keys", icon: KeyRound },
  { id: "known-hosts", label: "Known hosts", icon: Fingerprint },
  { id: "logs", label: "Logs", icon: ScrollText },
];

export function AppSidebar() {
  const native = useIsNativeBackend();
  const section = useShellStore((state) => state.section);
  const setSection = useShellStore((state) => state.setSection);
  const hosts = useConnectionsStore((state) => state.hosts);
  const keys = useKeyStore((state) => state.keys);
  const connectedHost = useConnectedHost();
  const disconnectHost = useDisconnectHost();
  const connectedHostId = connectedHost?.id ?? "";
  const docker = useCapabilityStore(
    (state) => state.probes[connectedHostId]?.docker,
  );
  const kubernetes = useCapabilityStore(
    (state) => state.probes[connectedHostId]?.kubernetes,
  );
  const dockerChecking =
    Boolean(connectedHost) && (!docker || docker.status === "checking");
  const dockerAvailable =
    docker?.status === "ready" && docker.capability.available;
  const kubernetesChecking =
    Boolean(connectedHost) &&
    (!kubernetes || kubernetes.status === "checking");
  const kubernetesAvailable =
    kubernetes?.status === "ready" && kubernetes.capability.available;

  const workspaceItems = workspaceNav.filter(
    (item) => native || item.id !== "known-hosts",
  );

  const hostNav: SidebarNavItem[] = hostTabOrder.flatMap(
    (tab): SidebarNavItem[] => {
      const meta = hostTabMeta[tab];
      if (tab === "docker") {
        if (dockerChecking) {
          return [
            { id: tab, label: meta.label, icon: meta.icon, checking: true },
          ];
        }
        return dockerAvailable
          ? [{ id: tab, label: meta.label, icon: meta.icon }]
          : [];
      }
      if (tab === "kubernetes") {
        if (kubernetesChecking) {
          return [
            { id: tab, label: meta.label, icon: meta.icon, checking: true },
          ];
        }
        return kubernetesAvailable
          ? [{ id: tab, label: meta.label, icon: meta.icon }]
          : [];
      }
      return [{ id: tab, label: meta.label, icon: meta.icon }];
    },
  );

  const reduceMotion = useAppReducedMotion();
  const indicatorTransition = reduceMotion ? { duration: 0 } : MOTION_SPRING;
  const settingsActive = section === "settings";

  function renderNavItem(item: SidebarNavItem) {
    const Icon = item.icon;
    const active = section === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setSection(item.id)}
        aria-current={active && !item.checking ? "page" : undefined}
        aria-label={
          item.checking ? `${item.label}, checking availability` : undefined
        }
        disabled={item.checking}
        className={cn(
          "group relative flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[16px] transition-colors",
          item.checking
            ? "cursor-not-allowed text-subtle opacity-60"
            : active
              ? "text-text"
              : "text-muted hover:bg-surface-hover/50 hover:text-text",
        )}
      >
        {active && !item.checking && (
          <motion.span
            layoutId="sidebar-active"
            className="absolute inset-0 rounded-[10px] bg-accent/[0.08]"
            transition={indicatorTransition}
          >
            <span className="absolute top-1/2 left-1 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent" />
          </motion.span>
        )}
        <Icon
          className={cn(
            "relative z-10 h-[18px] w-[18px] shrink-0 transition-colors",
            active && !item.checking
              ? "text-accent"
              : "text-subtle group-hover:text-text",
          )}
        />
        <span className="relative z-10 min-w-0 flex-1 truncate">
          {item.label}
        </span>
        {item.id === "connections" && hosts.length > 0 && (
          <span className="relative z-10 font-mono text-[16px] text-subtle">
            {hosts.length}
          </span>
        )}
        {item.id === "keys" && keys.length > 0 && (
          <span className="relative z-10 font-mono text-[16px] text-subtle">
            {keys.length}
          </span>
        )}
        {item.checking && (
          <LoaderCircle
            aria-hidden="true"
            className="relative z-10 h-4 w-4 animate-spin text-subtle"
          />
        )}
      </button>
    );
  }

  return (
    <LayoutGroup id="app-sidebar">
      <aside className="flex h-full w-[232px] shrink-0 flex-col bg-sidebar">
        <div className="flex min-h-0 flex-1 flex-col">
          {connectedHost && (
            <div className="shrink-0 px-3 pt-3">
              <div className="rounded-[12px] bg-surface/80 p-3">
                <div className="flex items-center gap-2.5">
                  <div className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-accent">
                    <OsIcon
                      distro={connectedHost.distro}
                      os={connectedHost.os}
                      className="h-4 w-4"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="min-w-0 flex-1 truncate text-[16px] font-medium text-text">
                        {connectedHost.name}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        aria-label={`Disconnect from ${connectedHost.name}`}
                        title={`Disconnect from ${connectedHost.name}`}
                        onClick={() => disconnectHost(connectedHost)}
                      >
                        <LogOut className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex min-w-0 items-center gap-1.5 font-mono text-[16px] text-subtle">
                  <span className="truncate">
                    {connectedHost.user}@{connectedHost.host}
                  </span>
                  {connectedHost.latency > 0 && (
                    <span className="shrink-0">
                      · {connectedHost.latency} ms
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <nav
            className="pd-scroll flex-1 overflow-y-auto px-3 py-3"
            aria-label="Main"
            aria-busy={dockerChecking || kubernetesChecking}
          >
            {connectedHost && (
              <div role="group" aria-labelledby="host-nav-label">
                <div
                  id="host-nav-label"
                  className="mb-1.5 flex items-center gap-2 px-3"
                >
                  <span className="font-mono text-[16px] font-medium tracking-[0.12em] text-subtle uppercase">
                    This host
                  </span>
                </div>
                <div className="space-y-0.5">
                  {hostNav.map(renderNavItem)}
                </div>
              </div>
            )}

            <div
              className={connectedHost ? "mt-5" : undefined}
              role="group"
              aria-labelledby="workspace-nav-label"
            >
              <div
                id="workspace-nav-label"
                className="mb-1.5 flex items-center gap-2 px-3"
              >
                <span className="font-mono text-[16px] font-medium tracking-[0.12em] text-subtle uppercase">
                  General
                </span>
              </div>
              <div className="space-y-0.5">
                {workspaceItems.map(renderNavItem)}
              </div>
            </div>
          </nav>

          <div className="p-3">
            <button
              type="button"
              onClick={() => setSection("settings")}
              aria-current={settingsActive ? "page" : undefined}
              className={cn(
                "group relative flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[16px] transition-colors",
                settingsActive
                  ? "text-text"
                  : "text-muted hover:bg-surface-hover/50 hover:text-text",
              )}
            >
              {settingsActive && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-[10px] bg-accent/[0.08]"
                  transition={indicatorTransition}
                >
                  <span className="absolute top-1/2 left-1 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent" />
                </motion.span>
              )}
              <Settings
                className={cn(
                  "relative z-10 h-[18px] w-[18px] shrink-0 transition-colors",
                  settingsActive
                    ? "text-accent"
                    : "text-subtle group-hover:text-text",
                )}
              />
              <span className="relative z-10">Settings</span>
            </button>
          </div>
        </div>
        <span className="sr-only" role="status">
          {dockerChecking || kubernetesChecking
            ? [
                dockerChecking ? "Checking Docker availability." : "",
                kubernetesChecking
                  ? "Checking Kubernetes availability."
                  : "",
              ]
                .filter(Boolean)
                .join(" ")
            : ""}
        </span>
      </aside>
    </LayoutGroup>
  );
}
