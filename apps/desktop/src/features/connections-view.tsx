"use client";

import {
  Copy,
  Folder,
  FolderOpen,
  FolderPlus,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Server,
  SquareTerminal,
  Trash2,
  Upload,
  X,
} from "@/components/ui/icons";
import { OsIcon } from "@/components/ui/os-icon";
import { useMemo, useState, type FormEvent } from "react";
import { ConnectDialog } from "@/components/connect-dialog";
import {
  HostEditorDialog,
  ImportHostsDialog,
} from "@/features/connection-dialogs";
import { ProjectMembers } from "@/components/shell/project-controls";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { InfoTip } from "@/components/ui/info-tip";
import { formatLastUsed } from "@/lib/format";
import { Input } from "@/components/ui/input";
import {
  PopoverMenu,
  PopoverMenuItem,
  PopoverMenuLabel,
  PopoverMenuSeparator,
} from "@/components/ui/popover-menu";
import { Status, connectionTone } from "@/components/ui/status";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  createConnectionProfile,
  validateConnectionTarget,
  type Connection,
} from "@/lib/connections";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useLogsStore } from "@/stores/use-logs-store";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";

type ViewMode = "grid" | "list";
type FolderDialogState =
  | { mode: "create" }
  | { mode: "rename"; folder: string }
  | { mode: "delete"; folder: string };

