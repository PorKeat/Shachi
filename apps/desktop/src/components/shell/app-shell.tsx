"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import {
  MotionPreferenceProvider,
  useAppReducedMotion,
} from "@/components/motion-preference";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { TerminalPane } from "@/components/terminal-pane";
import { CommandPalette } from "@/components/shell/command-palette";
import { Inspector } from "@/components/shell/inspector";
import { TopBar } from "@/components/shell/top-bar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConnectionsView } from "@/features/connections-view";
import { DatabaseView } from "@/features/database-view";
import { DockerView } from "@/features/docker-view";
import { KubernetesView } from "@/features/kubernetes-view";
import { KnownHostsView } from "@/features/known-hosts-view";
import { SshKeysView } from "@/features/ssh-keys-view";
import { LogsView } from "@/features/logs-view";
import { MonitoringView } from "@/features/monitoring-view";
import { PortsView } from "@/features/ports-view";
import { SettingsView } from "@/features/settings-view";
import { SftpView } from "@/features/sftp-view";
import { WorkspaceView } from "@/features/workspace-view";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { migrateLegacyStorage } from "@/lib/brand-storage";
import { MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useDatabaseStore } from "@/stores/use-database-store";
import { useKeyStore } from "@/stores/use-key-store";
import { useLogsStore } from "@/stores/use-logs-store";
import { useSnippetsStore } from "@/stores/use-snippets-store";
import { useCapabilityStore } from "@/stores/use-capability-store";
import {
  isHostTab,
  useShellStore,
  type HostTab,
} from "@/stores/use-shell-store";
import { isNativeBackend } from "@/services/native-backend";
import { listSshConfig } from "@/services/ssh-config";

function MainArea() {
  const section = useShellStore((state) => state.section);
  const hostTabs = useShellStore((state) => state.hostTabs);
  const connectedHost = useConnectedHost();
  const reduceMotion = useAppReducedMotion();
  const hostKey = connectedHost?.id ?? "none";
  const activeHostTab = isHostTab(section) ? section : null;

  function renderHostTab(tab: Exclude<HostTab, "terminal">) {
    const key = `${tab}-${hostKey}`;
    switch (tab) {
      case "explorer":
        return <WorkspaceView key={key} />;
      case "sftp":
        return <SftpView key={key} />;
      case "docker":
        return <DockerView key={key} />;
      case "kubernetes":
        return <KubernetesView key={key} />;
      case "monitoring":
        return <MonitoringView key={key} />;
      case "databases":
        return <DatabaseView key={key} />;
      case "ports":
        return <PortsView key={key} />;
    }
  }

  return (
    <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-bg">
      {hostTabs.map((tab) => {
        if (tab === "terminal") {
          return (
            <div
              key={`terminal-${hostKey}`}
              hidden={section !== "terminal"}
              aria-hidden={section !== "terminal"}
              className={cn(
                "h-full min-h-0",
                section === "terminal" && "animate-pd-fade",
              )}
            >
              <TerminalPane className="h-full" />
            </div>
          );
        }
        if (section !== tab) return null;
        return (
          <div
            key={`${tab}-${hostKey}`}
            className="animate-pd-fade h-full min-h-0"
          >
            {renderHostTab(tab)}
          </div>
        );
      })}

      {!activeHostTab && (
        <motion.div
          key={section}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.2, ease: MOTION_EASE }
          }
          className="flex h-full min-h-0 flex-col"
        >
          {section === "connections" && <ConnectionsView />}
          {section === "logs" && <LogsView />}
          {section === "known-hosts" && <KnownHostsView />}
          {section === "keys" && <SshKeysView />}
          {section === "settings" && <SettingsView />}
        </motion.div>
      )}
    </main>
  );
}

