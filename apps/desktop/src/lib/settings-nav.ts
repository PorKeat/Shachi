import {
  Download,
  Info,
  Keyboard,
  Palette,
  ShieldCheck,
  SquareTerminal,
} from "@/components/ui/icons";
import type { SettingsSection } from "@/stores/use-shell-store";

export interface SettingsNavItem {
  id: SettingsSection;
  label: string;
  description: string;
  icon: typeof Palette;
}

export const settingsNav: SettingsNavItem[] = [
  {
    id: "appearance",
    label: "Appearance",
    description: "Theme, motion, and accent.",
    icon: Palette,
  },
  {
    id: "terminal",
    label: "Terminal",
    description: "Preview font, cursor, and buffer settings.",
    icon: SquareTerminal,
  },
  {
    id: "security",
    label: "Security",
    description: "Host verification, credentials, and session safety.",
    icon: ShieldCheck,
  },
  {
    id: "keybindings",
    label: "Keybindings",
    description: "Keyboard shortcuts for the command deck.",
    icon: Keyboard,
  },
  {
    id: "updates",
    label: "Updates",
    description: "Version and release channel.",
    icon: Download,
  },
  {
    id: "about",
    label: "About",
    description: "About Shachi and its resources.",
    icon: Info,
  },
];
