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
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/ui/page-header";
import { StatusDot } from "@/components/ui/status-dot";
import { connections, tunnels, type Tunnel } from "@/lib/mock-data";
import { sumTrafficLabels } from "@/lib/format";
import { cn } from "@/lib/utils";
import { toast } from "@/stores/use-toast-store";

export function PortsView() {
  const [rows, setRows] = useState<Tunnel[]>(tunnels);
  const [localPort, setLocalPort] = useState("5432");
  const [remote, setRemote] = useState("10.24.8.21:5432");
  const [host, setHost] = useState("prod-db-01");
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
    if (!localPort.trim() || !remote.trim()) {
      toast({ title: "Local and remote ports are required", tone: "warning" });
      return;
    }
    const tunnel: Tunnel = {
      id: `t-${Date.now()}`,
      local: `localhost:${localPort.trim()}`,
      remote: remote.trim(),
      host,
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
            <div key={item.label} className="rounded-[10px] bg-surface p-3.5">
              <div className="text-[16px] font-medium text-subtle">
                {item.label}
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.03em] text-text">
                {item.value}
              </div>
              <div className="mt-0.5 text-[16px] text-subtle">{item.detail}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-[10px] bg-surface p-3.5">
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
                placeholder="10.24.8.21:5432"
                className="font-mono text-[16px]"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[16px] uppercase tracking-[0.1em] text-subtle">
                Via host
              </label>
              <Select
                value={host}
                onValueChange={setHost}
                options={connections
                  .filter((connection) => connection.status !== "offline")
                  .map((connection) => ({
                    value: connection.name,
                    label: connection.name,
                  }))}
                label="Via host"
                fullWidth
                className="font-mono"
              />
            </div>
            <div className="flex items-end">
              <Button variant="primary" size="sm" onClick={createTunnel}>
                <Plus className="h-4 w-4" />
                Create tunnel
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-[10px] bg-surface">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-signal" />
              <h2 className="text-[16px] font-medium text-text">Tunnels</h2>
            </div>
            <Badge variant="success">{active} active</Badge>
          </div>
          <div className="pd-scroll min-h-0">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-border">
                  {["Local", "Remote", "Via", "Status", "Traffic", "Uptime", ""].map((header) => (
                    <th key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((tunnel) => (
                  <tr key={tunnel.id} className="border-b border-border/50 hover:bg-surface-hover/60">
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          className={cn(
                            "h-4 w-4",
                            tunnel.status === "active" ? "text-success" : "text-subtle",
                          )}
                        />
                        <span className="font-mono text-[16px] text-text">{tunnel.local}</span>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{tunnel.remote}</td>
                    <td className="px-3.5 py-2.5">
                      <Badge variant="outline">{tunnel.host}</Badge>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <StatusDot
                          status={tunnel.status === "active" ? "online" : tunnel.status === "error" ? "error" : "offline"}
                        />
                        <span className="font-mono text-[16px] text-muted">{tunnel.status}</span>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{tunnel.traffic}</td>
                    <td className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{tunnel.uptime}</td>
                    <td className="px-3.5 py-2.5 text-right">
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
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9"
                          aria-label="Copy tunnel address"
                          onClick={() => {
                            navigator.clipboard.writeText(tunnel.local);
                            toast({ title: "Tunnel address copied", tone: "success" });
                          }}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-danger/70 hover:text-danger"
                          aria-label="Remove tunnel"
                          onClick={() => {
                            setRows((current) => current.filter((row) => row.id !== tunnel.id));
                            toast({ title: "Tunnel removed", tone: "info" });
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex h-10 items-center justify-between border-t border-border px-4 font-mono text-[16px] text-subtle">
            <span>{rows.length} tunnels · {conflicts} conflicts</span>
            <span className="flex items-center gap-1">
              <Clock3 className="h-4 w-4" />
              tunnels close with their session
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
