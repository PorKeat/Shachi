import { invoke } from "@tauri-apps/api/core";

export interface SshConfigHost {
  alias: string;
  hostName: string;
  user: string;
  port: number;
  identityFile?: string;
  source: string;
}

export interface SshConfigResult {
  path: string;
  hosts: SshConfigHost[];
  skippedPatterns: number;
}

export async function listSshConfig(): Promise<SshConfigResult> {
  return invoke<SshConfigResult>("ssh_config_list");
}
