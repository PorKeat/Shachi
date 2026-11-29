"use client";

import {
  Activity,
  Cpu,
  HardDrive,
  MemoryStick,
  Network,
  RefreshCw,
  Server,
} from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { AreaChart } from "@/components/ui/area-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { HostRequiredState, HostScope } from "@/components/host-context";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { Status, type StatusTone } from "@/components/ui/status";
import { Sparkline } from "@/components/ui/sparkline";
import { Surface } from "@/components/ui/surface";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { cn } from "@/lib/utils";
import { formatBytes, formatRate, formatUptime } from "@/lib/format";
import { isNativeBackend } from "@/services/native-backend";
import {
  readMonitorSnapshot,
  type MonitorProcess,
  type MonitorSnapshot,
} from "@/services/monitoring";

const REFRESH_MS = 5_000;
const HISTORY_POINTS = 48;

interface MetricHistory {
  cpu: number[];
  memory: number[];
  network: number[];
  disk: number[];
}

const emptyHistory: MetricHistory = {
  cpu: [],
  memory: [],
  network: [],
  disk: [],
};

function appendPoint(values: number[], value: number) {
  const next = [...values, value].slice(-HISTORY_POINTS);
  return next.length === 1 ? [value, value] : next;
}

function processTone(state: MonitorProcess["state"]): StatusTone {
  if (state === "running") return "success";
  if (state === "zombie") return "danger";
  if (state === "stopped") return "warning";
  return "neutral";
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  data,
  tone,
}: {
  icon: typeof Cpu;
  label: string;
  value: string;
  detail: string;
  data: number[];
  tone: "accent" | "success" | "warning" | "signal";
}) {
  const colors = {
    accent: "text-accent",
    success: "text-success",
    warning: "text-warning",
    signal: "text-signal",
  };
  return (
    <Surface className="p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-[16px] leading-5 text-muted">
          <Icon className={cn("h-4 w-4 shrink-0", colors[tone])} />
          <span className="truncate">{label}</span>
        </div>
        <span className="shrink-0 font-mono text-[16px] leading-5 text-subtle">
          live
        </span>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[24px] font-semibold leading-none tracking-[-0.03em] text-text">
            {value}
          </div>
          <div
            className="mt-1 truncate text-[16px] leading-5 text-subtle"
            title={detail}
          >
            {detail}
          </div>
        </div>
        {data.length > 0 && (
          <span className="hidden shrink-0 xl:block">
            <Sparkline data={data} color={tone} width={72} height={24} />
          </span>
        )}
      </div>
    </Surface>
  );
}

