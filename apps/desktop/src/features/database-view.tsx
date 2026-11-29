"use client";

import {
  Copy,
  Database,
  RefreshCw,
  Server,
  Terminal,
} from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { HostRequiredState, HostScope } from "@/components/host-context";
import { PageHeader } from "@/components/ui/page-header";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Status } from "@/components/ui/status";
import { Surface } from "@/components/ui/surface";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { copyText } from "@/lib/clipboard";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  scanDatabases,
  type DatabaseScanResult,
  type DetectedDatabase,
} from "@/services/databases";
import { isNativeBackend } from "@/services/native-backend";
import { useShellStore } from "@/stores/use-shell-store";

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-[16px] leading-6">
      <span className="shrink-0 text-subtle">{label}</span>
      <span
        className={cn(
          "min-w-0 break-all text-right text-muted",
          mono && "font-mono",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function DatabaseCard({
  database,
  onOpen,
}: {
  database: DetectedDatabase;
  onOpen: () => void;
}) {
  const running = database.status === "running";
  return (
    <Surface className="flex min-h-[210px] flex-col p-4">
      <div className="flex items-start gap-3">
        <div className="pd-icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-accent">
          <Database className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-[18px] font-medium text-text">
              {database.label}
            </h2>
            <Status
              tone={running ? "success" : "neutral"}
              label={database.status}
            />
          </div>
          <div
            className="mt-0.5 truncate font-mono text-[16px] text-subtle"
            title={database.version}
          >
            {database.version ? `v${database.version}` : "Version unavailable"}
          </div>
        </div>
      </div>

      <div className="mt-3 flex min-w-0 items-center gap-2 rounded-[8px] bg-surface-raised px-3 py-2">
        <span className="shrink-0 font-mono text-[16px] text-subtle">
          endpoint
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-[16px] text-muted">
          {database.address}
        </span>
      </div>

      <div className="mt-3 space-y-1.5">
        <DetailRow
          label="Port"
          value={database.port ? String(database.port) : "—"}
          mono
        />
        <DetailRow
          label="Client"
          value={database.client ?? "Not installed"}
          mono={Boolean(database.client)}
        />
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Copy ${database.label} endpoint`}
          title="Copy endpoint"
          onClick={() => {
            void copyText(database.address).then((copied) =>
              toast({
                title: copied ? "Endpoint copied" : "Copy failed",
                tone: copied ? "success" : "warning",
              }),
            );
          }}
        >
          <Copy className="h-4 w-4" />
        </Button>
        <Button
          variant={running && database.clientCommand ? "primary" : "secondary"}
          size="sm"
          onClick={onOpen}
        >
          {running && database.clientCommand ? "Connect" : "Details"}
        </Button>
      </div>
    </Surface>
  );
}

function ConnectSheet({
  database,
  hostName,
  onClose,
  onOpenTerminal,
}: {
  database: DetectedDatabase | null;
  hostName: string;
  onClose: () => void;
  onOpenTerminal: () => void;
}) {
  return (
    <Sheet
      open={database !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" className="w-full sm:max-w-[520px]">
        <SheetHeader>
          <div className="flex items-center gap-3">
            <div className="pd-icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-accent">
              <Database className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <SheetTitle className="truncate">
                Connect to {database?.label ?? "database"}
              </SheetTitle>
              <SheetDescription className="truncate">
                {hostName} · detected {database?.address ?? "locally"}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {database && (
          <>
            <div className="pd-scroll flex-1 space-y-4 p-5">
              <Surface className="space-y-1.5 p-3.5">
                <DetailRow
                  label="Status"
                  value={database.status}
                />
                <DetailRow
                  label="Version"
                  value={database.version ? `v${database.version}` : "—"}
                  mono
                />
                <DetailRow label="Address" value={database.address} mono />
                {database.socket && (
                  <DetailRow label="Socket" value={database.socket} mono />
                )}
                <DetailRow
                  label="Client"
                  value={database.client ?? "Not installed"}
                  mono={Boolean(database.client)}
                />
              </Surface>

              {database.status !== "running" ? (
                <div className="rounded-[8px] bg-warning/10 px-3 py-2.5 text-[16px] leading-6 text-warning">
                  This database service is installed but not running. Start it
                  on the host before connecting.
                </div>
              ) : database.clientCommand ? (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[16px] font-medium text-text">
                      Client command
                    </span>
                    <Badge variant="outline">terminal</Badge>
                  </div>
                  <div className="rounded-[8px] bg-surface px-3 py-2.5 font-mono text-[16px] leading-6 break-words text-muted">
                    {database.clientCommand}
                  </div>
                  <p className="mt-2 text-[16px] leading-6 text-subtle">
                    Run this command in the host terminal. Review the user and
                    database first. Shachi does not store database passwords.
                  </p>
                </div>
              ) : (
                <div className="rounded-[8px] bg-warning/10 px-3 py-2.5 text-[16px] leading-6 text-warning">
                  No database client was detected on this host. Copy the
                  endpoint and connect with your own client.
                </div>
              )}
            </div>

            <SheetFooter>
              <Button variant="secondary" size="sm" onClick={onClose}>
                Cancel
              </Button>
              {database.status === "running" && database.clientCommand && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void copyText(database.clientCommand ?? "").then(
                        (copied) =>
                          toast({
                            title: copied
                              ? "Client command copied"
                              : "Copy failed",
                            tone: copied ? "success" : "warning",
                          }),
                      );
                    }}
                  >
                    <Copy className="h-4 w-4" />
                    Copy command
                  </Button>
                  <Button variant="primary" size="sm" onClick={onOpenTerminal}>
                    <Terminal className="h-4 w-4" />
                    Open terminal
                  </Button>
                </>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function DatabaseView() {
  const connectedHost = useConnectedHost();
  const native = isNativeBackend();
  const openHostTab = useShellStore((state) => state.openHostTab);
  const [result, setResult] = useState<DatabaseScanResult | null>(null);
  const [error, setError] = useState("");
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [selected, setSelected] = useState<DetectedDatabase | null>(null);
  const host = connectedHost?.host;
  const port = connectedHost?.port;
  const user = connectedHost?.user;

  useEffect(() => {
    const targetHost = host;
    const targetPort = port;
    const targetUser = user;
    if (!native || !targetHost || !targetPort || !targetUser) return;
    const target = { host: targetHost, port: targetPort, user: targetUser };
    let cancelled = false;

    scanDatabases(target)
      .then((next) => {
        if (cancelled) return;
        setResult(next);
        setError("");
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : String(caught));
      });

    return () => {
      cancelled = true;
    };
  }, [host, native, port, refreshNonce, user]);

  if (!connectedHost) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Databases" />
        <HostRequiredState
          feature="database detection"
          icon={<Database className="h-5 w-5" />}
        />
      </div>
    );
  }

  if (!native) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader
          title="Databases"
          context={<HostScope host={connectedHost} />}
        />
        <EmptyState
          className="flex-1"
          icon={<Server className="h-5 w-5" />}
          title="Desktop database detection required"
          description="Shachi scans database servers over SSH in the desktop app."
        />
      </div>
    );
  }

  const header = (
    <PageHeader
      title="Databases"
      context={<HostScope host={connectedHost} />}
      description={
        result
          ? `${result.databases.length} detected · ${result.databases.filter((database) => database.status === "running").length} running`
          : "Detect database servers on this host."
      }
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={!result && !error}
          onClick={() => {
            setError("");
            setRefreshNonce((value) => value + 1);
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      }
    />
  );

  if (!result) {
    if (error) {
      return (
        <div className="flex h-full min-h-0 flex-col">
          {header}
          <EmptyState
            className="flex-1"
            icon={<Server className="h-5 w-5" />}
            title="Could not scan databases"
            description={error}
            actions={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setError("");
                  setRefreshNonce((value) => value + 1);
                }}
              >
                Try again
              </Button>
            }
          />
        </div>
      );
    }

    return (
      <div className="flex h-full min-h-0 flex-col">
        {header}
        <div className="flex flex-1 items-center justify-center gap-2 text-[16px] text-subtle">
          <Spinner label="Scanning for databases" />
          Scanning host for databases…
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}

      {error && (
        <div
          role="alert"
          className="mx-5 mt-3 rounded-[8px] bg-danger/10 px-3 py-2 font-mono text-[16px] leading-6 break-words whitespace-pre-wrap text-danger"
        >
          {error}
        </div>
      )}

      <div className="pd-scroll min-h-0 flex-1 p-4 xl:p-5">
        {result.databases.length === 0 ? (
          <EmptyState
            className="h-full min-h-[360px]"
            icon={<Database className="h-5 w-5" />}
            title="No database servers detected"
            description={`Checked PostgreSQL, MySQL/MariaDB, Redis, and MongoDB on ${connectedHost.name}.`}
            actions={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setRefreshNonce((value) => value + 1)}
              >
                <RefreshCw className="h-4 w-4" />
                Scan again
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {result.databases.map((database) => (
              <DatabaseCard
                key={database.id}
                database={database}
                onOpen={() => setSelected(database)}
              />
            ))}
          </div>
        )}
      </div>

      <ConnectSheet
        database={selected}
        hostName={connectedHost.name}
        onClose={() => setSelected(null)}
        onOpenTerminal={() => {
          const command = selected?.clientCommand;
          if (command) {
            void copyText(command).then((copied) => {
              if (copied) {
                toast({
                  title: "Client command copied",
                  description: "Paste it into the terminal to connect.",
                  tone: "success",
                });
              }
            });
          }
          openHostTab("terminal");
          setSelected(null);
        }}
      />
    </div>
  );
}
