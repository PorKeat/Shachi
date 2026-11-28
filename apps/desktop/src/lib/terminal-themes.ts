export type TerminalThemeId =
  | "shachi-dark"
  | "shachi-light"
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
    id: "shachi-dark",
    name: "Shachi Dark",
    description: "App + terminal",
    appTheme: "dark",
    colors: {
      bg: "#080f1b",
      text: "#dce6f1",
      muted: "#a5b5c7",
      subtle: "#73859a",
      accent: "#a6c9ea",
      success: "#61dfae",
      warning: "#f0c071",
      danger: "#f48895",
      border: "rgba(164, 190, 214, 0.15)",
      raised: "rgba(164, 190, 214, 0.06)",
      cursor: "#eef3f9",
    },
  },
  {
    id: "shachi-light",
    name: "Shachi Light",
    description: "App + terminal",
    appTheme: "light",
    colors: {
      bg: "#f6f9fc",
      text: "#223044",
      muted: "#53647a",
      subtle: "#63758a",
      accent: "#28608a",
      success: "#0f8a5f",
      warning: "#a55f0a",
      danger: "#c62f43",
      border: "rgba(11, 19, 34, 0.12)",
      raised: "rgba(11, 19, 34, 0.04)",
      cursor: "#0b1322",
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
  return theme === "light" ? "shachi-light" : "shachi-dark";
}
