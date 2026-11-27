"use client";

import {
  Activity,
  Cpu,
  HardDrive,
  MemoryStick,
  Network,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { AreaChart } from "@/components/ui/area-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Sparkline } from "@/components/ui/sparkline";
import {
  connections,
  cpuSeries,
  diskUsage,
  memorySeries,
  networkSeries,
  processes,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

const ranges = ["1h", "6h", "24h", "7d"] as const;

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
    <div className="rounded-[10px] bg-surface p-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[16px] text-muted">
          <Icon className={cn("h-4 w-4", colors[tone])} />
          {label}
        </div>
        <span className="font-mono text-[16px] text-subtle">live</span>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          <div className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-text">
            {value}
          </div>
          <div className="mt-1 text-[16px] text-subtle">{detail}</div>
        </div>
        <Sparkline data={data} color={tone} width={72} height={24} />
      </div>
    </div>
  );
}

export function MonitoringView() {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const [range, setRange] = useState<(typeof ranges)[number]>("1h");
  const connection = connections.find((item) => item.id === activeConnectionId) ?? connections[0];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Monitoring"
        description={`${connection.name} · ${connection.os} · last ${range}`}
        actions={
          <>
            <div className="flex items-center rounded-[8px] bg-surface-raised p-0.5">
              {ranges.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRange(item)}
                  className={cn(
                    "h-9 rounded-[6px] px-3 font-mono text-[16px] transition-colors",
                    range === item
                      ? "bg-accent/15 text-accent"
                      : "text-subtle hover:text-text",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => toast({ title: "Metrics refreshed", tone: "success" })}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </>
        }
      />

      <div className="pd-scroll min-h-0 flex-1 p-5">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <MetricCard
            icon={Cpu}
            label="CPU"
            value={`${connection.cpu}%`}
            detail="8 vCPU · load 0.82"
            data={cpuSeries}
            tone="accent"
          />
          <MetricCard
            icon={MemoryStick}
            label="Memory"
            value={`${connection.memory}%`}
            detail="10.9 / 16 GB"
            data={memorySeries}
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
            detail="in 840 KB/s · out 360 KB/s"
            data={networkSeries}
            tone="signal"
          />
        </div>

        <div className="mt-4 grid gap-3 xl:grid-cols-2">
          <AreaChart
            data={cpuSeries}
            label="CPU utilization"
            value={`${connection.cpu}`}
            color="var(--accent)"
          />
          <AreaChart
            data={memorySeries}
            label="Memory utilization"
            value={`${connection.memory}`}
            color="var(--success)"
          />
        </div>

        <div className="mt-4 grid gap-3 xl:grid-cols-[1fr_320px]">
          <div className="rounded-[10px] bg-surface">
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent" />
                <h2 className="text-[18px] font-medium text-text">Top processes</h2>
              </div>
              <Badge variant="outline">5 processes</Badge>
            </div>
            <div className="pd-scroll max-h-[260px]">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 bg-surface">
                  <tr className="border-b border-border">
                    {["PID", "Process", "User", "CPU", "Memory", "State"].map((header) => (
                      <th key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {processes.map((process) => (
                    <tr key={process.pid} className="border-b border-border/50 hover:bg-surface-hover/60">
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{process.pid}</td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-text">{process.name}</td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{process.user}</td>
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="w-8 font-mono text-[16px] text-muted">{process.cpu}%</span>
                          <div className="h-1 w-16 overflow-hidden rounded-full bg-surface-hover">
                            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, process.cpu * 2)}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{process.memory}%</td>
                      <td className="px-3.5 py-2.5">
                        <Badge variant={process.state === "running" ? "success" : "outline"}>
                          {process.state}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-[10px] bg-surface p-3.5">
            <div className="mb-3 flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-warning" />
              <h2 className="text-[18px] font-medium text-text">Disk usage</h2>
            </div>
            <div className="space-y-3">
              {diskUsage.map((disk) => (
                <div key={disk.mount}>
                  <div className="mb-1 flex items-center justify-between text-[16px]">
                    <span className="font-mono text-muted">{disk.mount}</span>
                    <span className="font-mono text-subtle">{disk.used}% of {disk.size}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        disk.used > 70 ? "bg-warning" : "bg-accent",
                      )}
                      style={{ width: `${disk.used}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-border pt-3">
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
                <span className="font-mono text-success">12s ago</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