export function AppShell() {
  const section = useShellStore((state) => state.section);
  const setSection = useShellStore((state) => state.setSection);
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setActiveConnectionId = useShellStore(
    (state) => state.setActiveConnectionId,
  );
  const hosts = useConnectionsStore((state) => state.hosts);
  const sessionCounts = useConnectionsStore((state) => state.sessionCounts);
  const activeHost = hosts.find((host) => host.id === activeConnectionId);
  const connectedHost = useConnectedHost();
  const probeHostId = connectedHost?.id ?? activeConnectionId;
  const docker = useCapabilityStore(
    (state) => state.probes[probeHostId]?.docker,
  );
  const kubernetes = useCapabilityStore(
    (state) => state.probes[probeHostId]?.kubernetes,
  );
  const detectCapabilities = useCapabilityStore((state) => state.detect);
  const scanHostDatabases = useDatabaseStore((state) => state.scan);
  const inspectorOpen = useShellStore((state) => state.inspectorOpen);
  const sidebarOpen = useShellStore((state) => state.sidebarOpen);
  const toggleCommand = useShellStore((state) => state.toggleCommand);
  const toggleInspector = useShellStore((state) => state.toggleInspector);
  const toggleSidebar = useShellStore((state) => state.toggleSidebar);
  const openTerminal = useShellStore((state) => state.openTerminal);
  const closeHostTab = useShellStore((state) => state.closeHostTab);
  const motionEnabled = useShellStore((state) => state.motionEnabled);
  const reduceMotion = Boolean(useReducedMotion()) || !motionEnabled;

  useEffect(() => {
    migrateLegacyStorage();
    useShellStore.getState().hydrateTheme();
    useShellStore.getState().hydrateMotion();
    void Promise.all([
      useConnectionsStore.persist.rehydrate(),
      useKeyStore.persist.rehydrate(),
    ]).then(async () => {
      if (!isNativeBackend()) return;
      const hosts = useConnectionsStore.getState().hosts;
      if (hosts.length === 0) return;

      try {
        const config = await listSshConfig();
        for (const host of hosts) {
          // A profile edited in Shachi keeps the user's values. Config sync
          // only fills profiles that have not been manually saved.
          if (host.configPinned) continue;
          const fromConfig = host.tags.includes("ssh-config");
          const byName = config.hosts.find(
            (entry) => entry.alias.toLowerCase() === host.name.toLowerCase(),
          );
          const byAliasHost = config.hosts.find(
            (entry) => entry.alias.toLowerCase() === host.host.toLowerCase(),
          );
          const byAddress = config.hosts.filter(
            (entry) =>
              entry.hostName === host.host && entry.port === host.port,
          );
          const byNameAddress =
            byName &&
            byName.hostName === host.host &&
            byName.port === host.port
              ? byName
              : undefined;
          // Alias-named profiles always defer to the SSH config. Imported
          // profiles can also be matched by their HostName when the profile
          // name differs from the alias.
          const match = fromConfig
            ? byName ??
              byAliasHost ??
              (byAddress.length === 1 ? byAddress[0] : undefined)
            : byAliasHost ?? byNameAddress;
          if (!match) continue;
          const identityFile = match.identityFile ?? host.identityFile;
          if (match.identityFile) {
            useKeyStore.getState().ensureKey(match.identityFile);
          }
          // An explicit user overrides ~/.ssh/config. Keep alias hosts aligned
          // with the config user, port, and key so IdentityFile and
          // IdentitiesOnly are applied without a password prompt.
          if (
            match.alias !== host.host ||
            match.user !== host.user ||
            match.port !== host.port ||
            identityFile !== host.identityFile
          ) {
            useConnectionsStore.getState().updateHost({
              ...host,
              host: match.alias,
              user: match.user,
              port: match.port,
              identityFile,
            });
          }
        }
      } catch {
        // Config may be unavailable; existing profiles stay usable.
      }
    });
    void useSnippetsStore.persist.rehydrate();
    void useLogsStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!activeHost && hosts.length > 0) {
      setActiveConnectionId(hosts[0].id);
    }
  }, [activeHost, hosts, setActiveConnectionId]);

  useEffect(() => {
    document.documentElement.dataset.motion = motionEnabled ? "on" : "off";
  }, [motionEnabled]);

  useEffect(() => {
    if (activeHost) detectCapabilities(activeHost);
  }, [activeHost, detectCapabilities]);

  useEffect(() => {
    if (!connectedHost || !isNativeBackend()) return;
    scanHostDatabases(connectedHost);
  }, [connectedHost, scanHostDatabases]);

  useEffect(() => {
    const workspaceId = connectedHost?.id ?? "";
    const state = useConnectionsStore.getState();
    for (const host of state.hosts) {
      const live =
        host.id === workspaceId || (state.sessionCounts[host.id] ?? 0) > 0;
      if (!live && host.status === "online") {
        state.updateHost({ ...host, status: "offline" });
      }
    }
  }, [connectedHost, sessionCounts]);

  useEffect(() => {
    if (connectedHost) return;
    if (
      section === "docker" ||
      section === "kubernetes" ||
      section === "monitoring" ||
      section === "databases" ||
      section === "ports"
    ) {
      setSection("connections");
    }
  }, [connectedHost, section, setSection]);

  useEffect(() => {
    if (
      section === "docker" &&
      docker?.status === "ready" &&
      !docker.capability.available
    ) {
      closeHostTab("docker");
      toast({
        title: "Docker not available",
        description: connectedHost
          ? `Docker is not installed on ${connectedHost.name}, so the tab was closed.`
          : "Select a host first.",
        tone: "warning",
      });
    }
    if (
      section === "kubernetes" &&
      kubernetes?.status === "ready" &&
      !kubernetes.capability.available
    ) {
      closeHostTab("kubernetes");
      toast({
        title: "Kubernetes not available",
        description: connectedHost
          ? `No Kubernetes context is available on ${connectedHost.name}, so the tab was closed.`
          : "Select a host first.",
        tone: "warning",
      });
    }
  }, [closeHostTab, connectedHost, docker, kubernetes, section]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const modifier = event.metaKey || event.ctrlKey;
      if (!modifier) return;
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        toggleCommand();
      }
      if (key === "i") {
        event.preventDefault();
        toggleInspector();
      }
      if (key === "b") {
        event.preventDefault();
        toggleSidebar();
      }
      if (key === "t") {
        event.preventDefault();
        if (!useShellStore.getState().sftpHostId) {
          toast({
            title: "Connect to a host first",
            description: "The terminal opens inside a host workspace.",
            tone: "info",
          });
          return;
        }
        openTerminal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openTerminal, toggleCommand, toggleInspector, toggleSidebar]);

  const showInspector =
    inspectorOpen &&
    section !== "settings" &&
    section !== "logs" &&
    section !== "known-hosts" &&
    section !== "keys" &&
    section !== "databases";
  const panelTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: MOTION_EASE };

  return (
    <MotionPreferenceProvider reduced={reduceMotion}>
      <TooltipProvider>
        <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-bg text-text">
          <TopBar />
          <div className="flex min-h-0 flex-1">
            <AnimatePresence initial={false}>
              {sidebarOpen && (
                <motion.div
                  key="sidebar"
                  initial={reduceMotion ? false : { width: 0, opacity: 0 }}
                  animate={{ width: 232, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={panelTransition}
                  className="shrink-0 overflow-hidden"
                >
                  <AppSidebar />
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex min-w-0 flex-1">
              <MainArea />
              <AnimatePresence initial={false}>
                {showInspector && (
                  <motion.div
                    key="inspector"
                    initial={reduceMotion ? false : { width: 0, opacity: 0 }}
                    animate={{ width: 340, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={panelTransition}
                    className="shrink-0 overflow-hidden"
                  >
                    <div className="h-full w-[340px]">
                      <Inspector key={section} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <CommandPalette />
          <Toaster />
        </div>
      </TooltipProvider>
    </MotionPreferenceProvider>
  );
}
