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

export interface WriteSshKeyRequest {
  path: string;
  content: string;
}

export interface WrittenSshKey {
  path: string;
  keyType: string;
}

export async function discoverSshKeys(): Promise<SshKeyDiscoveryResult> {
  return invoke<SshKeyDiscoveryResult>("ssh_keys_discover");
}

export async function writeSshKey(
  request: WriteSshKeyRequest,
): Promise<WrittenSshKey> {
  return invoke<WrittenSshKey>("ssh_key_write", { request });
}
