import {
  Activity,
  ArrowLeftRight,
  Boxes,
  Container,
  Database,
  FolderOpen,
  FolderSync,
  SquareTerminal,
} from "@/components/ui/icons";
import type { AppIcon } from "@/components/ui/icons";
import type { HostTab } from "@/stores/use-shell-store";

export const hostTabOrder: HostTab[] = [
  "explorer",
  "terminal",
  "sftp",
  "monitoring",
  "databases",
  "docker",
  "kubernetes",
  "ports",
];

export const hostTabMeta: Record<
  HostTab,
  { label: string; icon: AppIcon; closeLabel: string }
> = {
  explorer: {
    label: "Project",
    icon: FolderOpen,
    closeLabel: "Close Project",
  },
  terminal: {
    label: "Terminal",
    icon: SquareTerminal,
    closeLabel: "Close terminal",
  },
  sftp: { label: "SFTP", icon: FolderSync, closeLabel: "Close SFTP" },
  monitoring: {
    label: "Monitoring",
    icon: Activity,
    closeLabel: "Close Monitoring",
  },
  databases: {
    label: "Databases",
    icon: Database,
    closeLabel: "Close Databases",
  },
  docker: { label: "Docker", icon: Container, closeLabel: "Close Docker" },
  kubernetes: {
    label: "Kubernetes",
    icon: Boxes,
    closeLabel: "Close Kubernetes",
  },
  ports: {
    label: "Port forwarding",
    icon: ArrowLeftRight,
    closeLabel: "Close Port forwarding",
  },
};
