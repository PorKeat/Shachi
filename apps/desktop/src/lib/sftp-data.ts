export type FileKind = "folder" | "file";

export interface FileEntry {
  id: string;
  name: string;
  kind: FileKind;
  modified: string;
  size: string;
}

export const localSftpFiles: FileEntry[] = [
  {
    id: "local-chrome-apps",
    name: "Chrome Apps.localized",
    kind: "folder",
    modified: "9/8/2026, 10:31 AM",
    size: "—",
  },
  {
    id: "local-project-notes",
    name: "project-notes.md",
    kind: "file",
    modified: "9/8/2026, 9:14 AM",
    size: "18 KB",
  },
  {
    id: "local-screenshot",
    name: "sftp-preview.png",
    kind: "file",
    modified: "9/7/2026, 4:22 PM",
    size: "1.2 MB",
  },
];

export const remoteSftpFiles: FileEntry[] = [
  {
    id: "remote-apps",
    name: "apps",
    kind: "folder",
    modified: "9/8/2026, 10:24 AM",
    size: "—",
  },
  {
    id: "remote-backups",
    name: "backups",
    kind: "folder",
    modified: "9/7/2026, 2:10 AM",
    size: "—",
  },
  {
    id: "remote-deploy",
    name: "deploy.log",
    kind: "file",
    modified: "9/8/2026, 10:28 AM",
    size: "12 KB",
  },
  {
    id: "remote-compose",
    name: "docker-compose.yml",
    kind: "file",
    modified: "9/5/2026, 7:42 PM",
    size: "2 KB",
  },
  {
    id: "remote-package",
    name: "package.json",
    kind: "file",
    modified: "9/4/2026, 3:05 PM",
    size: "4 KB",
  },
];
