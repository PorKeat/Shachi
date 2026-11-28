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
import { useMemo, useState } from "react";
import { AreaChart } from "@/components/ui/area-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Status } from "@/components/ui/status";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  cpuSeries,
  diskUsage,
  memorySeries,
  networkSeries,
  processes,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";

const ranges = ["1h", "6h", "24h", "7d"] as const;
type Range = (typeof ranges)[number];

function rangeSeries(base: number[], range: Range, seed: number) {
  const factor: Record<Range, number> = {
    "1h": 1,
    "6h": 0.94,
    "24h": 1.04,
    "7d": 1.1,
  };
  const amplitude = range === "7d" ? 6 : range === "24h" ? 4 : 3;
  const wavelength = range === "1h" ? 0.55 : range === "6h" ? 0.8 : 1.05;
  return base.map((value, index) => {
    const wave = Math.sin((index + seed) * wavelength) * amplitude;
    return Math.max(0, Math.min(100, Math.round(value * factor[range] + wave)));
  });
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
        <span className="hidden shrink-0 xl:block">
          <Sparkline data={data} color={tone} width={72} height={24} />
        </span>
      </div>
    </Surface>
  );
}

export function MonitoringView() {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setSection = useShellStore((state) => state.setSection);
  const hosts = useConnectionsStore((state) => state.hosts);
  const [range, setRange] = useState<Range>("1h");
  const [lastChecked, setLastChecked] = useState("12s ago");
  const cpuData = useMemo(() => rangeSeries(cpuSeries, range, 1), [range]);
  const memoryData = useMemo(() => rangeSeries(memorySeries, range, 3), [range]);
  const networkData = useMemo(() => rangeSeries(networkSeries, range, 5), [range]);
  const connection = hosts.find((item) => item.id === activeConnectionId) ?? hosts[0];

  if (!connection) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Monitoring" description="No host selected" />
        <EmptyState
          className="flex-1"
          icon={<Server className="h-5 w-5" />}
          title="Select a host"
          description="Add or select a host to inspect its metrics."
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSection("connections")}
            >
              Add host
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Monitoring"
        description={`${connection.name} · ${connection.os} · last ${range}`}
        actions={
          <>
            <ToggleGroup
              type="single"
              value={range}
              onValueChange={(value) => {
                if (value) setRange(value as Range);
              }}
              aria-label="Metric range"
              className="rounded-[8px] bg-surface-raised p-0.5"
            >
              {ranges.map((item) => (
                <ToggleGroupItem
                  key={item}
                  value={item}
                  className="h-9 px-3 font-mono text-subtle"
                >
                  {item}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setLastChecked("just now");
                toast({
                  title: `Metrics refreshed · ${range}`,
                  tone: "success",
                });
              }}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </>
        }
      />

      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 overflow-hidden p-4 xl:p-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            icon={Cpu}
            label="CPU"
            value={`${connection.cpu}%`}
            detail="8 vCPU · load 0.82"
            data={cpuData}
            tone="accent"
          />
          <MetricCard
            icon={MemoryStick}
            label="Memory"
            value={`${connection.memory}%`}
            detail="10.9 / 16 GB"
            data={memoryData}
            tone="success"
          />
          <MetricCard
            icon={HardDrive}
            label="Disk"
            value={`${connection.disk}%`}
            detail="43 / 80 GB"
            data={[48, 49, 50, 51, 52, 53, 53, 54, 54, 54, 54, 54]}
            tone="warning"
          />
          <MetricCard
            icon={Network}
            label="Network"
            value="1.2 MB/s"
            detail="in 840 · out 360 KB/s"
            data={networkData}
            tone="signal"
          />
        </div>

        <div className="grid min-h-0 gap-3 lg:grid-cols-2">
          <AreaChart
            data={cpuData}
            label="CPU utilization"
            value={`${connection.cpu}`}
            color="var(--accent)"
            fill
          />
          <AreaChart
            data={memoryData}
            label="Memory utilization"
            value={`${connection.memory}`}
            color="var(--success)"
            fill
          />
        </div>

        <div className="grid min-h-0 gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Surface className="flex min-h-0 flex-col overflow-hidden">
            <div className="flex shrink-0 items-center justify-between px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent" />
                <h2 className="text-[18px] font-medium text-text">Top processes</h2>
              </div>
              <Badge variant="outline">5 processes</Badge>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <Table>
                <TableHeader className="sticky top-0 bg-surface">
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
                    <TableRow key={process.pid} className="border-b border-border/50 hover:bg-surface-hover/60">
                      <TableCell className="px-3.5 py-2 font-mono text-[16px] text-subtle">{process.pid}</TableCell>
                      <TableCell className="px-3.5 py-2 font-mono text-[16px] text-text">{process.name}</TableCell>
                      <TableCell className="hidden px-3.5 py-2 font-mono text-[16px] text-muted xl:table-cell">
                        {process.user}
                      </TableCell>
                      <TableCell className="px-3.5 py-2">
                        <div className="flex items-center gap-2">
                          <span className="w-8 font-mono text-[16px] text-muted">{process.cpu}%</span>
                          <Progress
                            value={Math.min(100, process.cpu * 2)}
                            aria-label={`${process.name} CPU`}
                            className="h-1 w-16"
                          />
                        </div>
                      </TableCell>
                      <TableCell className="hidden px-3.5 py-2 font-mono text-[16px] text-muted xl:table-cell">
                        {process.memory}%
                      </TableCell>
                      <TableCell className="px-3.5 py-2">
                        <Status
                          tone={process.state === "running" ? "success" : "neutral"}
                          label={process.state}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Surface>

          <Surface className="p-3">
            <div className="mb-3 flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-warning" />
              <h2 className="text-[18px] font-medium text-text">Disk usage</h2>
            </div>
            <div className="space-y-2">
              {diskUsage.map((disk) => (
                <div key={disk.mount}>
                  <div className="mb-1 flex items-center justify-between text-[16px]">
                    <span className="font-mono text-muted">{disk.mount}</span>
                    <span className="font-mono text-subtle">{disk.used}% of {disk.size}</span>
                  </div>
                  <Progress
                    value={disk.used}
                    aria-label={`${disk.mount} usage`}
                    indicatorClassName={disk.used > 70 ? "bg-warning" : "bg-accent"}
                  />
                </div>
              ))}
            </div>
            <div className="mt-auto pt-3">
              <div className="flex items-center justify-between text-[16px]">
                <span className="text-subtle">Load average</span>
                <span className="font-mono text-muted">0.82 / 0.74 / 0.61</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[16px]">
                <span className="text-subtle">Uptime</span>
                <span className="font-mono text-muted">42d 6h</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[16px]">
                <span className="text-subtle">Last check</span>
                <span className="font-mono text-success">{lastChecked}</span>
              </div>
            </div>
          </Surface>
        </div>
      </div>
    </div>
  );
}
