"use client";

import { useEffect } from "react";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { CommandPalette } from "@/components/shell/command-palette";
import { Inspector } from "@/components/shell/inspector";
import { TopBar } from "@/components/shell/top-bar";
import { Toaster } from "@/components/ui/toaster";
import { ConnectionsView } from "@/features/connections-view";
import { DatabaseView } from "@/features/database-view";
import { DebugView } from "@/features/debug-view";
import { DockerView } from "@/features/docker-view";
import { GitView } from "@/features/git-view";
import { KubernetesView } from "@/features/kubernetes-view";
import { MonitoringView } from "@/features/monitoring-view";
import { PortsView } from "@/features/ports-view";
import { SettingsView } from "@/features/settings-view";
import { SftpView } from "@/features/sftp-view";
import { WorkspaceView } from "@/features/workspace-view";
import { useShellStore } from "@/stores/use-shell-store";

function MainArea() {
  const section = useShellStore((state) => state.section);
  return (
    <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-bg">
      <div key={section} className="animate-pd-fade flex h-full min-h-0 flex-col">
        {(section === "explorer" || section === "terminal") && <WorkspaceView />}
        {section === "sftp" && <SftpView />}
        {section === "connections" && <ConnectionsView />}
        {section === "databases" && <DatabaseView />}
        {section === "git" && <GitView />}
        {section === "docker" && <DockerView />}
        {section === "kubernetes" && <KubernetesView />}
        {section === "monitoring" && <MonitoringView />}
        {section === "debug" && <DebugView />}
        {section === "ports" && <PortsView />}
        {section === "settings" && <SettingsView />}
      </div>
    </main>
  );
}

export function AppShell() {
  const section = useShellStore((state) => state.section);
  const inspectorOpen = useShellStore((state) => state.inspectorOpen);
  const sidebarOpen = useShellStore((state) => state.sidebarOpen);
  const toggleCommand = useShellStore((state) => state.toggleCommand);
  const toggleInspector = useShellStore((state) => state.toggleInspector);
  const toggleSidebar = useShellStore((state) => state.toggleSidebar);
  const openTerminal = useShellStore((state) => state.openTerminal);

  useEffect(() => {
    useShellStore.getState().hydrateTheme();
  }, []);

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
        openTerminal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openTerminal, toggleCommand, toggleInspector, toggleSidebar]);

  const showInspector = inspectorOpen && section !== "settings";

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-bg text-text">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        {sidebarOpen && <AppSidebar />}
        <div className="flex min-w-0 flex-1">
          <MainArea />
          {showInspector && (
            <div className="w-[340px] shrink-0">
              <Inspector key={section} />
            </div>
          )}
        </div>
      </div>
      <CommandPalette />
      <Toaster />
    </div>
  );
}