function parseQuickConnect(
  value: string,
): { user: string; host: string; port: number } | null {
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  let index = tokens[0].toLowerCase() === "ssh" ? 1 : 0;
  let user = "";
  let port = 22;
  let destination = "";

  while (index < tokens.length) {
    const token = tokens[index];
    if (token === "-p" || token === "-l") {
      const next = tokens[index + 1];
      if (!next) return null;
      if (token === "-p") port = Number(next);
      else user = next;
      index += 2;
      continue;
    }
    if (token.startsWith("-p") && token.length > 2) {
      port = Number(token.slice(2));
      index += 1;
      continue;
    }
    if (token.startsWith("-l") && token.length > 2) {
      user = token.slice(2);
      index += 1;
      continue;
    }
    if (token.startsWith("-") || destination) return null;
    destination = token;
    index += 1;
  }

  const match = destination.match(/^(?:([^@]+)@)?(.+)$/);
  if (!match) return null;
  const finalUser = user || match[1] || "deploy";
  const host = match[2];
  if (!host || !finalUser) return null;
  if (validateConnectionTarget(host, finalUser, port)) return null;
  return { user: finalUser, host, port };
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
          "flex min-h-[80px] w-full items-center gap-4 rounded-card px-4 py-3 pr-12 text-left transition-colors",
          active
            ? "bg-accent/[0.09]"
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
      className="flex min-h-[80px] items-center gap-4 rounded-card bg-surface/50 px-4 py-3 text-left transition-colors hover:bg-surface-hover/60"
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
  onEdit,
}: {
  connection: Connection;
  folders: string[];
  onMove: (folder: string) => void;
  onConnect: () => void;
  onEdit: () => void;
}) {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setActiveConnectionId = useShellStore((state) => state.setActiveConnectionId);
  const setInspectorOpen = useShellStore((state) => state.setInspectorOpen);
  const openSftp = useShellStore((state) => state.openSftp);
  const active = connection.id === activeConnectionId;
  const otherFolders = folders.filter((folder) => folder !== connection.group);
  const lastConnected =
    connection.lastUsed === "never"
      ? "Never connected"
      : `Last connected ${formatLastUsed(connection.lastUsed)}`;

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
        aria-label={`${connection.name}, ${connection.status}, ${lastConnected}${
          connection.latency ? `, ${connection.latency} milliseconds` : ""
        }`}
        onClick={select}
        onDoubleClick={onConnect}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
          }
        }}
        className={cn(
          "flex min-h-[92px] cursor-pointer items-center gap-4 rounded-card px-4 py-3 transition-colors",
          active
            ? "bg-accent/[0.09]"
            : "bg-surface hover:bg-surface-hover",
        )}
      >
        <span
          className={cn(
            "pd-icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-muted transition-colors",
            active && "border-accent/35 text-accent",
          )}
        >
          <OsIcon
            distro={connection.distro}
            os={connection.os}
            className="h-5 w-5"
          />
        </span>

        <div className="min-w-0 flex-1">
          <div
            className="flex min-w-0 items-center gap-2 pr-12"
            title={`Status: ${connection.status}`}
          >
            <span className="truncate text-[18px] font-medium leading-7 text-text">
              {connection.name}
            </span>
          </div>
          <div className="mt-1 flex min-w-0 items-center justify-between gap-3 text-[16px] leading-6 text-subtle">
            <span className="min-w-0 truncate">
              {connection.tags.join(", ") || "ssh"}
            </span>
            <Status
              tone={connectionTone(connection.status)}
              label={connection.status}
            />
          </div>
          <div className="mt-0.5 truncate text-[16px] leading-5 text-subtle">
            {lastConnected}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onConnect();
        }}
        aria-label={`Connect to ${connection.name}`}
        title={`Connect to ${connection.name}`}
        className="absolute top-2 right-11 z-10 flex h-8 w-8 items-center justify-center rounded-[6px] text-subtle transition-colors hover:bg-surface-hover hover:text-text"
      >
        <SquareTerminal className="h-4 w-4" />
      </button>

      <PopoverMenu
        label={`Actions for ${connection.name}`}
        className="absolute right-2 top-2 z-10"
      >
        <PopoverMenuItem icon={SquareTerminal} onClick={onConnect}>
          Connect
        </PopoverMenuItem>
        <PopoverMenuItem
          icon={FolderOpen}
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
            void copyText(
              `${connection.user}@${connection.host}:${connection.port}`,
            ).then((copied) =>
              toast({
                title: copied ? "Address copied" : "Copy failed",
                tone: copied ? "success" : "warning",
              }),
            );
          }}
        >
          Copy address
        </PopoverMenuItem>
        <PopoverMenuItem icon={Pencil} onClick={onEdit}>
          Edit host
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
  onEdit,
}: {
  connection: Connection;
  folders: string[];
  onMove: (folder: string) => void;
  onConnect: () => void;
  onEdit: () => void;
}) {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setActiveConnectionId = useShellStore((state) => state.setActiveConnectionId);
  const setInspectorOpen = useShellStore((state) => state.setInspectorOpen);
  const openSftp = useShellStore((state) => state.openSftp);
  const active = activeConnectionId === connection.id;
  const otherFolders = folders.filter((folder) => folder !== connection.group);
  const lastConnected =
    connection.lastUsed === "never"
      ? "Never connected"
      : `Last connected ${formatLastUsed(connection.lastUsed)}`;

  function select() {
    setActiveConnectionId(connection.id);
    setInspectorOpen(true);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${connection.name}, ${connection.status}, ${lastConnected}`}
      onClick={select}
      onDoubleClick={onConnect}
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
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[18px] font-medium text-text">
            {connection.name}
          </span>
          <Status
            tone={connectionTone(connection.status)}
            label={connection.status}
          />
        </div>
        <div className="mt-0.5 truncate font-mono text-[16px] text-subtle">
          {connection.user}@{connection.host}:{connection.port}
        </div>
        <div className="truncate text-[16px] text-subtle">{lastConnected}</div>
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
              void copyText(
                `${connection.user}@${connection.host}:${connection.port}`,
              ).then((copied) =>
                toast({
                  title: copied ? "Address copied" : "Copy failed",
                  tone: copied ? "success" : "warning",
                }),
              );
            }}
          >
            Copy address
          </PopoverMenuItem>
          <PopoverMenuItem icon={Pencil} onClick={onEdit}>
            Edit host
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
  onEdit,
}: {
  hosts: Connection[];
  folders: string[];
  onMove: (connection: Connection, folder: string) => void;
  onConnect: (connection: Connection) => void;
  onEdit: (connection: Connection) => void;
}) {
  const groups = folders
    .map((folder) => ({
      folder,
      hosts: hosts.filter((host) => host.group === folder),
    }))
    .filter((entry) => entry.hosts.length > 0);

  return (
    <div className="animate-pd-fade space-y-5">
      {groups.map(({ folder, hosts: folderHosts }) => (
        <section key={folder}>
          <div className="mb-2 flex items-center gap-2 px-0.5">
            <Folder className="h-4 w-4 text-subtle" />
            <h2 className="text-[18px] font-medium text-text">{folder}</h2>
            <span className="text-[16px] text-subtle">{folderHosts.length}</span>
          </div>
          <div className="overflow-hidden rounded-card bg-surface">
            <div className="flex items-center gap-3 bg-surface-raised/40 px-4 py-2.5 text-[16px] font-medium text-subtle">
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
                onEdit={() => onEdit(host)}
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

  if (state.mode === "delete") {
    return (
      <AlertDialog open onOpenChange={(open) => !open && onClose()}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete folder</AlertDialogTitle>
            <AlertDialogDescription>{state.folder}</AlertDialogDescription>
          </AlertDialogHeader>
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
          <AlertDialogFooter>
            <AlertDialogCancel>
              {hostCount > 0 ? "Close" : "Cancel"}
            </AlertDialogCancel>
            {hostCount === 0 && (
              <AlertDialogAction variant="danger" onClick={onDelete}>
                <Trash2 className="h-4 w-4" />
                Delete folder
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  const title = state.mode === "create" ? "New folder" : "Rename folder";
  const description =
    state.mode === "create"
      ? "Create a folder to organize hosts by environment, client, or region."
      : "Renaming a folder keeps all of its hosts together.";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[440px] p-5">
        <DialogHeader className="pr-10">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit}>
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
      </DialogContent>
    </Dialog>
  );
}

export function ConnectionsView() {
  const [view, setView] = useState<ViewMode>("grid");
  const hosts = useConnectionsStore((state) => state.hosts);
  const folders = useConnectionsStore((state) => state.folders);
  const createHost = useConnectionsStore((state) => state.createHost);
  const updateHost = useConnectionsStore((state) => state.updateHost);
  const addHosts = useConnectionsStore((state) => state.addHosts);
  const moveHost = useConnectionsStore((state) => state.moveHost);
  const createFolder = useConnectionsStore((state) => state.createFolder);
  const renameFolder = useConnectionsStore((state) => state.renameFolder);
  const deleteFolder = useConnectionsStore((state) => state.deleteFolder);
  const addLog = useLogsStore((state) => state.addLog);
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
  const setActiveConnectionId = useShellStore(
    (state) => state.setActiveConnectionId,
  );
  const [connectTarget, setConnectTarget] = useState<Connection | null>(null);
  const [hostDialog, setHostDialog] = useState<{ host?: Connection } | null>(null);
  const [hostDialogOpen, setHostDialogOpen] = useState(false);
  const [hostDialogSession, setHostDialogSession] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [importSession, setImportSession] = useState(0);
  const newHostOpen = useShellStore((state) => state.newHostOpen);
  const newHostSession = useShellStore((state) => state.newHostSession);
  const closeNewHost = useShellStore((state) => state.closeNewHost);
  const hostEditorOpen = hostDialogOpen || newHostOpen;
  const hostEditor = newHostOpen ? undefined : hostDialog?.host;
  const hasAnyHosts = hosts.length > 0;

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

  function openHostEditor(host?: Connection) {
    setHostDialog({ host });
    setHostDialogSession((session) => session + 1);
    setHostDialogOpen(true);
  }

  function openImportDialog() {
    setImportSession((session) => session + 1);
    setImportOpen(true);
  }

  function closeHostEditor() {
    if (newHostOpen) setHostDialog({});
    setHostDialogOpen(false);
    closeNewHost();
  }

  function saveHost(next: Connection) {
    const editing = Boolean(hostEditor);
    const saved = editing ? { ...next, configPinned: true } : next;
    if (hosts.some((host) => host.id === saved.id)) {
      updateHost(saved);
    } else {
      createHost(saved);
    }
    if (!editing) setHostDialog({});
    setHostDialogOpen(false);
    closeNewHost();
    setActiveConnectionId(saved.id);
    addLog({
      level: "info",
      source: "hosts",
      host: saved.name,
      message: editing ? "Host profile updated." : "Host profile created.",
    });
    toast({
      title: editing ? "Host updated" : "Host created",
      description: saved.name,
      tone: "success",
    });
  }

  function importHosts(next: Connection[]) {
    const stamp = Date.now().toString(36);
    const unique = next.map((host, index) => ({
      ...host,
      id: `${host.id}-${stamp}-${index}`,
    }));
    addHosts(unique);
    addLog({
      level: "info",
      source: "hosts",
      message: `Imported ${unique.length} host profile${unique.length === 1 ? "" : "s"}.`,
    });
    if (unique[0]) setActiveConnectionId(unique[0].id);
    setImportOpen(false);
    toast({
      title: `${next.length} hosts imported`,
      description: "Profiles are ready in the Imported folder.",
      tone: "success",
    });
  }

  function runQuickConnect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseQuickConnect(quickConnect);
    if (!parsed) {
      toast({
        title: "Could not parse command",
        description: "Use ssh user@host -p port.",
        tone: "warning",
      });
      return;
    }

    const existing = hosts.find(
      (host) =>
        host.host === parsed.host &&
        host.user === parsed.user &&
        host.port === parsed.port,
    );
    let hostId = existing?.id;

    if (!hostId) {
      const profile = createConnectionProfile({
        id: `quick-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 7)}`,
        name: parsed.host,
        host: parsed.host,
        user: parsed.user,
        port: parsed.port,
        group: "Quick connect",
      });
      createHost(profile);
      addLog({
        level: "info",
        source: "hosts",
        host: profile.name,
        message: "Host profile created from quick connect.",
      });
      hostId = profile.id;
    }

    setQuickConnect("");
    connectTo(hostId);
    toast({
      title: existing ? "Opening session" : "Host added",
      description: `${parsed.user}@${parsed.host}:${parsed.port}`,
      tone: "success",
    });
  }

  function moveHostTo(connection: Connection, folder: string) {
    moveHost(connection.id, folder);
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
      createFolder(name);
      toast({ title: "Folder created", description: name, tone: "success" });
    } else {
      const previous = folderDialog.folder;
      renameFolder(previous, name);
      if (folderFilter === previous) setFolderFilter(name);
      toast({
        title: "Folder renamed",
        description: `${previous} → ${name}`,
        tone: "success",
      });
    }
    closeFolderDialog();
  }

  function removeFolder() {
    if (!folderDialog || folderDialog.mode !== "delete") return;
    const folder = folderDialog.folder;
    if (hosts.some((host) => host.group === folder)) return;
    deleteFolder(folder);
    if (folderFilter === folder) setFolderFilter(null);
    toast({ title: "Folder deleted", description: folder, tone: "info" });
    closeFolderDialog();
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-5 py-2.5">
        <form
          noValidate
          onSubmit={runQuickConnect}
          className="flex items-center gap-2"
        >
          <Input
            value={quickConnect}
            onChange={(event) => setQuickConnect(event.target.value)}
            aria-label="Quick connect command"
            autoComplete="off"
            spellCheck={false}
            placeholder='Type "ssh user@hostname -p port" to connect...'
            className="min-w-0 flex-1 font-mono"
          />
          <Button
            type="submit"
            size="sm"
            variant={quickConnect.trim() ? "primary" : "secondary"}
            disabled={!quickConnect.trim()}
            className="h-10 shrink-0"
          >
            Connect
          </Button>
        </form>
      </div>

      <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 px-5 py-2">
        <Button
          variant="primary"
          size="sm"
          onClick={() => openHostEditor()}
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
            onClick={openImportDialog}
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
              aria-label="Filter hosts"
              placeholder="Filter hosts..."
              className="h-9 pl-10 text-[16px]"
            />
          </div>

          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(value) => {
              if (value) setView(value as ViewMode);
            }}
            aria-label="Host layout"
            className="shrink-0 rounded-[8px] bg-surface-raised p-0.5"
          >
            <ToggleGroupItem
              value="grid"
              aria-label="Grid view"
              className="h-9 w-10 px-0 text-subtle data-[state=on]:bg-surface-hover data-[state=on]:text-text"
            >
              <LayoutGrid className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="list"
              aria-label="List view"
              className="h-9 w-10 px-0 text-subtle data-[state=on]:bg-surface-hover data-[state=on]:text-text"
            >
              <List className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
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
            <InfoTip label="host status" className="h-5 w-5">
              Online needs an active SSH session or SFTP workspace. Last
              connected is kept after tabs close or the app restarts.
            </InfoTip>
            {folderFilter && (
              <button
                type="button"
                onClick={() => setFolderFilter(null)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[5px] bg-accent/10 px-2.5 text-[16px] text-accent-strong transition-colors hover:bg-accent/15"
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
            title={
              folderFilter
                ? `${folderFilter} is empty`
                : hasAnyHosts
                  ? "No hosts found"
                  : "No hosts yet"
            }
            description={
              folderFilter
                ? "Move a host into this folder from its actions menu."
                : hasAnyHosts
                  ? "Try a different search or folder."
                  : "Add a host profile to start connecting."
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
                    onClick={() => openHostEditor()}
                  >
                    <Plus className="h-4 w-4" />
                    New host
                  </Button>
                  {hasAnyHosts ? (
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
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={openImportDialog}
                    >
                      <Upload className="h-4 w-4" />
                      Import
                    </Button>
                  )}
                </>
              )
            }
          />
        ) : view === "grid" ? (
          <div className="animate-pd-fade grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
            {filteredHosts.map((connection) => (
              <HostCard
                key={connection.id}
                connection={connection}
                folders={folders}
                onMove={(folder) => moveHostTo(connection, folder)}
                onConnect={() => setConnectTarget(connection)}
                onEdit={() => openHostEditor(connection)}
              />
            ))}
          </div>
        ) : (
          <HostList
            hosts={filteredHosts}
            folders={folders}
            onMove={moveHostTo}
            onConnect={setConnectTarget}
            onEdit={(connection) => openHostEditor(connection)}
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
            title: "Opening terminal",
            description: `Starting an SSH session on ${host.name}.`,
            tone: "info",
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
        onDelete={removeFolder}
      />

      <HostEditorDialog
        key={`${hostDialogSession}-${newHostSession}`}
        open={hostEditorOpen}
        host={hostEditor}
        folders={folders}
        onClose={closeHostEditor}
        onSubmit={saveHost}
      />

      <ImportHostsDialog
        key={importSession}
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={importHosts}
      />
    </div>
  );
}
