"use client";

import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderSync,
  HardDrive,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  Server,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Panel, PanelGroup } from "react-resizable-panels";
import { ConnectDialog } from "@/components/connect-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SkeletonRows, Spinner } from "@/components/ui/loading";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { StatusDot } from "@/components/ui/status-dot";
import { connections, type Connection } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

type FileKind = "folder" | "file";

interface FileEntry {
  id: string;
  name: string;
  kind: FileKind;
  modified: string;
  size: string;
}

interface DragState {
  file: FileEntry;
  origin: "local" | "remote";
}

const localSeed: FileEntry[] = [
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

const remoteSeed: FileEntry[] = [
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

function FileTypeIcon({ kind }: { kind: FileKind }) {
  if (kind === "folder") {
    return <FolderOpen className="h-4.5 w-4.5 shrink-0 text-signal" />;
  }
  return <HardDrive className="h-4.5 w-4.5 shrink-0 text-subtle" />;
}

function FileRow({
  file,
  side,
  enabled,
  onTransfer,
  onDragStart,
  onDragEnd,
}: {
  file: FileEntry;
  side: "local" | "remote";
  enabled: boolean;
  onTransfer: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  return (
    <div
      draggable={enabled}
      onDragStart={(event) => {
        if (!enabled) {
          event.preventDefault();
          return;
        }
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(
          "application/x-pengudeck-file",
          JSON.stringify({ file, origin: side }),
        );
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "group flex min-h-[52px] items-center gap-3 border-b border-border/50 px-4 py-2 transition-colors last:border-b-0 hover:bg-surface-hover/50",
        enabled && "cursor-grab active:cursor-grabbing",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <FileTypeIcon kind={file.kind} />
        <span className="truncate text-[16px] text-text">{file.name}</span>
      </div>
      <span className="hidden w-[150px] shrink-0 truncate text-[16px] text-subtle xl:block">
        {file.modified}
      </span>
      <span className="w-[80px] shrink-0 text-right font-mono text-[16px] text-subtle">
        {file.size}
      </span>
      <span className="hidden w-[80px] shrink-0 text-[16px] capitalize text-subtle xl:block">
        {file.kind}
      </span>
      <div className="flex w-9 shrink-0 justify-end">
        <button
          type="button"
          disabled={!enabled}
          onClick={onTransfer}
          aria-label={
            side === "local"
              ? `Upload ${file.name} to remote`
              : `Download ${file.name} to local`
          }
          title={
            side === "local"
              ? "Upload to remote"
              : "Download to local"
          }
          className="flex h-8 w-8 items-center justify-center rounded-[5px] text-subtle opacity-0 transition-all hover:bg-surface-hover hover:text-text focus-visible:opacity-100 disabled:pointer-events-none group-hover:opacity-100"
        >
          {side === "local" ? (
            <ArrowRight className="h-4 w-4" />
          ) : (
            <ArrowLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

function FileTableHeader() {
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b border-border bg-surface/40 px-4 text-[16px] font-medium text-subtle">
      <span className="min-w-0 flex-1">Name</span>
      <span className="hidden w-[150px] shrink-0 xl:block">Date modified</span>
      <span className="w-[80px] shrink-0 text-right">Size</span>
      <span className="hidden w-[80px] shrink-0 xl:block">Kind</span>
      <span className="w-9 shrink-0" />
    </div>
  );
}

function PaneDropOverlay({ side }: { side: "local" | "remote" }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-accent/[0.04] ring-2 ring-inset ring-accent/50">
      <div className="rounded-[8px] border border-dashed border-accent/50 bg-surface-raised px-5 py-3 text-[16px] text-accent shadow-[var(--shadow)]">
        Drop to {side === "remote" ? "upload" : "download"}
      </div>
    </div>
  );
}

export function SftpView() {
  const sftpHostId = useShellStore((state) => state.sftpHostId);
  const setSftpHostId = useShellStore((state) => state.setSftpHostId);
  const openProjectTab = useShellStore((state) => state.openProjectTab);
  const setActiveConnectionId = useShellStore((state) => state.setActiveConnectionId);
  const setSection = useShellStore((state) => state.setSection);
  const [localFiles, setLocalFiles] = useState<FileEntry[]>(localSeed);
  const [remoteFiles, setRemoteFiles] = useState<FileEntry[]>(remoteSeed);
  const [hostSearch, setHostSearch] = useState("");
  const [dragging, setDragging] = useState<DragState | null>(null);
  const [dropTarget, setDropTarget] = useState<"local" | "remote" | null>(null);
  const [connectTarget, setConnectTarget] = useState<Connection | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const host = connections.find((connection) => connection.id === sftpHostId);
  const remotePath = host ? `/home/${host.user}/apps` : "/";

  const filteredHosts = useMemo(() => {
    const query = hostSearch.trim().toLowerCase();
    if (!query) return connections;
    return connections.filter((connection) =>
      `${connection.name} ${connection.host} ${connection.user} ${connection.tags.join(" ")}`
        .toLowerCase()
        .includes(query),
    );
  }, [hostSearch]);

  function refreshLocal() {
    setLocalFiles([...localSeed]);
    toast({ title: "Local files refreshed", tone: "info" });
  }

  function addLocalFolder() {
    setLocalFiles((current) => [
      {
        id: `local-folder-${Date.now()}`,
        name: "untitled folder",
        kind: "folder",
        modified: "Just now",
        size: "—",
      },
      ...current,
    ]);
    toast({ title: "Folder created", description: "untitled folder", tone: "success" });
  }

  function transfer(file: FileEntry, from: "local" | "remote") {
    if (from === "local" && !host) {
      toast({
        title: "Select a host first",
        description: "Connect to a host before uploading files.",
        tone: "warning",
      });
      return;
    }
    if (from === "local") {
      setLocalFiles((current) => current.filter((item) => item.id !== file.id));
      setRemoteFiles((current) => [
        {
          ...file,
          id: `remote-${Date.now()}`,
          modified: "Just now",
        },
        ...current,
      ]);
      toast({
        title: "Uploaded",
        description: `${file.name} → ${host?.name}`,
        tone: "success",
      });
    } else {
      setRemoteFiles((current) => current.filter((item) => item.id !== file.id));
      setLocalFiles((current) => [
        {
          ...file,
          id: `local-${Date.now()}`,
          modified: "Just now",
        },
        ...current,
      ]);
      toast({
        title: "Downloaded",
        description: `${file.name} → Local`,
        tone: "success",
      });
    }
    setDragging(null);
    setDropTarget(null);
  }

  function dropOn(side: "local" | "remote", event: React.DragEvent) {
    event.preventDefault();
    const raw = event.dataTransfer.getData("application/x-pengudeck-file");
    if (raw) {
      try {
        const payload = JSON.parse(raw) as DragState;
        if (payload.origin !== side) {
          transfer(payload.file, payload.origin);
        }
      } catch {
        // Ignore malformed drag payloads.
      }
    }
    setDragging(null);
    setDropTarget(null);
  }

  function handleDragOver(side: "local" | "remote", event: React.DragEvent) {
    if (!dragging || dragging.origin === side) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTarget(side);
  }

  return (
    <div className="flex h-full min-h-0">
      <PanelGroup
        direction="horizontal"
        autoSaveId="pengudeck-sftp-panes"
        className="h-full min-h-0"
      >
        <Panel defaultSize={50} minSize={28} className="min-h-0">
      <section
        className="relative flex h-full min-w-0 flex-col"
        onDragOver={(event) => handleDragOver("local", event)}
        onDrop={(event) => dropOn("local", event)}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
          <div className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-muted">
            <Monitor className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[18px] font-medium text-text">Local</h2>
            <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[16px] text-subtle">
              <span>Users</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <span>alexkgm</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate text-text">Applications</span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Refresh local files"
              onClick={refreshLocal}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="New local folder"
              onClick={addLocalFolder}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <FileTableHeader />
        <div className="pd-scroll min-h-0 flex-1">
          {localFiles.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              side="local"
              enabled
              onTransfer={() => transfer(file, "local")}
              onDragStart={() => setDragging({ file, origin: "local" })}
              onDragEnd={() => {
                setDragging(null);
                setDropTarget(null);
              }}
            />
          ))}
          {localFiles.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[16px] text-subtle">
              <Folder className="h-6 w-6" />
              This folder is empty
            </div>
          )}
        </div>
        {dropTarget === "local" && <PaneDropOverlay side="local" />}
      </section>
        </Panel>

        <ResizeHandle />

        <Panel defaultSize={50} minSize={28} className="min-h-0">
      <section
        className="relative flex h-full min-w-0 flex-col"
        onDragOver={(event) => handleDragOver("remote", event)}
        onDrop={(event) => dropOn("remote", event)}
      >
        {host ? (
          <>
            <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
              <div className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-accent/30 text-accent">
                <Server className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-[18px] font-medium text-text">
                    {host.name}
                  </h2>
                  <StatusDot status={host.status} pulse={host.status === "online"} />
                </div>
                <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[16px] text-subtle">
                  <span className="truncate font-mono">
                    {host.user}@{host.host}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate text-text">{remotePath}</span>
                </div>
              </div>
              <div className="ml-auto flex items-center gap-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSftpHostId(null);
                    setRemoteFiles(remoteSeed);
                    setRemoteLoading(false);
                  }}
                >
                  <X className="h-4 w-4" />
                  Change host
                </Button>
              </div>
            </div>
            <FileTableHeader />
            {remoteLoading ? (
              <div className="min-h-0 flex-1 p-4" aria-busy="true" aria-live="polite">
                <div className="mb-3 flex items-center gap-2 text-[16px] text-subtle">
                  <Spinner />
                  Loading remote files…
                </div>
                <SkeletonRows rows={5} />
              </div>
            ) : (
              <div className="pd-scroll min-h-0 flex-1">
                {remoteFiles.map((file) => (
                  <FileRow
                    key={file.id}
                    file={file}
                    side="remote"
                    enabled
                    onTransfer={() => transfer(file, "remote")}
                    onDragStart={() => setDragging({ file, origin: "remote" })}
                    onDragEnd={() => {
                      setDragging(null);
                      setDropTarget(null);
                    }}
                  />
                ))}
                {remoteFiles.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[16px] text-subtle">
                    <Folder className="h-6 w-6" />
                    This remote folder is empty
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
              <div className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-muted">
                <FolderSync className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[18px] font-medium text-text">Remote</h2>
                <p className="mt-0.5 text-[16px] text-subtle">
                  Select a host to browse and transfer files
                </p>
              </div>
            </div>
            <div className="pd-scroll min-h-0 flex-1 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                <Input
                  value={hostSearch}
                  onChange={(event) => setHostSearch(event.target.value)}
                  placeholder="Search hosts..."
                  className="h-11 pl-10"
                  aria-label="Search hosts for SFTP"
                />
              </div>

              <div className="mt-3 space-y-2">
                {filteredHosts.map((connection) => (
                  <button
                    key={connection.id}
                    type="button"
                    onClick={() => setConnectTarget(connection)}
                    className="flex w-full items-center gap-3 rounded-[8px] bg-surface px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                  >
                    <span className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-muted">
                      <Server className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[18px] font-medium text-text">
                          {connection.name}
                        </span>
                        <StatusDot
                          status={connection.status}
                          pulse={connection.status === "online"}
                        />
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[16px] text-subtle">
                        {connection.user}@{connection.host}:{connection.port}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-subtle" />
                  </button>
                ))}
              </div>

              {filteredHosts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="pd-icon-tile flex h-16 w-16 items-center justify-center rounded-[18px] text-muted">
                    <Server className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-[24px] font-semibold text-text">
                    No hosts match
                  </h3>
                  <p className="mt-1.5 max-w-[320px] text-[16px] leading-6 text-muted">
                    Create a host to connect over SFTP, or clear this search.
                  </p>
                  <div className="mt-5 flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setSection("connections")}
                    >
                      <Plus className="h-4 w-4" />
                      New host
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setHostSearch("")}
                    >
                      Clear search
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
        {dropTarget === "remote" && <PaneDropOverlay side="remote" />}
      </section>
        </Panel>
      </PanelGroup>

      <ConnectDialog
        key={connectTarget?.id ?? "none"}
        host={connectTarget}
        onClose={() => setConnectTarget(null)}
        onConnected={(selected) => {
          setConnectTarget(null);
          setActiveConnectionId(selected.id);
          setSftpHostId(selected.id);
          openProjectTab();
          setRemoteFiles(remoteSeed);
          setRemoteLoading(true);
          window.setTimeout(() => setRemoteLoading(false), 550);
          toast({
            title: "SFTP connected",
            description: `Browsing ${selected.name} · /home/${selected.user}`,
            tone: "success",
          });
        }}
      />
    </div>
  );
}
