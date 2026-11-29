"use client";

import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  LoaderCircle,
  RefreshCw,
} from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { OsIcon } from "@/components/ui/os-icon";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { useIsNativeBackend } from "@/hooks/use-is-native-backend";
import {
  listRemoteFiles,
  type RemoteFileEntry,
  type RemoteListResult,
} from "@/services/remote-files";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";
import { cn } from "@/lib/utils";

function FileIcon({ name, className }: { name: string; className?: string }) {
  if (name.endsWith(".json")) return <FileJson className={className} />;
  if (name.endsWith(".css")) return <FileText className={className} />;
  if (/\.(tsx?|jsx?)$/.test(name)) return <FileCode2 className={className} />;
  return <FileText className={className} />;
}

function remoteTarget(host: {
  host: string;
  port: number;
  user: string;
  identityFile?: string;
}) {
  return {
    host: host.host,
    port: host.port,
    user: host.user,
    identityFile: host.identityFile,
  };
}

export function FileTree({
  selectedPath,
  onSelectFile,
}: {
  selectedPath?: string;
  onSelectFile?: (path: string) => void;
}) {
  const native = useIsNativeBackend();
  const openSftp = useShellStore((state) => state.openSftp);
  const host = useConnectedHost();
  const [root, setRoot] = useState<RemoteListResult | null>(null);
  const [children, setChildren] = useState<Record<string, RemoteFileEntry[]>>({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loadingPaths, setLoadingPaths] = useState<Set<string>>(new Set());
  const [loadingRoot, setLoadingRoot] = useState(Boolean(host));
  const [error, setError] = useState("");

  async function loadRoot() {
    if (!native || !host) return;
    setLoadingRoot(true);
    setError("");
    try {
      const result = await listRemoteFiles(remoteTarget(host), "");
      const current = useConnectionsStore
        .getState()
        .hosts.find((item) => item.id === host.id);
      if (current) {
        useConnectionsStore
          .getState()
          .updateHost({ ...current, status: "online" });
      }
      setRoot(result);
      setChildren({ [result.path]: result.files });
      setExpanded(new Set());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setLoadingRoot(false);
    }
  }

  const targetId = host?.id;
  const targetHost = host?.host;
  const targetPort = host?.port;
  const targetUser = host?.user;
  const targetIdentityFile = host?.identityFile;

  useEffect(() => {
    if (!native || !targetId || !targetHost || !targetPort || !targetUser) return;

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
        setRoot(result);
        setChildren({ [result.path]: result.files });
        setExpanded(new Set());
        setError("");
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : String(caught));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRoot(false);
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

  async function toggleFolder(entry: RemoteFileEntry) {
    const next = new Set(expanded);
    if (next.has(entry.path)) {
      next.delete(entry.path);
      setExpanded(next);
      return;
    }
    next.add(entry.path);
    setExpanded(next);

    if (children[entry.path] || !host) return;
    setLoadingPaths((current) => new Set(current).add(entry.path));
    try {
      const result = await listRemoteFiles(remoteTarget(host), entry.path);
      setChildren((current) => ({ ...current, [entry.path]: result.files }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setLoadingPaths((current) => {
        const next = new Set(current);
        next.delete(entry.path);
        return next;
      });
    }
  }

  function renderEntries(entries: RemoteFileEntry[], depth: number) {
    return entries.map((entry) => {
      const folder = entry.kind === "folder";
      const open = expanded.has(entry.path);
      const loading = loadingPaths.has(entry.path);
      const selected = selectedPath === entry.path;

      return (
        <div key={entry.path}>
          <button
            type="button"
            onClick={() => {
              if (folder) void toggleFolder(entry);
              else onSelectFile?.(entry.path);
            }}
            aria-current={selected ? "page" : undefined}
            aria-expanded={folder ? open : undefined}
            className={cn(
              "group flex w-full items-center gap-2 rounded-[6px] py-1.5 pr-2 text-left transition-colors hover:bg-surface-hover",
              selected && "bg-surface-hover text-text",
            )}
            style={{ paddingLeft: 6 + depth * 12 }}
          >
            {folder ? (
              open ? (
                <ChevronDown className="h-4 w-4 shrink-0 text-subtle" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 text-subtle" />
              )
            ) : (
              <span className="w-4 shrink-0" />
            )}
            {folder ? (
              open ? (
                <FolderOpen className="h-4.5 w-4.5 shrink-0 text-signal/80" />
              ) : (
                <Folder className="h-4.5 w-4.5 shrink-0 text-signal/80" />
              )
            ) : (
              <FileIcon
                name={entry.name}
                className="h-4.5 w-4.5 shrink-0 text-subtle"
              />
            )}
            <span className="min-w-0 flex-1 truncate text-[16px] text-muted group-hover:text-text">
              {entry.name}
            </span>
            {loading && (
              <LoaderCircle className="h-3.5 w-3.5 shrink-0 animate-spin text-subtle" />
            )}
          </button>
          {folder && open && children[entry.path] && (
            <div>{renderEntries(children[entry.path], depth + 1)}</div>
          )}
        </div>
      );
    });
  }

  const rootEntries = root ? (children[root.path] ?? root.files) : [];

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar/40">
      <div className="p-3">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-accent">
            <OsIcon
              distro={host?.distro}
              os={host?.os}
              className="h-4 w-4"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">
              {host?.name ?? "Remote workspace"}
            </div>
            <div className="mt-0.5 truncate font-mono text-[16px] text-subtle">
              {root?.path ?? host?.host ?? "Select a host"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadRoot()}
            disabled={!native || !host || loadingRoot}
            aria-label="Refresh remote files"
            title="Refresh remote files"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-subtle transition-colors hover:bg-surface-hover hover:text-text disabled:opacity-40"
          >
            <RefreshCw
              className={cn("h-4 w-4", loadingRoot && "animate-spin")}
            />
          </button>
        </div>
      </div>

      <div className="pd-scroll min-h-0 flex-1 px-2 py-2">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[16px] font-medium text-subtle">Files</span>
          <span className="font-mono text-[16px] text-subtle">
            {rootEntries.length} {rootEntries.length === 1 ? "item" : "items"}
          </span>
        </div>

        {!native ? (
          <p className="px-2 py-6 text-center text-[16px] leading-6 text-subtle">
            Remote files are available in the Shachi desktop app.
          </p>
        ) : !host ? (
          <p className="px-2 py-6 text-center text-[16px] leading-6 text-subtle">
            Select a host to browse its remote files.
          </p>
        ) : loadingRoot && !root ? (
          <div className="flex items-center justify-center gap-2 py-8 text-[16px] text-subtle">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Reading remote files…
          </div>
        ) : error ? (
          <div className="px-2 py-4 text-center">
            <p className="text-[16px] leading-6 text-danger">{error}</p>
            <button
              type="button"
              onClick={() => void loadRoot()}
              className="mt-2 text-[16px] text-accent hover:text-accent-hover"
            >
              Try again
            </button>
          </div>
        ) : rootEntries.length === 0 ? (
          <p className="px-2 py-6 text-center text-[16px] text-subtle">
            This remote folder is empty.
          </p>
        ) : (
          renderEntries(rootEntries, 0)
        )}
      </div>

      <div className="p-2">
        <button
          type="button"
          onClick={() => openSftp()}
          className="flex w-full items-center justify-center gap-1.5 rounded-[8px] bg-surface-raised py-2 text-[16px] text-subtle transition-colors hover:bg-surface-hover hover:text-text"
        >
          <FolderOpen className="h-4 w-4" />
          Open in SFTP
        </button>
      </div>
    </div>
  );
}
