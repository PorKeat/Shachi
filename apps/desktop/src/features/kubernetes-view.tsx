"use client";

import {
  Activity,
  Boxes,
  FileCode2,
  Layers,
  Network,
  Plus,
  RefreshCw,
  ScrollText,
} from "lucide-react";
import { useState } from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { StatusDot } from "@/components/ui/status-dot";
import { Tabs } from "@/components/ui/tabs";
import {
  k8sEvents,
  logLines,
  pods,
  yamlSample,
  type Pod,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

type MainTab = "pods" | "workloads" | "services" | "events";
type DetailTab = "logs" | "events" | "yaml";

const workloads = [
  { name: "api", kind: "Deployment", ready: "2/2", updated: 2, available: 2, age: "3d" },
  { name: "worker", kind: "Deployment", ready: "1/1", updated: 1, available: 1, age: "3d" },
  { name: "web", kind: "Deployment", ready: "0/1", updated: 1, available: 0, age: "18m" },
  { name: "redis", kind: "StatefulSet", ready: "1/1", updated: 1, available: 1, age: "12d" },
];

const services = [
  { name: "api", type: "ClusterIP", clusterIP: "10.96.12.41", ports: "8080/TCP", age: "42d" },
  { name: "web", type: "ClusterIP", clusterIP: "10.96.18.7", ports: "80/TCP, 443/TCP", age: "42d" },
  { name: "redis", type: "ClusterIP", clusterIP: "10.96.4.19", ports: "6379/TCP", age: "12d" },
];

function podTone(status: Pod["status"]) {
  return status === "Running"
    ? "success"
    : status === "Pending"
      ? "warning"
      : "danger";
}

function podDot(status: Pod["status"]) {
  return status === "Running" ? "online" : status === "Pending" ? "degraded" : "error";
}

function PodDetail({ pod }: { pod: Pod }) {
  const [tab, setTab] = useState<DetailTab>("logs");
  return (
    <div className="flex h-full min-h-0 flex-col border-t border-border bg-sidebar/30">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-3">
        <Boxes className="h-4 w-4 text-signal" />
        <span className="truncate font-mono text-[16px] text-text">{pod.name}</span>
        <Badge variant={podTone(pod.status)}>{pod.status}</Badge>
        <span className="font-mono text-[16px] text-subtle">{pod.namespace}</span>
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="xs"
          onClick={() =>
            toast({
              title: "Pod shell",
              description: "Exec into pods is wired in the Kubernetes phase.",
              tone: "info",
            })
          }
        >
          <ScrollText className="h-4 w-4" />
          Exec
        </Button>
      </div>
      <Tabs
        items={[
          { id: "logs", label: "Logs", icon: <ScrollText className="h-4 w-4" /> },
          { id: "events", label: "Events", icon: <Activity className="h-4 w-4" /> },
          { id: "yaml", label: "YAML", icon: <FileCode2 className="h-4 w-4" /> },
        ]}
        value={tab}
        onValueChange={(value) => setTab(value as DetailTab)}
        className="shrink-0"
      />
      <div className="pd-scroll min-h-0 flex-1">
        {tab === "logs" && (
          <div className="px-3.5 py-2.5 font-mono text-[16px]">
            {logLines.map((line, index) => (
              <div key={`${line.time}-${index}`} className="flex gap-2 border-b border-border/40 py-1 last:border-b-0">
                <span className="shrink-0 text-subtle/70">{line.time}</span>
                <span
                  className={cn(
                    "w-10 shrink-0",
                    line.level === "ERROR"
                      ? "text-danger"
                      : line.level === "WARN"
                        ? "text-warning"
                        : "text-signal/80",
                  )}
                >
                  {line.level}
                </span>
                <span className="min-w-0 truncate text-muted">{line.message}</span>
              </div>
            ))}
          </div>
        )}
        {tab === "events" && (
          <div className="px-3.5 py-2.5">
            {k8sEvents.map((event) => (
              <div key={`${event.time}-${event.reason}`} className="flex items-start gap-2 border-b border-border/40 py-1.5 last:border-b-0">
                <Badge variant={event.type === "Warning" ? "warning" : "outline"}>
                  {event.type}
                </Badge>
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] text-text">{event.reason}</div>
                  <div className="mt-0.5 text-[16px] text-subtle">{event.message}</div>
                </div>
                <span className="font-mono text-[16px] text-subtle">{event.time}</span>
              </div>
            ))}
          </div>
        )}
        {tab === "yaml" && (
          <pre className="px-3.5 py-2.5 font-mono text-[16px] leading-6 text-code-text">
            {yamlSample}
          </pre>
        )}
      </div>
    </div>
  );
}

