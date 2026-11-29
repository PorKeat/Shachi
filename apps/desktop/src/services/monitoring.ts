import { invoke } from "@tauri-apps/api/core";
import type { RemoteTarget } from "@/services/remote-files";

export interface MonitorDisk {
  filesystem: string;
  mount: string;
  usedPercent: number;
  usedBytes: number;
  totalBytes: number;
}

export interface MonitorProcess {
  pid: number;
  name: string;
  user: string;
  cpu: number;
  memory: number;
  state: string;
}

export interface MonitorSnapshot {
  cpuPercent: number;
  cpuCores: number;
  loadAverage: string;
  memoryPercent: number;
  memoryUsedBytes: number;
  memoryTotalBytes: number;
  diskPercent: number;
  diskUsedBytes: number;
  diskTotalBytes: number;
  networkRxBytesPerSec: number;
  networkTxBytesPerSec: number;
  uptimeSeconds: number;
  disks: MonitorDisk[];
  processes: MonitorProcess[];
  durationMs: number;
}

export async function readMonitorSnapshot(
  target: RemoteTarget,
): Promise<MonitorSnapshot> {
  return invoke<MonitorSnapshot>("ssh_monitor_snapshot", {
    request: { ...target, timeoutSecs: 12 },
  });
}
