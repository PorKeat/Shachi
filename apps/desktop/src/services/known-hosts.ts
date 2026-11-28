import { invoke } from "@tauri-apps/api/core";

export interface KnownHostEntry {
  host: string;
  keyType: string;
  fingerprint: string;
  hashed: boolean;
  marker?: string;
  line: number;
}

export interface KnownHostsResult {
  path: string;
  entries: KnownHostEntry[];
  truncated: boolean;
}

export async function listKnownHosts(): Promise<KnownHostsResult> {
  return invoke<KnownHostsResult>("known_hosts_list");
}