export function KubernetesView() {
  const selectedPodName = useShellStore((state) => state.selectedPodName);
  const setSelectedPodName = useShellStore((state) => state.setSelectedPodName);
  const [tab, setTab] = useState<MainTab>("pods");
  const selectedPod = pods.find((pod) => pod.name === selectedPodName) ?? pods[0];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Kubernetes"
        description="prod-ap-southeast-1 · payments · 12 pods · 11 ready"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => toast({ title: "Cluster refreshed", tone: "success" })}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                toast({
                  title: "Apply YAML",
                  description: "The manifest editor is part of the Kubernetes phase.",
                  tone: "info",
                })
              }
            >
              <Plus className="h-4 w-4" />
              Apply YAML
            </Button>
          </>
        }
      />

      <Tabs
        items={[
          { id: "pods", label: "Pods", icon: <Boxes className="h-4 w-4" />, count: 12 },
          { id: "workloads", label: "Workloads", icon: <Layers className="h-4 w-4" />, count: 4 },
          { id: "services", label: "Services", icon: <Network className="h-4 w-4" />, count: 3 },
          { id: "events", label: "Events", icon: <Activity className="h-4 w-4" />, count: 4 },
        ]}
        value={tab}
        onValueChange={(value) => setTab(value as MainTab)}
      />

      {tab === "pods" && (
        <PanelGroup direction="vertical" className="min-h-0 flex-1">
          <Panel defaultSize={54} minSize={28} className="min-h-0">
            <div className="pd-scroll h-full min-h-0">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 z-10 bg-surface">
                  <tr className="border-b border-border">
                    {["Name", "Ready", "Status", "Restarts", "Age", "CPU", "Memory", "Node"].map(
                      (header) => (
                        <th
                          key={header}
                          className={cn(
                            "px-3.5 py-2.5 text-[16px] font-medium text-subtle",
                            (header === "Age" || header === "Node") &&
                              "hidden xl:table-cell",
                          )}
                        >
                          {header}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {pods.map((pod) => (
                    <tr
                      key={pod.name}
                      onClick={() => setSelectedPodName(pod.name)}
                      className={cn(
                        "cursor-pointer border-b border-border/50 transition-colors hover:bg-surface-hover/60",
                        pod.name === selectedPodName && "bg-accent/[0.05]",
                      )}
                    >
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <StatusDot status={podDot(pod.status)} />
                          <span className="font-mono text-[16px] text-text">{pod.name}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.ready}</td>
                      <td className="px-3.5 py-2.5"><Badge variant={podTone(pod.status)}>{pod.status}</Badge></td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.restarts}</td>
                      <td className="hidden px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">{pod.age}</td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.cpu}</td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.memory}</td>
                      <td className="hidden px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">{pod.node}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <PanelResizeHandle className="h-px bg-border transition-colors hover:bg-accent/50" />
          <Panel defaultSize={46} minSize={25} className="min-h-0">
            <PodDetail pod={selectedPod} />
          </Panel>
        </PanelGroup>
      )}

      {tab === "workloads" && (
        <div className="pd-scroll min-h-0 flex-1">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border">
                {["Name", "Kind", "Ready", "Updated", "Available", "Age"].map((header) => (
                  <th key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {workloads.map((workload) => (
                <tr key={workload.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-text">{workload.name}</td>
                  <td className="px-3.5 py-2.5"><Badge variant="outline">{workload.kind}</Badge></td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{workload.ready}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{workload.updated}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{workload.available}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{workload.age}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "services" && (
        <div className="pd-scroll min-h-0 flex-1">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border">
                {["Name", "Type", "Cluster IP", "Ports", "Age"].map((header) => (
                  <th key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-text">{service.name}</td>
                  <td className="px-3.5 py-2.5"><Badge variant="outline">{service.type}</Badge></td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{service.clusterIP}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{service.ports}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{service.age}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "events" && (
        <div className="pd-scroll min-h-0 flex-1 p-3">
          {k8sEvents.map((event) => (
            <div key={`${event.time}-${event.reason}`} className="flex items-start gap-2 border-b border-border/50 py-2 last:border-b-0">
              <Badge variant={event.type === "Warning" ? "warning" : "outline"}>
                {event.type}
              </Badge>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] text-text">{event.reason}</div>
                <div className="mt-0.5 text-[16px] text-subtle">{event.message}</div>
              </div>
              <span className="font-mono text-[16px] text-subtle">{event.time}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
