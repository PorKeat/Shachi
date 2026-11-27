export type TerminalThemeId =
  | "pengudeck-dark"
  | "pengudeck-light"
  | "graphite"
  | "midnight"
  | "evergreen"
  | "paper";

export interface TerminalTheme {
  id: TerminalThemeId;
  name: string;
  description: string;
  appTheme?: "dark" | "light";
  colors: {
    bg: string;
    text: string;
    muted: string;
    subtle: string;
    accent: string;
    success: string;
    warning: string;
    danger: string;
    border: string;
    raised: string;
    cursor: string;
  };
}

export const terminalThemes: TerminalTheme[] = [
  {
    id: "pengudeck-dark",
    name: "PenguDeck Dark",
    description: "App + terminal",
    appTheme: "dark",
    colors: {
      bg: "#0e1117",
      text: "#cdd6e2",
      muted: "#9aa6b6",
      subtle: "#6f7b8c",
      accent: "#7fb0ff",
      success: "#5ad9a5",
      warning: "#e8b45f",
      danger: "#f07c88",
      border: "rgba(255, 255, 255, 0.10)",
      raised: "rgba(255, 255, 255, 0.035)",
      cursor: "#e6edf7",
    },
  },
  {
    id: "pengudeck-light",
    name: "PenguDeck Light",
    description: "App + terminal",
    appTheme: "light",
    colors: {
      bg: "#f7f9fc",
      text: "#263449",
      muted: "#526076",
      subtle: "#6c7a8f",
      accent: "#2563eb",
      success: "#0f8a5f",
      warning: "#a55f0a",
      danger: "#c62f43",
      border: "rgba(15, 23, 42, 0.12)",
      raised: "rgba(15, 23, 42, 0.04)",
      cursor: "#0f172a",
    },
  },
  {
    id: "graphite",
    name: "Graphite",
    description: "Terminal only",
    colors: {
      bg: "#14161a",
      text: "#e4e5e8",
      muted: "#a4a7ae",
      subtle: "#7b7f88",
      accent: "#94b8ff",
      success: "#6fd7a6",
      warning: "#e2b56b",
      danger: "#ef8b96",
      border: "rgba(255, 255, 255, 0.10)",
      raised: "rgba(255, 255, 255, 0.04)",
      cursor: "#ffffff",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "Terminal only",
    colors: {
      bg: "#0b1220",
      text: "#d4e2f7",
      muted: "#92a5c2",
      subtle: "#667c99",
      accent: "#6ea8ff",
      success: "#66d9b0",
      warning: "#e6b45e",
      danger: "#f0808c",
      border: "rgba(130, 170, 255, 0.16)",
      raised: "rgba(130, 170, 255, 0.06)",
      cursor: "#e6f0ff",
    },
  },
  {
    id: "evergreen",
    name: "Evergreen",
    description: "Terminal only",
    colors: {
      bg: "#101813",
      text: "#d6e6da",
      muted: "#9eb3a3",
      subtle: "#708876",
      accent: "#7fd3a0",
      success: "#6be0a4",
      warning: "#e3b86a",
      danger: "#ef8b96",
      border: "rgba(170, 220, 190, 0.12)",
      raised: "rgba(170, 220, 190, 0.05)",
      cursor: "#e8f5ec",
    },
  },
  {
    id: "paper",
    name: "Paper",
    description: "Terminal only",
    colors: {
      bg: "#fbfaf7",
      text: "#2b2a26",
      muted: "#5c5a54",
      subtle: "#77736b",
      accent: "#2563eb",
      success: "#0f8a5f",
      warning: "#a55f0a",
      danger: "#c62f43",
      border: "rgba(43, 42, 38, 0.12)",
      raised: "rgba(43, 42, 38, 0.04)",
      cursor: "#2b2a26",
    },
  },
];

export function getTerminalTheme(id: TerminalThemeId): TerminalTheme {
  return (
    terminalThemes.find((theme) => theme.id === id) ??
    terminalThemes[0]
  );
}

export function terminalThemeForAppTheme(theme: "dark" | "light"): TerminalThemeId {
  return theme === "light" ? "pengudeck-light" : "pengudeck-dark";
}
