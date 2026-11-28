"use client";

import {
  ArrowLeftRight,
  Clock3,
  Copy,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "@/components/ui/icons";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { SelectField as Select } from "@/components/ui/select-field";
import { PageHeader } from "@/components/ui/page-header";
import { PopoverMenu, PopoverMenuItem } from "@/components/ui/popover-menu";
import { Status, type StatusTone } from "@/components/ui/status";
import { Surface } from "@/components/ui/surface";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { copyText } from "@/lib/clipboard";
import { sumTrafficLabels } from "@/lib/format";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { useConnectionsStore } from "@/stores/use-connections-store";

interface Tunnel {
  id: string;
  local: string;
  remote: string;
  host: string;
  status: "active" | "stopped" | "error";
  traffic: string;
  uptime: string;
}

function tunnelTone(status: Tunnel["status"]): StatusTone {
  return status === "active"
    ? "success"
    : status === "error"
      ? "danger"
      : "neutral";
}

export function PortsView() {
  const [rows, setRows] = useState<Tunnel[]>([]);
  const [localPort, setLocalPort] = useState("5432");
  const [remote, setRemote] = useState("");
  const [host, setHost] = useState("");
  const hosts = useConnectionsStore((state) => state.hosts);
  const selectedHost = host || hosts[0]?.name || "";
  const active = rows.filter((row) => row.status === "active").length;
  const stopped = rows.filter((row) => row.status === "stopped").length;
  const conflicts = rows.length - new Set(rows.map((row) => row.local)).size;
  const traffic = sumTrafficLabels(rows.map((row) => row.traffic));

  function toggleTunnel(id: string) {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        const nextStatus = row.status === "active" ? "stopped" : "active";
        toast({
          title: nextStatus === "active" ? "Tunnel started" : "Tunnel stopped",
          description: `${row.local} → ${row.remote}`,
          tone: nextStatus === "active" ? "success" : "info",
        });
        return { ...row, status: nextStatus, uptime: nextStatus === "active" ? "now" : "—" };
      }),
    );
  }

  function createTunnel() {
    if (!selectedHost) {
      toast({ title: "Add a host before creating a tunnel", tone: "warning" });
      return;
    }
    if (!localPort.trim() || !remote.trim()) {
      toast({ title: "Local and remote ports are required", tone: "warning" });
      return;
    }
    const tunnel: Tunnel = {
      id: `t-${Date.now()}`,
      local: `localhost:${localPort.trim()}`,
      remote: remote.trim(),
      host: selectedHost,
      status: "active",
      traffic: "0 B",
      uptime: "now",
    };
    setRows((current) => [tunnel, ...current]);
    toast({
      title: "Tunnel created",
      description: `${tunnel.local} → ${tunnel.remote}`,
      tone: "success",
    });
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Port forwarding"
        description={`${rows.length} tunnels · ${active} active · ${stopped} stopped · ${conflicts} conflicts`}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => toast({ title: "Tunnel state refreshed", tone: "success" })}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      <div className="pd-scroll min-h-0 flex-1 p-5">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: "Active", value: String(active), detail: "forwarding" },
            { label: "Stopped", value: String(stopped), detail: "idle" },
            { label: "Traffic", value: traffic, detail: "this session" },
            { label: "Conflicts", value: String(conflicts), detail: "local ports" },
          ].map((item) => (
            <Surface key={item.label} className="p-3.5">
              <div className="text-[16px] font-medium text-subtle">
                {item.label}
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.03em] text-text">
                {item.value}
              </div>
              <div className="mt-0.5 text-[16px] text-subtle">{item.detail}</div>
            </Surface>
          ))}
        </div>

        <Surface className="mt-4 p-3.5">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-accent" />
            <h2 className="text-[16px] font-medium text-text">New tunnel</h2>
            <Badge variant="outline" className="ml-auto">
              SSH local forward
            </Badge>
          </div>
          <div className="grid gap-2 md:grid-cols-[120px_1fr_180px_auto]">
            <div>
              <label className="mb-1 block font-mono text-[16px] uppercase tracking-[0.1em] text-subtle">
                Local port
              </label>
              <Input
                value={localPort}
                onChange={(event) => setLocalPort(event.target.value)}
                aria-label="Local port"
                placeholder="5432"
                inputMode="numeric"
                className="font-mono text-[16px]"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[16px] uppercase tracking-[0.1em] text-subtle">
                Remote host:port
              </label>
              <Input
                value={remote}
                onChange={(event) => setRemote(event.target.value)}
                aria-label="Remote host and port"
                placeholder="10.24.8.21:5432"
                className="font-mono text-[16px]"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[16px] uppercase tracking-[0.1em] text-subtle">
                Via host
              </label>
              <Select
                value={selectedHost}
                onValueChange={setHost}
                options={hosts
                  .filter((connection) => connection.status !== "offline")
                  .map((connection) => ({
                    value: connection.name,
                    label: connection.name,
                  }))}
                label="Via host"
                fullWidth
                className="font-mono"
                disabled={hosts.length === 0}
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="primary"
                size="sm"
                onClick={createTunnel}
                disabled={hosts.length === 0}
              >
                <Plus className="h-4 w-4" />
                Create tunnel
              </Button>
            </div>
          </div>
        </Surface>

        <Surface className="mt-4 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-signal" />
              <h2 className="text-[16px] font-medium text-text">Tunnels</h2>
            </div>
            <Status tone="success" label={`${active} active`} />
          </div>
          {rows.length === 0 ? (
            <EmptyState
              className="min-h-[220px]"
              icon={<ArrowLeftRight className="h-5 w-5" />}
              title="No tunnels yet"
              description="Create a tunnel above to forward a local port."
            />
          ) : (
          <div className="pd-scroll min-h-0">
            <Table>
              <TableHeader className="sticky top-0 bg-surface">
                <TableRow>
                  {["Local", "Remote", "Via", "Status", "Traffic", "Uptime", ""].map((header) => (
                    <TableHead key={header} className="px-3.5 py-2.5">
                      {header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((tunnel) => (
                  <TableRow key={tunnel.id}>
                    <TableCell className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          className={cn(
                            "h-4 w-4",
                            tunnel.status === "active" ? "text-success" : "text-subtle",
                          )}
                        />
                        <span className="font-mono text-[16px] text-text">{tunnel.local}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{tunnel.remote}</TableCell>
                    <TableCell className="px-3.5 py-2.5">
                      <Badge variant="outline">{tunnel.host}</Badge>
                    </TableCell>
                    <TableCell className="px-3.5 py-2.5">
                      <Status
                        tone={tunnelTone(tunnel.status)}
                        label={tunnel.status}
                      />
                    </TableCell>
                    <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{tunnel.traffic}</TableCell>
                    <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{tunnel.uptime}</TableCell>
                    <TableCell className="px-3.5 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9"
                          aria-label={tunnel.status === "active" ? "Stop tunnel" : "Start tunnel"}
                          onClick={() => toggleTunnel(tunnel.id)}
                        >
                          {tunnel.status === "active" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </Button>
                        <PopoverMenu
                          label={`Actions for ${tunnel.local}`}
                          className="ml-auto"
                        >
                          <PopoverMenuItem
                            icon={Copy}
                            onClick={() => {
                              void copyText(tunnel.local).then((copied) =>
                                toast({
                                  title: copied
                                    ? "Tunnel address copied"
                                    : "Copy failed",
                                  tone: copied ? "success" : "warning",
                                }),
                              );
                            }}
                          >
                            Copy address
                          </PopoverMenuItem>
                          <PopoverMenuItem
                            icon={Trash2}
                            danger
                            onClick={() => {
                              setRows((current) =>
                                current.filter((row) => row.id !== tunnel.id),
                              );
                              toast({ title: "Tunnel removed", tone: "info" });
                            }}
                          >
                            Remove tunnel
                          </PopoverMenuItem>
                        </PopoverMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          )}
          <div className="flex h-10 items-center justify-between px-4 font-mono text-[16px] text-subtle">
            <span>{rows.length} tunnels · {conflicts} conflicts</span>
            <span className="flex items-center gap-1">
              <Clock3 className="h-4 w-4" />
              tunnels close with their session
            </span>
          </div>
        </Surface>
      </div>
    </div>
  );
}
