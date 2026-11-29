"use client";

import { create } from "zustand";
import {
  getTerminalTheme,
  terminalThemeForAppTheme,
  terminalThemes,
  type TerminalThemeId,
} from "@/lib/terminal-themes";

export type Section =
  | "connections"
  | "explorer"
  | "sftp"
  | "terminal"
  | "databases"
  | "docker"
  | "kubernetes"
  | "monitoring"
  | "ports"
  | "keys"
  | "logs"
  | "known-hosts"
  | "settings";

export type HostTab = Extract<
  Section,
  | "explorer"
  | "terminal"
  | "sftp"
  | "databases"
  | "docker"
  | "kubernetes"
  | "monitoring"
  | "ports"
>;

const HOST_TAB_SET = new Set<Section>([
  "explorer",
  "terminal",
  "sftp",
  "databases",
  "docker",
  "kubernetes",
  "monitoring",
  "ports",
]);

export function isHostTab(section: Section): section is HostTab {
  return HOST_TAB_SET.has(section);
}

function withHostTab(tabs: HostTab[], tab: HostTab) {
  return tabs.includes(tab) ? tabs : [...tabs, tab];
}

export type Theme = "dark" | "light";

export type SettingsSection =
  | "appearance"
  | "terminal"
  | "security"
  | "keybindings"
  | "updates"
  | "about";

function applyTheme(theme: Theme) {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = theme;
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem("shachi-theme", theme);
  }
}

function applyTerminalTheme(id: TerminalThemeId) {
  if (typeof document === "undefined") return;
  const theme = getTerminalTheme(id);
  const root = document.documentElement;
  root.style.setProperty("--terminal-bg", theme.colors.bg);
  root.style.setProperty("--terminal-text", theme.colors.text);
  root.style.setProperty("--terminal-muted", theme.colors.muted);
  root.style.setProperty("--terminal-subtle", theme.colors.subtle);
  root.style.setProperty("--terminal-accent", theme.colors.accent);
  root.style.setProperty("--terminal-success", theme.colors.success);
  root.style.setProperty("--terminal-warning", theme.colors.warning);
  root.style.setProperty("--terminal-danger", theme.colors.danger);
  root.style.setProperty("--terminal-border", theme.colors.border);
  root.style.setProperty("--terminal-raised", theme.colors.raised);
  root.style.setProperty("--terminal-cursor", theme.colors.cursor);
}

function isTerminalThemeId(value: string | null): value is TerminalThemeId {
  return terminalThemes.some((theme) => theme.id === value);
}

interface ShellState {
  section: Section;
  setSection: (section: Section) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  hydrateTheme: () => void;
  motionEnabled: boolean;
  setMotionEnabled: (enabled: boolean) => void;
  hydrateMotion: () => void;
  terminalTheme: TerminalThemeId;
  setTerminalTheme: (theme: TerminalThemeId) => void;
  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  toggleCommand: () => void;
  newHostOpen: boolean;
  newHostSession: number;
  openNewHost: () => void;
  closeNewHost: () => void;
  activeConnectionId: string;
  setActiveConnectionId: (id: string) => void;
  sftpHostId: string | null;
  setSftpHostId: (id: string | null) => void;
  hostTabs: HostTab[];
  openHostTab: (tab: HostTab) => void;
  closeHostTab: (tab: HostTab) => void;
  connectTo: (id: string) => void;
  openFiles: () => void;
  openSftp: (hostId?: string) => void;
  openTerminal: () => void;
  disconnectRemote: () => void;
  openRemoteFile: () => void;
  settingsSection: SettingsSection;
  setSettingsSection: (section: SettingsSection) => void;
  dockerTab: "containers" | "images" | "volumes" | "networks";
  setDockerTab: (tab: "containers" | "images" | "volumes" | "networks") => void;
  selectedContainerId: string;
  setSelectedContainerId: (id: string) => void;
  selectedPodName: string;
  setSelectedPodName: (name: string) => void;
}

