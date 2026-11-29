import { invoke } from "@tauri-apps/api/core";

export interface RemoteFileEntry {
  name: string;
  path: string;
  kind: "file" | "folder";
  size: string;
  modified: string;
}

export interface RemoteListResult {
  path: string;
  files: RemoteFileEntry[];
}

export interface RemoteFileContent {
  path: string;
  content: string;
  truncated: boolean;
}

export interface RemoteTarget {
  host: string;
  port: number;
  user: string;
  identityFile?: string;
}

export async function listRemoteFiles(
  target: RemoteTarget,
  path: string,
): Promise<RemoteListResult> {
  return invoke<RemoteListResult>("remote_files_list", {
    request: { ...target, path },
  });
}

export async function readRemoteFile(
  target: RemoteTarget,
  path: string,
): Promise<RemoteFileContent> {
  return invoke<RemoteFileContent>("remote_file_read", {
    request: { ...target, path },
  });
}

export async function listLocalFiles(
  path?: string,
): Promise<RemoteListResult> {
  return invoke<RemoteListResult>("local_files_list", { path });
}
