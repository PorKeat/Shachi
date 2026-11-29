import {
  emptyCapabilities,
  type HostCapabilities,
} from "@/lib/host-capabilities";

export type ConnectionStatus = "online" | "degraded" | "offline";

export interface Connection {
  id: string;
  name: string;
  host: string;
  user: string;
  port: number;
  identityFile?: string;
  configPinned?: boolean;
  status: ConnectionStatus;
  group: string;
  tags: string[];
  latency: number;
  os: string;
  distro: string;
  region: string;
  uptime: string;
  cpu: number;
  memory: number;
  disk: number;
  lastUsed: string;
  fingerprint: string;
  shell: string;
  capabilities: HostCapabilities;
}

type ConnectionProfile = Pick<Connection, "id" | "name" | "host" | "user"> &
  Partial<Connection>;

export function createConnectionProfile(
  profile: ConnectionProfile,
): Connection {
  return {
    port: 22,
    status: "offline",
    group: "General",
    tags: [],
    latency: 0,
    os: "",
    distro: "",
    region: "",
    uptime: "",
    cpu: 0,
    memory: 0,
    disk: 0,
    lastUsed: "never",
    fingerprint: "",
    shell: "",
    capabilities: emptyCapabilities,
    ...profile,
  };
}

export function validateConnectionTarget(
  host: string,
  user: string,
  port: number,
): string | null {
  const trimmedHost = host.trim();
  const trimmedUser = user.trim();

  if (!trimmedHost) return "Host is required.";
  if (trimmedHost.length > 255) return "Host is too long.";
  if (trimmedHost.startsWith("-")) return "Host must not start with '-'.";
  if (!/^[A-Za-z0-9._:[\]-]+$/.test(trimmedHost)) {
    return "Host contains unsupported characters.";
  }

  if (!trimmedUser) return "User is required.";
  if (trimmedUser.length > 64) return "User is too long.";
  if (trimmedUser.startsWith("-")) return "User must not start with '-'.";
  if (!/^[A-Za-z0-9._-]+$/.test(trimmedUser)) {
    return "User contains unsupported characters.";
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return "Port must be between 1 and 65535.";
  }

  return null;
}