export const useShellStore = create<ShellState>((set, get) => ({
  section: "connections",
  setSection: (section) => {
    if (!isHostTab(section)) {
      set({ section });
      return;
    }
    if (section === "explorer") {
      get().openFiles();
      return;
    }
    if (section === "sftp") {
      get().openSftp();
      return;
    }
    if (section === "terminal") {
      get().openTerminal();
      return;
    }
    get().openHostTab(section);
  },

  motionEnabled: true,
  setMotionEnabled: (motionEnabled) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("shachi-motion", motionEnabled ? "on" : "off");
    }
    set({ motionEnabled });
  },
  hydrateMotion: () => {
    if (typeof window === "undefined") return;
    const saved =
      window.localStorage.getItem("shachi-motion") ??
      window.localStorage.getItem("pengudeck-motion");
    set({ motionEnabled: saved !== "off" });
  },

  theme: "dark",
  setTheme: (theme) => {
    const terminalTheme = terminalThemeForAppTheme(theme);
    applyTheme(theme);
    applyTerminalTheme(terminalTheme);
    set({ theme, terminalTheme });
  },
  toggleTheme: () => {
    const theme = get().theme === "dark" ? "light" : "dark";
    const terminalTheme = terminalThemeForAppTheme(theme);
    applyTheme(theme);
    applyTerminalTheme(terminalTheme);
    set({ theme, terminalTheme });
  },
  hydrateTheme: () => {
    if (typeof window === "undefined") return;
    const saved =
      window.localStorage.getItem("shachi-theme") ??
      window.localStorage.getItem("pengudeck-theme");
    const theme: Theme = saved === "light" ? "light" : "dark";
    let savedTerminal =
      window.localStorage.getItem("shachi-terminal-theme") ??
      window.localStorage.getItem("pengudeck-terminal-theme");
    if (savedTerminal === "pengudeck-dark") savedTerminal = "shachi-dark";
    if (savedTerminal === "pengudeck-light") savedTerminal = "shachi-light";
    let terminalTheme: TerminalThemeId = isTerminalThemeId(savedTerminal)
      ? savedTerminal
      : terminalThemeForAppTheme(theme);
    const selected = getTerminalTheme(terminalTheme);
    if (selected.appTheme && selected.appTheme !== theme) {
      terminalTheme = terminalThemeForAppTheme(theme);
    }
    applyTheme(theme);
    applyTerminalTheme(terminalTheme);
    set({ theme, terminalTheme });
  },
  terminalTheme: "shachi-dark",
  setTerminalTheme: (terminalTheme) => {
    const selected = getTerminalTheme(terminalTheme);
    applyTerminalTheme(terminalTheme);
    window.localStorage.setItem("shachi-terminal-theme", terminalTheme);
    if (selected.appTheme && selected.appTheme !== get().theme) {
      applyTheme(selected.appTheme);
      set({ theme: selected.appTheme, terminalTheme });
      return;
    }
    set({ terminalTheme });
  },

  inspectorOpen: false,
  setInspectorOpen: (open) => set({ inspectorOpen: open }),
  toggleInspector: () => set((state) => ({ inspectorOpen: !state.inspectorOpen })),
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
  toggleCommand: () => set((state) => ({ commandOpen: !state.commandOpen })),
  newHostOpen: false,
  newHostSession: 0,
  openNewHost: () =>
    set((state) => ({
      newHostOpen: true,
      newHostSession: state.newHostSession + 1,
    })),
  closeNewHost: () => set({ newHostOpen: false }),

  activeConnectionId: "",
  setActiveConnectionId: (id) => set({ activeConnectionId: id }),
  sftpHostId: null as string | null,
  hostTabs: [],
  setSftpHostId: (sftpHostId) => set({ sftpHostId }),
  openHostTab: (tab) => {
    const state = get();
    if (!state.sftpHostId) return;
    set({
      hostTabs: withHostTab(state.hostTabs, tab),
      section: tab,
      inspectorOpen: false,
    });
  },
  closeHostTab: (tab) => {
    const state = get();
    const index = state.hostTabs.indexOf(tab);
    if (index === -1) return;
    const hostTabs = state.hostTabs.filter((item) => item !== tab);
    if (hostTabs.length === 0) {
      set({
        hostTabs,
        section: "connections",
        sftpHostId: null,
        inspectorOpen: false,
      });
      return;
    }
    if (state.section !== tab) {
      set({ hostTabs });
      return;
    }
    const next = hostTabs[Math.min(index, hostTabs.length - 1)];
    set({ hostTabs, section: next, inspectorOpen: false });
  },
  connectTo: (id) => {
    set({
      activeConnectionId: id,
      sftpHostId: id,
      hostTabs: ["explorer", "terminal", "sftp"],
      section: "terminal",
      inspectorOpen: false,
    });
  },
  openFiles: () => {
    get().openHostTab("explorer");
  },
  openSftp: (hostId) => {
    const state = get();
    const nextHostId = hostId ?? state.sftpHostId;
    if (!nextHostId) return;
    const switching =
      hostId !== undefined && hostId !== state.sftpHostId;
    set({
      activeConnectionId: hostId ?? state.activeConnectionId,
      sftpHostId: nextHostId,
      hostTabs: switching
        ? ["sftp"]
        : withHostTab(state.hostTabs, "sftp"),
      section: "sftp",
      inspectorOpen: false,
    });
  },
  openTerminal: () => {
    get().openHostTab("terminal");
  },
  disconnectRemote: () =>
    set({
      section: "connections",
      hostTabs: [],
      sftpHostId: null,
      inspectorOpen: false,
    }),
  openRemoteFile: () => {
    get().openHostTab("explorer");
  },

  settingsSection: "appearance",
  setSettingsSection: (section) => set({ settingsSection: section }),

  dockerTab: "containers",
  setDockerTab: (dockerTab) => set({ dockerTab }),
  selectedContainerId: "c1",
  setSelectedContainerId: (selectedContainerId) => set({ selectedContainerId }),
  selectedPodName: "api-7d8f9c6b5-4kx2m",
  setSelectedPodName: (selectedPodName) => set({ selectedPodName }),
}));
