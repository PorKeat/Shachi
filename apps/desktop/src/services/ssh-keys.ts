import { invoke } from "@tauri-apps/api/core";

export interface DiscoveredSshKey {
  name: string;
  path: string;
  keyType: string;
}

export interface SshKeyDiscoveryResult {
  directory: string;
  keys: DiscoveredSshKey[];
}

export async function discoverSshKeys(): Promise<SshKeyDiscoveryResult> {
  return invoke<SshKeyDiscoveryResult>("ssh_keys_discover");
}
