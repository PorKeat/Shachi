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
  | "git"
  | "docker"
  | "kubernetes"
  | "monitoring"
  | "debug"
  | "ports"
  | "settings";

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
    window.localStorage.setItem("pengudeck-theme", theme);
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
  activeConnectionId: string;
  setActiveConnectionId: (id: string) => void;
  sftpHostId: string | null;
  setSftpHostId: (id: string | null) => void;
  sftpTabOpen: boolean;
  closeSftpTab: () => void;
  projectTabOpen: boolean;
  openProjectTab: () => void;
  connectTo: (id: string) => void;
  openFiles: () => void;
  openSftp: (hostId?: string) => void;
  openTerminal: () => void;
  settingsSection: SettingsSection;
  setSettingsSection: (section: SettingsSection) => void;
  dockerTab: "containers" | "images" | "volumes" | "networks";
  setDockerTab: (tab: "containers" | "images" | "volumes" | "networks") => void;
  selectedContainerId: string;
  setSelectedContainerId: (id: string) => void;
  selectedPodName: string;
  setSelectedPodName: (name: string) => void;
  selectedGitPath: string;
  setSelectedGitPath: (path: string) => void;
  databaseTable: string;
  setDatabaseTable: (name: string) => void;
  activeDatabaseId: string;
  setActiveDatabaseId: (id: string) => void;
}

export const useShellStore = create<ShellState>((set, get) => ({
  section: "connections",
  setSection: (section) => {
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
    set({ section, sidebarOpen: true });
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
    const saved = window.localStorage.getItem("pengudeck-theme");
    const theme: Theme = saved === "light" ? "light" : "dark";
    const savedTerminal = window.localStorage.getItem("pengudeck-terminal-theme");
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
  terminalTheme: "pengudeck-dark",
  setTerminalTheme: (terminalTheme) => {
    const selected = getTerminalTheme(terminalTheme);
    applyTerminalTheme(terminalTheme);
    window.localStorage.setItem("pengudeck-terminal-theme", terminalTheme);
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

  activeConnectionId: "prod-api-01",
  setActiveConnectionId: (id) => set({ activeConnectionId: id }),
  sftpHostId: null as string | null,
  sftpTabOpen: true,
  projectTabOpen: false,
  setSftpHostId: (sftpHostId) => set({ sftpHostId }),
  openProjectTab: () => set({ projectTabOpen: true }),
  closeSftpTab: () => {
    const active = get().section === "sftp";
    const projectOpen = get().projectTabOpen;
    set({
      sftpTabOpen: false,
      ...(active
        ? projectOpen
          ? { section: "explorer", sidebarOpen: false, inspectorOpen: false }
          : { section: "connections", sidebarOpen: true, inspectorOpen: false }
        : {}),
    });
  },
  connectTo: (id) => {
    set({
      activeConnectionId: id,
      projectTabOpen: true,
      section: "terminal",
      sidebarOpen: false,
      inspectorOpen: false,
    });
  },
  openFiles: () => {
    set({
      section: "explorer",
      projectTabOpen: true,
      sidebarOpen: false,
      inspectorOpen: false,
    });
  },
  openSftp: (hostId) => {
    set({
      ...(hostId
        ? { activeConnectionId: hostId, sftpHostId: hostId, projectTabOpen: true }
        : {}),
      section: "sftp",
      sftpTabOpen: true,
      sidebarOpen: false,
      inspectorOpen: false,
    });
  },
  openTerminal: () => {
    set({
      section: "terminal",
      sidebarOpen: false,
      inspectorOpen: false,
    });
  },

  settingsSection: "appearance",
  setSettingsSection: (section) => set({ settingsSection: section }),

  dockerTab: "containers",
  setDockerTab: (dockerTab) => set({ dockerTab }),
  selectedContainerId: "c1",
  setSelectedContainerId: (selectedContainerId) => set({ selectedContainerId }),
  selectedPodName: "api-7d8f9c6b5-4kx2m",
  setSelectedPodName: (selectedPodName) => set({ selectedPodName }),
  selectedGitPath: "src/app/page.tsx",
  setSelectedGitPath: (selectedGitPath) => set({ selectedGitPath }),
  databaseTable: "users",
  setDatabaseTable: (databaseTable) => set({ databaseTable }),
  activeDatabaseId: "prod-postgres",
  setActiveDatabaseId: (activeDatabaseId) => set({ activeDatabaseId }),
}));
