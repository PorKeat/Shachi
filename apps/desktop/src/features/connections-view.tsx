"use client";

import {
  AlertTriangle,
  Copy,
  Database,
  Folder,
  FolderOpen,
  FolderPlus,
  Globe,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Server,
  SquareTerminal,
  Trash2,
  Upload,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ConnectDialog } from "@/components/connect-dialog";
import { ProjectMembers } from "@/components/shell/project-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  PopoverMenu,
  PopoverMenuItem,
  PopoverMenuLabel,
  PopoverMenuSeparator,
} from "@/components/ui/popover-menu";
import { StatusDot } from "@/components/ui/status-dot";
import { connections, type Connection } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

type ViewMode = "grid" | "list";
type FolderDialogState =
  | { mode: "create" }
  | { mode: "rename"; folder: string }
  | { mode: "delete"; folder: string };

function hostVisual(connection: Connection): { icon: typeof Server } {
  if (connection.tags.includes("postgres")) return { icon: Database };
  if (connection.tags.includes("api")) return { icon: Server };
  if (connection.tags.includes("web")) return { icon: Globe };
  if (connection.tags.includes("edge")) return { icon: Zap };
  return { icon: Wrench };
}

function FolderCard({
  folder,
  count,
  active,
  onSelect,
  onRename,
  onDelete,
}: {
  folder: string;
  count: number;
  active: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        className={cn(
          "flex min-h-[80px] w-full items-center gap-4 rounded-[10px] px-4 py-3 pr-12 text-left transition-colors",
          active
            ? "bg-accent/[0.07]"
            : "bg-surface hover:bg-surface-hover",
        )}
      >
        <span
          className={cn(
            "pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]",
            active ? "border-accent/35 text-accent" : "text-muted",
          )}
        >
          {active ? (
            <FolderOpen className="h-5 w-5" />
          ) : (
            <Folder className="h-5 w-5" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[18px] font-medium text-text">
            {folder}
          </span>
          <span className="mt-0.5 block text-[16px] text-subtle">
            {count} {count === 1 ? "host" : "hosts"}
          </span>
        </span>
      </button>

      <PopoverMenu
        label={`Manage ${folder}`}
        className="absolute right-2 top-2"
      >
        <PopoverMenuItem icon={Pencil} onClick={onRename}>
          Rename
        </PopoverMenuItem>
        <PopoverMenuItem icon={Trash2} danger onClick={onDelete}>
          Delete
        </PopoverMenuItem>
      </PopoverMenu>
    </div>
  );
}

function CreateFolderCard({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[80px] items-center gap-4 rounded-[10px] bg-transparent px-4 py-3 text-left transition-colors hover:bg-surface/60"
    >
      <span className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-subtle">
        <FolderPlus className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[18px] font-medium text-text">
          New folder
        </span>
        <span className="mt-0.5 block text-[16px] text-subtle">
          Organize your hosts
        </span>
      </span>
    </button>
  );
}

function HostCard({
  connection,
  folders,
  onMove,
  onConnect,
}: {
  connection: Connection;
  folders: string[];
  onMove: (folder: string) => void;
  onConnect: () => void;
}) {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setActiveConnectionId = useShellStore((state) => state.setActiveConnectionId);
  const setInspectorOpen = useShellStore((state) => state.setInspectorOpen);
  const openSftp = useShellStore((state) => state.openSftp);
  const active = connection.id === activeConnectionId;
  const { icon: Icon } = hostVisual(connection);
  const offline = connection.status === "offline";
  const otherFolders = folders.filter((folder) => folder !== connection.group);

  function select() {
    setActiveConnectionId(connection.id);
    setInspectorOpen(true);
  }

  return (
    <div className="group relative">
      <div
        role="button"
        tabIndex={0}
        title={`Double-click to connect to ${connection.name}`}
        aria-label={`${connection.name}, ${connection.status}${
          connection.latency ? `, ${connection.latency} milliseconds` : ""
        }`}
        onClick={select}
        onDoubleClick={() => {
          if (!offline) onConnect();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
          }
        }}
        className={cn(
          "flex min-h-[92px] cursor-pointer items-center gap-4 rounded-[10px] px-4 py-3 transition-colors",
          active
            ? "bg-accent/[0.07]"
            : "bg-surface hover:bg-surface-hover",
        )}
      >
        <span
          className={cn(
            "pd-icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-muted transition-colors",
            active && "border-accent/35 text-accent",
          )}
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div
            className="flex min-w-0 items-center gap-2 pr-8"
            title={`Status: ${connection.status}`}
          >
            <StatusDot
              status={connection.status}
              pulse={connection.status === "online"}
            />
            <span className="truncate text-[18px] font-medium leading-7 text-text">
              {connection.name}
            </span>
          </div>
          <div className="mt-1 flex min-w-0 items-center justify-between gap-3 text-[16px] leading-6 text-subtle">
            <div className="flex min-w-0 items-center gap-2">
              {connection.status === "degraded" && (
                <AlertTriangle
                  className="h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{connection.tags.join(", ") || "ssh"}</span>
            </div>
            <span className="shrink-0">
              {connection.latency ? `${connection.latency}ms` : "—"}
            </span>
          </div>
        </div>
      </div>

      <PopoverMenu
        label={`Actions for ${connection.name}`}
        className="absolute right-2 top-2"
      >
        <PopoverMenuItem
          icon={SquareTerminal}
          disabled={offline}
          onClick={onConnect}
        >
          Connect
        </PopoverMenuItem>
        <PopoverMenuItem
          icon={FolderOpen}
          disabled={offline}
          onClick={() => {
            setActiveConnectionId(connection.id);
            openSftp(connection.id);
          }}
        >
          Open SFTP
        </PopoverMenuItem>
        <PopoverMenuItem
          icon={Copy}
          onClick={() => {
            navigator.clipboard.writeText(
              `${connection.user}@${connection.host}:${connection.port}`,
            );
            toast({ title: "Address copied", tone: "success" });
          }}
        >
          Copy address
        </PopoverMenuItem>
        <PopoverMenuSeparator />
        <PopoverMenuLabel>Move to folder</PopoverMenuLabel>
        {otherFolders.map((folder) => (
          <PopoverMenuItem
            key={folder}
            icon={Folder}
            onClick={() => onMove(folder)}
          >
            {folder}
          </PopoverMenuItem>
        ))}
        {otherFolders.length === 0 && (
          <PopoverMenuItem disabled>No other folders</PopoverMenuItem>
        )}
      </PopoverMenu>
    </div>
  );
}

function HostListRow({
  connection,
  folders,
  onMove,
  onConnect,
}: {
  connection: Connection;
  folders: string[];
  onMove: (folder: string) => void;
  onConnect: () => void;
}) {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setActiveConnectionId = useShellStore((state) => state.setActiveConnectionId);
  const setInspectorOpen = useShellStore((state) => state.setInspectorOpen);
  const openSftp = useShellStore((state) => state.openSftp);
  const active = activeConnectionId === connection.id;
  const otherFolders = folders.filter((folder) => folder !== connection.group);

  function select() {
    setActiveConnectionId(connection.id);
    setInspectorOpen(true);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${connection.name}, ${connection.status}`}
      onClick={select}
      onDoubleClick={() => {
        if (connection.status !== "offline") onConnect();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select();
        }
      }}
      className={cn(
        "flex min-h-[64px] cursor-pointer items-center gap-3 border-b border-border/60 px-4 py-2.5 transition-colors last:border-b-0 hover:bg-surface-hover/50",
        active && "bg-accent/[0.05]",
      )}
    >
      <StatusDot status={connection.status} pulse={connection.status === "online"} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[18px] font-medium text-text">
          {connection.name}
        </div>
        <div className="mt-0.5 truncate font-mono text-[16px] text-subtle">
          {connection.user}@{connection.host}:{connection.port}
        </div>
      </div>
      <div className="hidden w-[180px] shrink-0 flex-wrap gap-1 xl:flex">
        {connection.tags.map((tag) => (
          <Badge key={tag} variant="outline" className="text-[16px]">
            {tag}
          </Badge>
        ))}
      </div>
      <div className="hidden w-[72px] shrink-0 text-right font-mono text-[16px] text-muted md:block">
        {connection.latency ? `${connection.latency}ms` : "—"}
      </div>
      <div className="flex w-[152px] shrink-0 items-center justify-end gap-1.5">
        <PopoverMenu label={`Actions for ${connection.name}`}>
          <PopoverMenuItem
            icon={FolderOpen}
            disabled={connection.status === "offline"}
            onClick={() => {
              setActiveConnectionId(connection.id);
              openSftp(connection.id);
            }}
          >
            Open SFTP
          </PopoverMenuItem>
          <PopoverMenuItem
            icon={Copy}
            onClick={() => {
              navigator.clipboard.writeText(
                `${connection.user}@${connection.host}:${connection.port}`,
              );
              toast({ title: "Address copied", tone: "success" });
            }}
          >
            Copy address
          </PopoverMenuItem>
          <PopoverMenuSeparator />
          <PopoverMenuLabel>Move to folder</PopoverMenuLabel>
          {otherFolders.map((folder) => (
            <PopoverMenuItem
              key={folder}
              icon={Folder}
              onClick={() => onMove(folder)}
            >
              {folder}
            </PopoverMenuItem>
          ))}
        </PopoverMenu>
        <Button
          size="sm"
          variant="secondary"
          disabled={connection.status === "offline"}
          onClick={(event) => {
            event.stopPropagation();
            onConnect();
          }}
        >
          <SquareTerminal className="h-4 w-4" />
          Connect
        </Button>
      </div>
    </div>
  );
}

function HostList({
  hosts,
  folders,
  onMove,
  onConnect,
}: {
  hosts: Connection[];
  folders: string[];
  onMove: (connection: Connection, folder: string) => void;
  onConnect: (connection: Connection) => void;
}) {
  const groups = folders
    .map((folder) => ({
      folder,
      hosts: hosts.filter((host) => host.group === folder),
    }))
    .filter((entry) => entry.hosts.length > 0);

  return (
    <div className="space-y-5">
      {groups.map(({ folder, hosts: folderHosts }) => (
        <section key={folder}>
          <div className="mb-2 flex items-center gap-2 px-0.5">
            <Folder className="h-4 w-4 text-subtle" />
            <h2 className="text-[18px] font-medium text-text">{folder}</h2>
            <span className="text-[16px] text-subtle">{folderHosts.length}</span>
          </div>
          <div className="overflow-hidden rounded-[10px] bg-surface">
            <div className="flex items-center gap-3 border-b border-border bg-surface/60 px-4 py-2.5 text-[16px] font-medium text-subtle">
              <span className="w-1.5 shrink-0" />
              <span className="min-w-0 flex-1">Host</span>
              <span className="hidden w-[180px] xl:block">Tags</span>
              <span className="hidden w-[72px] text-right md:block">Latency</span>
              <span className="w-[152px] text-right">Actions</span>
            </div>
            {folderHosts.map((host) => (
              <HostListRow
                key={host.id}
                connection={host}
                folders={folders}
                onMove={(nextFolder) => onMove(host, nextFolder)}
                onConnect={() => onConnect(host)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FolderDialog({
  state,
  folderName,
  folderError,
  hostCount,
  onNameChange,
  onClose,
  onSubmit,
  onDelete,
}: {
  state: FolderDialogState | null;
  folderName: string;
  folderError: string;
  hostCount: number;
  onNameChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: () => void;
}) {
  if (!state) return null;

  const isDelete = state.mode === "delete";
  const title =
    state.mode === "create"
      ? "New folder"
      : state.mode === "rename"
        ? "Rename folder"
        : "Delete folder";
  const description = isDelete
    ? state.folder
    : state.mode === "create"
      ? "Create a folder to organize hosts by environment, client, or region."
      : "Renaming a folder keeps all of its hosts together.";

  return (
    <div
      className="animate-pd-fade fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="folder-dialog-title"
        className="animate-pd-dialog w-full max-w-[440px] rounded-[12px] border border-border-strong bg-surface-raised p-5 shadow-[var(--shadow)]"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="folder-dialog-title"
              className="text-xl font-semibold leading-7 tracking-[-0.01em] text-text"
            >
              {title}
            </h2>
            <p className="mt-1 text-[16px] leading-6 text-muted">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-subtle transition-colors hover:bg-surface-hover hover:text-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isDelete ? (
          <div className="mt-5">
            {hostCount > 0 ? (
              <div className="rounded-[8px] border border-warning/20 bg-warning/10 p-3 text-[16px] leading-6 text-warning">
                This folder still contains {hostCount}{" "}
                {hostCount === 1 ? "host" : "hosts"}. Move them to another folder
                before deleting it.
              </div>
            ) : (
              <p className="text-[16px] leading-6 text-muted">
                This folder is empty. Deleting it cannot be undone.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                {hostCount > 0 ? "Close" : "Cancel"}
              </Button>
              {hostCount === 0 && (
                <Button variant="danger" size="sm" onClick={onDelete}>
                  <Trash2 className="h-4 w-4" />
                  Delete folder
                </Button>
              )}
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={onSubmit} className="mt-5">
            <label
              htmlFor="folder-name"
              className="text-[16px] font-medium text-text"
            >
              Folder name
            </label>
            <Input
              id="folder-name"
              autoFocus
              value={folderName}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="e.g. Production"
              className="mt-2 h-11"
            />
            {folderError && (
              <p className="mt-2 text-[16px] text-danger">{folderError}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!folderName.trim()}
              >
                {state.mode === "create" ? "Create folder" : "Save changes"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function ConnectionsView() {
  const [view, setView] = useState<ViewMode>("grid");
  const [hosts, setHosts] = useState<Connection[]>(() => [...connections]);
  const [folders, setFolders] = useState<string[]>(() =>
    Array.from(new Set(connections.map((connection) => connection.group))),
  );
  const [folderFilter, setFolderFilter] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [quickConnect, setQuickConnect] = useState("");
  const [folderDialog, setFolderDialog] = useState<FolderDialogState | null>(
    null,
  );
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState("");
  const openTerminal = useShellStore((state) => state.openTerminal);
  const connectTo = useShellStore((state) => state.connectTo);
  const [connectTarget, setConnectTarget] = useState<Connection | null>(null);

  const filteredHosts = useMemo(
    () =>
      hosts.filter((connection) => {
        if (folderFilter && connection.group !== folderFilter) return false;
        if (!query) return true;
        return `${connection.name} ${connection.host} ${connection.user} ${connection.tags.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase());
      }),
    [folderFilter, hosts, query],
  );

  const dialogHostCount =
    folderDialog?.mode === "delete"
      ? hosts.filter((host) => host.group === folderDialog.folder).length
      : 0;

  function runQuickConnect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const command = quickConnect.trim();
    if (!command) return;
    openTerminal();
    toast({
      title: "Opening session",
      description: command,
      tone: "info",
    });
    setQuickConnect("");
  }

  function moveHost(connection: Connection, folder: string) {
    setHosts((current) =>
      current.map((host) =>
        host.id === connection.id ? { ...host, group: folder } : host,
      ),
    );
    toast({
      title: "Host moved",
      description: `${connection.name} → ${folder}`,
      tone: "success",
    });
  }

  function openCreateFolder() {
    setFolderName("");
    setFolderError("");
    setFolderDialog({ mode: "create" });
  }

  function openRenameFolder(folder: string) {
    setFolderName(folder);
    setFolderError("");
    setFolderDialog({ mode: "rename", folder });
  }

  function openDeleteFolder(folder: string) {
    setFolderError("");
    setFolderDialog({ mode: "delete", folder });
  }

  function closeFolderDialog() {
    setFolderDialog(null);
    setFolderError("");
  }

  function saveFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!folderDialog || folderDialog.mode === "delete") return;
    const name = folderName.trim();
    if (!name) {
      setFolderError("Enter a folder name.");
      return;
    }
    const duplicate = folders.some(
      (folder) =>
        folder.toLowerCase() === name.toLowerCase() &&
        (folderDialog.mode === "create" || folder !== folderDialog.folder),
    );
    if (duplicate) {
      setFolderError("A folder with this name already exists.");
      return;
    }

    if (folderDialog.mode === "create") {
      setFolders((current) => [...current, name]);
      toast({ title: "Folder created", description: name, tone: "success" });
    } else {
      const previous = folderDialog.folder;
      setFolders((current) =>
        current.map((folder) => (folder === previous ? name : folder)),
      );
      setHosts((current) =>
        current.map((host) =>
          host.group === previous ? { ...host, group: name } : host,
        ),
      );
      if (folderFilter === previous) setFolderFilter(name);
      toast({
        title: "Folder renamed",
        description: `${previous} → ${name}`,
        tone: "success",
      });
    }
    closeFolderDialog();
  }

  function deleteFolder() {
    if (!folderDialog || folderDialog.mode !== "delete") return;
    const folder = folderDialog.folder;
    if (hosts.some((host) => host.group === folder)) return;
    setFolders((current) => current.filter((item) => item !== folder));
    if (folderFilter === folder) setFolderFilter(null);
    toast({ title: "Folder deleted", description: folder, tone: "info" });
    closeFolderDialog();
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-border px-5 py-2.5">
        <form noValidate onSubmit={runQuickConnect} className="relative">
          <input
            value={quickConnect}
            onChange={(event) => setQuickConnect(event.target.value)}
            aria-label="Quick connect command"
            autoComplete="off"
            spellCheck={false}
            placeholder='Type "ssh user@hostname -p port" to connect...'
            className="h-10 w-full rounded-[8px] border border-border bg-surface pl-3 pr-[124px] font-mono text-[16px] text-text outline-none transition-colors placeholder:text-subtle focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
          />
          <Button
            type="submit"
            size="xs"
            variant={quickConnect.trim() ? "primary" : "secondary"}
            disabled={!quickConnect.trim()}
            className="absolute right-2 top-1/2 h-9 -translate-y-1/2"
          >
            Connect
          </Button>
        </form>
      </div>

      <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-border px-5 py-2">
        <Button
          variant="primary"
          size="sm"
          onClick={() =>
            toast({
              title: "New host",
              description: "The host profile editor is next in the UI build.",
              tone: "info",
            })
          }
        >
          <Plus className="h-4 w-4" />
          New host
        </Button>

        <Button variant="secondary" size="sm" onClick={openTerminal}>
          <SquareTerminal className="h-4 w-4" />
          Terminal
        </Button>

        <div className="hidden xl:block">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              toast({
                title: "Import SSH config",
                description: "The importer is part of the connection phase.",
                tone: "info",
              })
            }
          >
            <Upload className="h-4 w-4" />
            Import
          </Button>
        </div>

        <div className="ml-auto flex min-w-0 items-center gap-2">
          <div className="relative w-[260px] min-w-[140px] shrink">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter hosts..."
              className="h-9 pl-10 text-[16px]"
            />
          </div>

          <div className="flex shrink-0 items-center rounded-[8px] bg-surface-raised p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              className={cn(
                "flex h-9 w-10 items-center justify-center rounded-[5px] transition-colors",
                view === "grid"
                  ? "bg-surface-hover text-text"
                  : "text-subtle hover:text-text",
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label="List view"
              aria-pressed={view === "list"}
              className={cn(
                "flex h-9 w-10 items-center justify-center rounded-[5px] transition-colors",
                view === "list"
                  ? "bg-surface-hover text-text"
                  : "text-subtle hover:text-text",
              )}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <ProjectMembers />
        </div>
      </div>

      <div className="pd-scroll min-h-0 flex-1 px-5 py-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-lg font-semibold leading-6 text-text">Folders</h2>
          <span className="text-[16px] text-subtle">
            {folders.length} {folders.length === 1 ? "folder" : "folders"}
          </span>
        </div>

        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
          {folders.map((folder) => {
            const count = hosts.filter((host) => host.group === folder).length;
            return (
              <FolderCard
                key={folder}
                folder={folder}
                count={count}
                active={folderFilter === folder}
                onSelect={() =>
                  setFolderFilter((current) =>
                    current === folder ? null : folder,
                  )
                }
                onRename={() => openRenameFolder(folder)}
                onDelete={() => openDeleteFolder(folder)}
              />
            );
          })}
          <CreateFolderCard onClick={openCreateFolder} />
        </div>

        <div className="mb-2.5 mt-7 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="text-lg font-semibold leading-6 text-text">Hosts</h2>
            {folderFilter && (
              <button
                type="button"
                onClick={() => setFolderFilter(null)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[5px] bg-accent/10 px-2.5 text-[16px] text-accent transition-colors hover:bg-accent/15"
              >
                <FolderOpen className="h-4 w-4" />
                {folderFilter}
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <span className="shrink-0 text-[16px] text-subtle">
            {filteredHosts.length} {filteredHosts.length === 1 ? "host" : "hosts"}
          </span>
        </div>

        {filteredHosts.length === 0 ? (
          <EmptyState
            icon={<Server className="h-5 w-5" />}
            title={folderFilter ? `${folderFilter} is empty` : "No hosts found"}
            description={
              folderFilter
                ? "Move a host into this folder from its actions menu."
                : "Try a different search or folder."
            }
            actions={
              folderFilter ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setFolderFilter(null)}
                >
                  View all hosts
                </Button>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      toast({
                        title: "New host",
                        description: "The host profile editor is next in the UI build.",
                        tone: "info",
                      })
                    }
                  >
                    <Plus className="h-4 w-4" />
                    New host
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setQuery("");
                      setFolderFilter(null);
                    }}
                  >
                    Clear filters
                  </Button>
                </>
              )
            }
          />
        ) : view === "grid" ? (
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
            {filteredHosts.map((connection) => (
              <HostCard
                key={connection.id}
                connection={connection}
                folders={folders}
                onMove={(folder) => moveHost(connection, folder)}
                onConnect={() => setConnectTarget(connection)}
              />
            ))}
          </div>
        ) : (
          <HostList
            hosts={filteredHosts}
            folders={folders}
            onMove={moveHost}
            onConnect={setConnectTarget}
          />
        )}
      </div>

      <ConnectDialog
        key={connectTarget?.id ?? "none"}
        host={connectTarget}
        onClose={() => setConnectTarget(null)}
        onConnected={(host) => {
          setConnectTarget(null);
          connectTo(host.id);
          toast({
            title: "Connected",
            description: `Opening a terminal on ${host.name}.`,
            tone: "success",
          });
        }}
      />

      <FolderDialog
        state={folderDialog}
        folderName={folderName}
        folderError={folderError}
        hostCount={dialogHostCount}
        onNameChange={(value) => {
          setFolderName(value);
          setFolderError("");
        }}
        onClose={closeFolderDialog}
        onSubmit={saveFolder}
        onDelete={deleteFolder}
      />
    </div>
  );
}