function ProcessTable({ processes }: { processes: MonitorProcess[] }) {
  if (processes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-[16px] text-subtle">
        No process data
      </div>
    );
  }

  return (
    <Table>
      <TableHeader className="sticky top-0 z-10 bg-surface">
        <TableRow>
          {["PID", "Process", "User", "CPU", "Memory", "State"].map((header) => (
            <TableHead
              key={header}
              className={cn(
                "px-3.5 py-2 text-[16px] font-medium text-subtle",
                (header === "User" || header === "Memory") &&
                  "hidden xl:table-cell",
              )}
            >
              {header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {processes.map((process) => (
          <TableRow
            key={process.pid}
            className="border-b border-border/50 hover:bg-surface-hover/60"
          >
            <TableCell className="px-3.5 py-2 font-mono text-[16px] text-subtle">
              {process.pid}
            </TableCell>
            <TableCell className="px-3.5 py-2 font-mono text-[16px] text-text">
              {process.name}
            </TableCell>
            <TableCell className="hidden px-3.5 py-2 font-mono text-[16px] text-muted xl:table-cell">
              {process.user}
            </TableCell>
            <TableCell className="px-3.5 py-2">
              <div className="flex items-center gap-2">
                <span className="w-12 font-mono text-[16px] text-muted">
                  {process.cpu.toFixed(1)}%
                </span>
                <Progress
                  value={Math.min(100, process.cpu)}
                  aria-label={`${process.name} CPU`}
                  className="h-1 w-16"
                />
              </div>
            </TableCell>
            <TableCell className="hidden px-3.5 py-2 font-mono text-[16px] text-muted xl:table-cell">
              {process.memory.toFixed(1)}%
            </TableCell>
            <TableCell className="px-3.5 py-2">
              <Status
                tone={processTone(process.state)}
                label={process.state}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function MonitoringView() {
  const connectedHost = useConnectedHost();
  const native = isNativeBackend();
  const [snapshot, setSnapshot] = useState<MonitorSnapshot | null>(null);
  const [history, setHistory] = useState<MetricHistory>(emptyHistory);
  const [error, setError] = useState("");
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const host = connectedHost?.host;
  const port = connectedHost?.port;
  const user = connectedHost?.user;
  const identityFile = connectedHost?.identityFile;

  useEffect(() => {
    const targetHost = host;
    const targetPort = port;
    const targetUser = user;
    if (!native || !targetHost || !targetPort || !targetUser) return;
    const target = {
      host: targetHost,
      port: targetPort,
      user: targetUser,
      identityFile,
    };
    let cancelled = false;
    let busy = false;

    async function load() {
      if (busy) return;
      busy = true;
      try {
        const result = await readMonitorSnapshot(target);
        if (cancelled) return;
        setSnapshot(result);
        setLastChecked(new Date());
        setError("");
        setHistory((current) => ({
          cpu: appendPoint(current.cpu, result.cpuPercent),
          memory: appendPoint(current.memory, result.memoryPercent),
          network: appendPoint(
            current.network,
            result.networkRxBytesPerSec + result.networkTxBytesPerSec,
          ),
          disk: appendPoint(current.disk, result.diskPercent),
        }));
      } catch (caught) {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : String(caught));
      } finally {
        busy = false;
      }
    }

    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [host, identityFile, native, port, refreshNonce, user]);

  if (!connectedHost) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Monitoring" />
        <HostRequiredState
          feature="Monitoring"
          icon={<Server className="h-5 w-5" />}
        />
      </div>
    );
  }

  if (!native) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader
          title="Monitoring"
          context={<HostScope host={connectedHost} />}
        />
        <EmptyState
          className="flex-1"
          icon={<Server className="h-5 w-5" />}
          title="Desktop monitoring required"
          description="Live host metrics are collected over SSH in the Shachi desktop app."
        />
      </div>
    );
  }

  const header = (
    <PageHeader
      title="Monitoring"
      context={<HostScope host={connectedHost} />}
      description={`${connectedHost.os || "Linux"} · live`}
      actions={
        snapshot ? (
          <>
            <Badge variant="outline">5s refresh</Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRefreshNonce((value) => value + 1)}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </>
        ) : undefined
      }
    />
  );

  if (!snapshot) {
    if (error) {
      return (
        <div className="flex h-full min-h-0 flex-col">
          {header}
          <EmptyState
            className="flex-1"
            icon={<Server className="h-5 w-5" />}
            title="Could not read live metrics"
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
          <Spinner label="Reading live metrics" />
          Reading live metrics…
        </div>
      </div>
    );
  }

  const cpu = Math.round(snapshot.cpuPercent);
  const memory = Math.round(snapshot.memoryPercent);
  const disk = Math.round(snapshot.diskPercent);
  const hasDisks = snapshot.disks.length > 0;
  const network = snapshot.networkRxBytesPerSec + snapshot.networkTxBytesPerSec;
  const lastCheckedLabel = lastChecked
    ? lastChecked.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";
  const loadPrimary = snapshot.loadAverage.split(" / ")[0] ?? snapshot.loadAverage;
  const cpuDetail =
    snapshot.cpuCores > 0
      ? `${snapshot.cpuCores} vCPU · load ${loadPrimary}`
      : `load ${loadPrimary}`;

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

      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 overflow-hidden p-4 xl:p-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            icon={Cpu}
            label="CPU"
            value={`${cpu}%`}
            detail={cpuDetail}
            data={history.cpu}
            tone="accent"
          />
          <MetricCard
            icon={MemoryStick}
            label="Memory"
            value={`${memory}%`}
            detail={`${formatBytes(snapshot.memoryUsedBytes)} / ${formatBytes(snapshot.memoryTotalBytes)}`}
            data={history.memory}
            tone="success"
          />
          <MetricCard
            icon={HardDrive}
            label="Disk"
            value={hasDisks ? `${disk}%` : "—"}
            detail={
              hasDisks
                ? `${formatBytes(snapshot.diskUsedBytes)} / ${formatBytes(snapshot.diskTotalBytes)}`
                : "No disk data"
            }
            data={history.disk}
            tone="warning"
          />
          <MetricCard
            icon={Network}
            label="Network"
            value={formatRate(network)}
            detail={`in ${formatRate(snapshot.networkRxBytesPerSec)} · out ${formatRate(snapshot.networkTxBytesPerSec)}`}
            data={history.network}
            tone="signal"
          />
        </div>

        <div className="grid min-h-0 gap-3 lg:grid-cols-2">
          <AreaChart
            data={history.cpu}
            label="CPU utilization"
            value={`${cpu}`}
            color="var(--accent)"
            fill
          />
          <AreaChart
            data={history.memory}
            label="Memory utilization"
            value={`${memory}`}
            color="var(--success)"
            fill
          />
        </div>

        <div className="grid min-h-0 gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Surface className="flex min-h-0 flex-col overflow-hidden">
            <div className="flex shrink-0 items-center justify-between px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent" />
                <h2 className="text-[18px] font-medium text-text">
                  Top processes
                </h2>
              </div>
              <Badge variant="outline">
                {snapshot.processes.length} processes
              </Badge>
            </div>
            <div className="pd-scroll min-h-0 flex-1">
              <ProcessTable processes={snapshot.processes} />
            </div>
          </Surface>

          <Surface className="flex min-h-0 flex-col p-3">
            <div className="mb-3 flex shrink-0 items-center gap-2">
              <HardDrive className="h-4 w-4 text-warning" />
              <h2 className="text-[18px] font-medium text-text">Disk usage</h2>
            </div>
            <div className="pd-scroll min-h-0 flex-1 space-y-2 pr-1">
              {snapshot.disks.length === 0 ? (
                <div className="py-6 text-center text-[16px] text-subtle">
                  No disk data
                </div>
              ) : (
                snapshot.disks.map((disk) => (
                  <div key={disk.mount}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[16px]">
                      <span
                        className="truncate font-mono text-muted"
                        title={disk.filesystem}
                      >
                        {disk.mount}
                      </span>
                      <span className="shrink-0 font-mono text-subtle">
                        {Math.round(disk.usedPercent)}% of{" "}
                        {formatBytes(disk.totalBytes)}
                      </span>
                    </div>
                    <Progress
                      value={disk.usedPercent}
                      aria-label={`${disk.mount} usage`}
                      indicatorClassName={
                        disk.usedPercent >= 90
                          ? "bg-danger"
                          : disk.usedPercent >= 75
                            ? "bg-warning"
                            : "bg-accent"
                      }
                    />
                  </div>
                ))
              )}
            </div>
            <div className="mt-3 shrink-0 pt-1">
              <div className="flex items-center justify-between text-[16px]">
                <span className="text-subtle">Load average</span>
                <span className="font-mono text-muted">
                  {snapshot.loadAverage}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[16px]">
                <span className="text-subtle">Uptime</span>
                <span className="font-mono text-muted">
                  {formatUptime(snapshot.uptimeSeconds)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[16px]">
                <span className="text-subtle">Last check</span>
                <span
                  className={cn(
                    "font-mono",
                    error ? "text-danger" : "text-success",
                  )}
                >
                  {lastCheckedLabel}
                </span>
              </div>
            </div>
          </Surface>
        </div>
      </div>
    </div>
  );
}
