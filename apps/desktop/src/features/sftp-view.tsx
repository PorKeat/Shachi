"use client";

import {
  ChevronRight,
  Folder,
  FolderOpen,
  FolderSync,
  Funnel,
  HardDrive,
  LogOut,
  Monitor,
  RefreshCw,
  Search,
  Server,
  X,
} from "@/components/ui/icons";
import { useEffect, useMemo, useState } from "react";
import { Panel, PanelGroup } from "react-resizable-panels";
import { ConnectDialog } from "@/components/connect-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { OsIcon } from "@/components/ui/os-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SkeletonRows, Spinner } from "@/components/ui/loading";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { Status, connectionTone } from "@/components/ui/status";
import { isNativeBackend } from "@/services/native-backend";
import type { Connection } from "@/lib/connections";
import {
  listLocalFiles,
  listRemoteFiles,
  type RemoteFileEntry,
} from "@/services/remote-files";
import { useDisconnectHost } from "@/hooks/use-disconnect-host";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useWorkspaceFileStore } from "@/stores/use-workspace-file-store";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";

type FileFilter = "all" | "folders" | "files";

const FILE_FILTER_LABELS: Record<FileFilter, string> = {
  all: "All",
  folders: "Folders",
  files: "Files",
};

function filterFiles(
  files: RemoteFileEntry[],
  query: string,
  filter: FileFilter,
  showHidden: boolean,
) {
  const term = query.trim().toLowerCase();
  return files.filter((file) => {
    if (!showHidden && file.name.startsWith(".")) return false;
    if (filter === "folders" && file.kind !== "folder") return false;
    if (filter === "files" && file.kind !== "file") return false;
    return !term || file.name.toLowerCase().includes(term);
  });
}

function FileTypeIcon({ file }: { file: RemoteFileEntry }) {
  if (file.kind === "folder") {
    return <FolderOpen className="h-4.5 w-4.5 shrink-0 text-signal" />;
  }
  if (/\.(png|jpe?g|gif|webp|svg)$/i.test(file.name)) {
    return <HardDrive className="h-4.5 w-4.5 shrink-0 text-subtle" />;
  }
  return <HardDrive className="h-4.5 w-4.5 shrink-0 text-subtle" />;
}

function FileRow({
  file,
  onOpen,
}: {
  file: RemoteFileEntry;
  onOpen?: (file: RemoteFileEntry) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen?.(file)}
      className="group flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-surface-hover/50"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <FileTypeIcon file={file} />
        <span className="truncate text-[16px] text-text">{file.name}</span>
      </div>
      <span className="hidden w-[150px] shrink-0 truncate text-[16px] text-subtle xl:block">
        {file.modified}
      </span>
      <span className="w-[80px] shrink-0 text-right font-mono text-[16px] text-subtle">
        {file.size}
      </span>
      <span className="flex w-9 shrink-0 justify-end">
        {file.kind === "folder" && (
          <ChevronRight className="h-4 w-4 text-subtle" />
        )}
      </span>
    </button>
  );
}

function FileTableHeader() {
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 bg-surface/40 px-4 text-[16px] font-medium text-subtle">
      <span className="min-w-0 flex-1">Name</span>
      <span className="hidden w-[150px] shrink-0 xl:block">Date modified</span>
      <span className="w-[80px] shrink-0 text-right">Size</span>
      <span className="w-9 shrink-0" />
    </div>
  );
}

