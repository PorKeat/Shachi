import { invoke } from "@tauri-apps/api/core";
import type { RemoteTarget } from "@/services/remote-files";

export interface DetectedDatabase {
  id: string;
  engine: "postgresql" | "mysql" | "mariadb" | "redis" | "mongodb";
  label: string;
  version?: string;
  status: "running" | "installed";
  address: string;
  host: string;
  port?: number;
  socket?: string;
  client?: string;
  clientCommand?: string;
  processRunning: boolean;
  portListening: boolean;
}

export interface DatabaseScanResult {
  databases: DetectedDatabase[];
  durationMs: number;
}

export async function scanDatabases(
  target: RemoteTarget,
): Promise<DatabaseScanResult> {
  return invoke<DatabaseScanResult>("ssh_database_scan", {
    request: { ...target, timeoutSecs: 10 },
  });
}