function FileToolbar({
  scope,
  query,
  filter,
  showHidden,
  onQueryChange,
  onFilterChange,
  onShowHiddenChange,
}: {
  scope: "local" | "remote";
  query: string;
  filter: FileFilter;
  showHidden: boolean;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: FileFilter) => void;
  onShowHiddenChange: (value: boolean) => void;
}) {
  const label = `${FILE_FILTER_LABELS[filter]}${showHidden ? " + hidden" : ""}`;

  return (
    <div className="flex h-12 shrink-0 items-center gap-2 px-4">
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-subtle" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search files…"
          aria-label={`Search ${scope} files`}
          className="h-9 pr-8 pl-8"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label={`Clear ${scope} search`}
            className="absolute top-1/2 right-1.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[5px] text-subtle transition-colors hover:bg-surface-hover hover:text-text"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0"
            aria-label={`Filter ${scope} files`}
          >
            <Funnel className="h-4 w-4" />
            {label}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          <DropdownMenuLabel>Show</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={filter}
            aria-label="Show"
            onValueChange={(value) => onFilterChange(value as FileFilter)}
          >
            <DropdownMenuRadioItem value="all">All items</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="folders">Folders</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="files">Files</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={showHidden}
            onCheckedChange={(checked) => onShowHiddenChange(checked === true)}
          >
            Hidden files
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function NoMatches({
  showHidden,
  onShowHidden,
  onReset,
}: {
  showHidden: boolean;
  onShowHidden: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-[16px] text-subtle">
      <Search className="h-6 w-6" />
      <span>No files match</span>
      <div className="mt-1 flex items-center gap-2">
        {!showHidden && (
          <Button variant="secondary" size="sm" onClick={onShowHidden}>
            Show hidden
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onReset}>
          Reset filters
        </Button>
      </div>
    </div>
  );
}

function parentPath(path: string) {
  const trimmed = path.replace(/\/+$/, "");
  if (!trimmed || trimmed === "/") return "/";
  const index = trimmed.lastIndexOf("/");
  if (index <= 0) return "/";
  return trimmed.slice(0, index);
}

function DirectoryHeader({
  title,
  path,
  icon,
  status,
  onRefresh,
  onUp,
  onDisconnect,
}: {
  title: string;
  path: string;
  icon: React.ReactNode;
  status?: React.ReactNode;
  onRefresh: () => void;
  onUp: () => void;
  onDisconnect?: () => void;
}) {
  return (
    <div className="flex h-16 shrink-0 items-center gap-3 px-4">
      <div className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-accent">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 className="truncate text-[18px] font-medium text-text">{title}</h2>
          {status}
        </div>
        <div className="mt-0.5 flex min-w-0 items-center gap-1.5 font-mono text-[16px] text-subtle">
          <button
            type="button"
            onClick={onUp}
            disabled={path === "/"}
            className="shrink-0 transition-colors hover:text-text disabled:opacity-40"
            aria-label="Go to parent folder"
          >
            ..
          </button>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{path}</span>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Refresh ${title.toLowerCase()} files`}
          onClick={onRefresh}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
        {onDisconnect && (
          <Button variant="secondary" size="sm" onClick={onDisconnect}>
            <LogOut className="h-4 w-4" />
            Disconnect
          </Button>
        )}
      </div>
    </div>
  );
}

export function SftpView() {
  const sftpHostId = useShellStore((state) => state.sftpHostId);
  const setSftpHostId = useShellStore((state) => state.setSftpHostId);
  const setActiveConnectionId = useShellStore(
    (state) => state.setActiveConnectionId,
  );
  const setSection = useShellStore((state) => state.setSection);
  const openRemoteFile = useShellStore((state) => state.openRemoteFile);
  const disconnectHost = useDisconnectHost();
  const openFile = useWorkspaceFileStore((state) => state.openFile);
  const hosts = useConnectionsStore((state) => state.hosts);
  const host = hosts.find((connection) => connection.id === sftpHostId);
  const [hostSearch, setHostSearch] = useState("");
  const [connectTarget, setConnectTarget] = useState<Connection | null>(null);
  const [localPath, setLocalPath] = useState("");
  const [localFiles, setLocalFiles] = useState<RemoteFileEntry[]>([]);
  const [localQuery, setLocalQuery] = useState("");
  const [localFilter, setLocalFilter] = useState<FileFilter>("all");
  const [localShowHidden, setLocalShowHidden] = useState(false);
  const native = isNativeBackend();
  const [localLoading, setLocalLoading] = useState(native);
  const [localError, setLocalError] = useState("");
  const [remotePath, setRemotePath] = useState("");
  const [remoteFiles, setRemoteFiles] = useState<RemoteFileEntry[]>([]);
  const [remoteQuery, setRemoteQuery] = useState("");
  const [remoteFilter, setRemoteFilter] = useState<FileFilter>("all");
  const [remoteShowHidden, setRemoteShowHidden] = useState(false);
  const [remoteLoading, setRemoteLoading] = useState(native && Boolean(host));
  const [remoteError, setRemoteError] = useState("");

  async function loadLocal(path: string) {
    setLocalLoading(true);
    setLocalError("");
    try {
      const result = await listLocalFiles(path || undefined);
      if (result.path !== localPath) setLocalQuery("");
      setLocalFiles(result.files);
      setLocalPath(result.path);
    } catch (caught) {
      setLocalError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setLocalLoading(false);
    }
  }

  async function loadRemote(nextHost: Connection, path: string) {
    setRemoteLoading(true);
    setRemoteError("");
    try {
      const result = await listRemoteFiles(
        {
          host: nextHost.host,
          port: nextHost.port,
          user: nextHost.user,
          identityFile: nextHost.identityFile,
        },
        path,
      );
      const current = useConnectionsStore
        .getState()
        .hosts.find((item) => item.id === nextHost.id);
      if (current) {
        useConnectionsStore
          .getState()
          .updateHost({ ...current, status: "online" });
      }
      if (result.path !== remotePath) setRemoteQuery("");
      setRemoteFiles(result.files);
      setRemotePath(result.path);
    } catch (caught) {
      setRemoteError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setRemoteLoading(false);
    }
  }

  useEffect(() => {
    if (!native) return;
    let cancelled = false;
    listLocalFiles()
      .then((result) => {
        if (cancelled) return;
        setLocalFiles(result.files);
        setLocalPath(result.path);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setLocalError(
            caught instanceof Error ? caught.message : String(caught),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLocalLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [native]);

  const targetId = host?.id;
  const targetHost = host?.host;
  const targetPort = host?.port;
  const targetUser = host?.user;
  const targetIdentityFile = host?.identityFile;

  useEffect(() => {
    if (!native || !targetId || !targetHost || !targetPort || !targetUser) {
      return;
    }
    let cancelled = false;
    listRemoteFiles(
      {
        host: targetHost,
        port: targetPort,
        user: targetUser,
        identityFile: targetIdentityFile,
      },
      "",
    )
      .then((result) => {
        if (cancelled) return;
        const current = useConnectionsStore
          .getState()
          .hosts.find((item) => item.id === targetId);
        if (current) {
          useConnectionsStore
            .getState()
            .updateHost({ ...current, status: "online" });
        }
        setRemoteFiles(result.files);
        setRemotePath(result.path);
        setRemoteError("");
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setRemoteError(
            caught instanceof Error ? caught.message : String(caught),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setRemoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    native,
    targetHost,
    targetId,
    targetIdentityFile,
    targetPort,
    targetUser,
  ]);

  const filteredHosts = useMemo(() => {
    const query = hostSearch.trim().toLowerCase();
    if (!query) return hosts;
    return hosts.filter((connection) =>
      `${connection.name} ${connection.host} ${connection.user} ${connection.tags.join(" ")}`
        .toLowerCase()
        .includes(query),
    );
  }, [hostSearch, hosts]);

  const visibleLocalFiles = useMemo(
    () => filterFiles(localFiles, localQuery, localFilter, localShowHidden),
    [localFiles, localFilter, localQuery, localShowHidden],
  );
  const visibleRemoteFiles = useMemo(
    () => filterFiles(remoteFiles, remoteQuery, remoteFilter, remoteShowHidden),
    [remoteFiles, remoteFilter, remoteQuery, remoteShowHidden],
  );

  function resetLocalFilters() {
    setLocalQuery("");
    setLocalFilter("all");
    setLocalShowHidden(false);
  }

  function resetRemoteFilters() {
    setRemoteQuery("");
    setRemoteFilter("all");
    setRemoteShowHidden(false);
  }

  if (!native) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <EmptyState
          className="flex-1"
          icon={<FolderSync className="h-5 w-5" />}
          title="Desktop SFTP required"
          description="Local and remote file browsing run in the Shachi desktop app."
        />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <PanelGroup
        direction="horizontal"
        autoSaveId="shachi-sftp-panes"
        className="h-full min-h-0"
      >
        <Panel defaultSize={50} minSize={28} className="min-h-0">
          <section className="relative flex h-full min-w-0 flex-col">
            <DirectoryHeader
              title="Local"
              path={localPath || "Home"}
              icon={<Monitor className="h-5 w-5" />}
              onRefresh={() => void loadLocal(localPath)}
              onUp={() => {
                const next = parentPath(localPath);
                if (next !== localPath) void loadLocal(next);
              }}
            />
            <FileToolbar
              scope="local"
              query={localQuery}
              filter={localFilter}
              showHidden={localShowHidden}
              onQueryChange={setLocalQuery}
              onFilterChange={setLocalFilter}
              onShowHiddenChange={setLocalShowHidden}
            />
            <FileTableHeader />
            <div className="pd-scroll min-h-0 flex-1">
              {localLoading && localFiles.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-12 text-[16px] text-subtle">
                  <Spinner label="Reading local files" />
                  Reading local files…
                </div>
              ) : localError ? (
                <div className="px-4 py-10 text-center text-[16px] text-danger">
                  {localError}
                </div>
              ) : localFiles.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[16px] text-subtle">
                  <Folder className="h-6 w-6" />
                  This folder is empty
                </div>
              ) : visibleLocalFiles.length === 0 ? (
                <NoMatches
                  showHidden={localShowHidden}
                  onShowHidden={() => setLocalShowHidden(true)}
                  onReset={resetLocalFilters}
                />
              ) : (
                visibleLocalFiles.map((file) => (
                  <FileRow
                    key={file.path}
                    file={file}
                    onOpen={(entry) => void loadLocal(entry.path)}
                  />
                ))
              )}
            </div>
          </section>
        </Panel>

        <ResizeHandle />

        <Panel defaultSize={50} minSize={28} className="min-h-0">
          <section className="relative flex h-full min-w-0 flex-col">
            {host ? (
              <>
                <DirectoryHeader
                  title={host.name}
                  path={remotePath || "Home"}
                  icon={<OsIcon distro={host.distro} os={host.os} className="h-5 w-5" />}
                  status={
                    <Status
                      tone={connectionTone(host.status)}
                      label={host.status}
                    />
                  }
                  onRefresh={() => void loadRemote(host, remotePath)}
                  onUp={() => {
                    const next = parentPath(remotePath);
                    if (next !== remotePath) void loadRemote(host, next);
                  }}
                  onDisconnect={() => disconnectHost(host)}
                />
                <FileToolbar
                  scope="remote"
                  query={remoteQuery}
                  filter={remoteFilter}
                  showHidden={remoteShowHidden}
                  onQueryChange={setRemoteQuery}
                  onFilterChange={setRemoteFilter}
                  onShowHiddenChange={setRemoteShowHidden}
                />
                <FileTableHeader />
                <div className="pd-scroll min-h-0 flex-1">
                  {remoteLoading && remoteFiles.length === 0 ? (
                    <div className="p-4" aria-busy="true" aria-live="polite">
                      <div className="mb-3 flex items-center gap-2 text-[16px] text-subtle">
                        <Spinner label="Loading remote files" />
                        Reading remote files…
                      </div>
                      <SkeletonRows rows={5} />
                    </div>
                  ) : remoteError ? (
                    <div className="px-4 py-10 text-center text-[16px] text-danger">
                      {remoteError}
                    </div>
                  ) : remoteFiles.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[16px] text-subtle">
                      <Folder className="h-6 w-6" />
                      This remote folder is empty
                    </div>
                  ) : visibleRemoteFiles.length === 0 ? (
                    <NoMatches
                      showHidden={remoteShowHidden}
                      onShowHidden={() => setRemoteShowHidden(true)}
                      onReset={resetRemoteFilters}
                    />
                  ) : (
                    visibleRemoteFiles.map((file) => (
                      <FileRow
                        key={file.path}
                        file={file}
                        onOpen={(entry) => {
                      if (entry.kind === "folder") {
                        void loadRemote(host, entry.path);
                      } else {
                        void openFile(
                          {
                            host: host.host,
                            port: host.port,
                            user: host.user,
                            identityFile: host.identityFile,
                          },
                          host.id,
                          entry.path,
                        );
                        openRemoteFile();
                      }
                    }}
                      />
                    ))
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex h-16 shrink-0 items-center gap-3 px-4">
                  <div className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-muted">
                    <FolderSync className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-[18px] font-medium text-text">Remote</h2>
                    <p className="mt-0.5 text-[16px] text-subtle">
                      Select a host to browse real server files
                    </p>
                  </div>
                </div>
                <div className="pd-scroll min-h-0 flex-1 p-4">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-subtle" />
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
                            <Status
                              tone={connectionTone(connection.status)}
                              label={connection.status}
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
                      <h3 className="mt-4 text-lg font-semibold leading-6 text-text">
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
          </section>
        </Panel>
      </PanelGroup>

      <ConnectDialog
        key={connectTarget?.id ?? "none"}
        host={connectTarget}
        onClose={() => setConnectTarget(null)}
        actionLabel="Connect SFTP"
        onConnected={(selected) => {
          setConnectTarget(null);
          setActiveConnectionId(selected.id);
          setSftpHostId(selected.id);
          toast({
            title: "SFTP connected",
            description: `Browsing ${selected.name} · home`,
            tone: "success",
          });
        }}
      />
    </div>
  );
}
