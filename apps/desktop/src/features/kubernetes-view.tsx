"use client";

import {
  Activity,
  Boxes,
  FileCode2,
  Layers,
  Network,
  PanelBottomClose,
  PanelBottomOpen,
  Plus,
  RefreshCw,
  ScrollText,
} from "@/components/ui/icons";
import { useRef, useState, type FormEvent } from "react";
import {
  Panel,
  PanelGroup,
  type ImperativePanelHandle,
} from "react-resizable-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { ResizeHandle } from "@/components/ui/resize-handle";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Status, type StatusTone } from "@/components/ui/status";
import { Textarea } from "@/components/ui/textarea";
import { TabsBar } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  k8sEvents,
  k8sServices,
  k8sWorkloads,
  logLines,
  pods,
  yamlSample,
  type Pod,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useCapabilityStore } from "@/stores/use-capability-store";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";

type MainTab = "pods" | "workloads" | "services" | "events";
type DetailTab = "logs" | "events" | "yaml";

function podTone(status: Pod["status"]): StatusTone {
  return status === "Running"
    ? "success"
    : status === "Pending"
      ? "warning"
      : "danger";
}

function ApplyYamlDialog({
  open,
  namespace,
  onClose,
  onApply,
}: {
  open: boolean;
  namespace: string;
  onClose: () => void;
  onApply: () => void;
}) {
  const [manifest, setManifest] = useState(yamlSample);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manifest.trim()) {
      setError("Paste a manifest before applying.");
      return;
    }
    onApply();
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[620px]">
        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Apply YAML</SheetTitle>
            <SheetDescription>
              Apply a manifest to the {namespace} namespace.
            </SheetDescription>
          </SheetHeader>
          <div className="pd-scroll min-h-0 flex-1 p-5">
            <Textarea
              value={manifest}
              onChange={(event) => {
                setManifest(event.target.value);
                setError("");
              }}
              aria-label="Kubernetes manifest"
              className="min-h-[340px]"
              autoFocus
            />
            {error && <p className="mt-2 text-[16px] text-danger">{error}</p>}
          </div>
          <SheetFooter>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Apply manifest
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function ExecDialog({ pod, onClose }: { pod: Pod; onClose: () => void }) {
  const [command, setCommand] = useState("");
  const [lines, setLines] = useState<string[]>([
    `Connecting to ${pod.name}…`,
    `Connected to ${pod.namespace}/${pod.name}`,
    "Type a command and press Enter.",
  ]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = command.trim();
    if (!value) return;
    setLines((current) => [
      ...current,
      `$ ${value}`,
      value === "ls"
        ? "app  config  logs  package.json"
        : value === "whoami"
          ? "deploy"
          : value.startsWith("cat ")
            ? "manifest managed by Shachi"
            : `command not found: ${value.split(" ")[0]}`,
    ]);
    setCommand("");
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[640px]">
        <DialogHeader className="pr-10">
          <DialogTitle>Exec into {pod.name}</DialogTitle>
          <DialogDescription>
            {pod.namespace} · interactive shell preview
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 max-h-[280px] overflow-y-auto rounded-[8px] bg-code p-3 font-mono text-[16px] leading-6 text-code-text">
          {lines.map((line, index) => (
            <div key={index} className={line.startsWith("$") ? "text-terminal-accent" : ""}>
              {line}
            </div>
          ))}
        </div>
        <form noValidate onSubmit={submit} className="mt-3 flex items-center gap-2">
          <span className="font-mono text-[16px] text-terminal-success">$</span>
          <Input
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            aria-label="Exec command"
            placeholder="whoami"
            className="font-mono"
            autoFocus
          />
          <Button type="submit" variant="primary" size="sm">
            Run
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PodDetail({
  pod,
  onCollapse,
}: {
  pod: Pod;
  onCollapse: () => void;
}) {
  const [tab, setTab] = useState<DetailTab>("logs");
  const [execOpen, setExecOpen] = useState(false);

  return (
    <div
      id="pod-details"
      className="animate-pd-fade flex h-full min-h-0 flex-col bg-surface/20"
    >
      <div className="flex h-10 shrink-0 items-center gap-2 bg-surface-raised/50 px-3">
        <Boxes className="h-4 w-4 text-signal" />
        <span className="truncate font-mono text-[16px] text-text">{pod.name}</span>
        <Status tone={podTone(pod.status)} label={pod.status} />
        <span className="font-mono text-[16px] text-subtle">{pod.namespace}</span>
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setExecOpen(true)}
        >
          <ScrollText className="h-4 w-4" />
          Exec
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onCollapse}
          aria-label="Hide pod details"
          title="Hide details"
        >
          <PanelBottomClose className="h-4 w-4" />
        </Button>
      </div>
      <TabsBar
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
          <div className="animate-pd-fade px-3.5 py-2.5 font-mono text-[16px]">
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
          <div className="animate-pd-fade px-3.5 py-2.5">
            {k8sEvents.map((event) => (
              <div key={`${event.time}-${event.reason}`} className="flex items-start gap-2 border-b border-border/40 py-1.5 last:border-b-0">
                <Status
                  tone={event.type === "Warning" ? "warning" : "neutral"}
                  label={event.type}
                />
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
          <pre className="animate-pd-fade px-3.5 py-2.5 font-mono text-[16px] leading-6 text-code-text">
            {yamlSample}
          </pre>
        )}
      </div>

      {execOpen && (
        <ExecDialog pod={pod} onClose={() => setExecOpen(false)} />
      )}
    </div>
  );
}

export function KubernetesView() {
  const selectedPodName = useShellStore((state) => state.selectedPodName);
  const setSelectedPodName = useShellStore((state) => state.setSelectedPodName);
  const setSection = useShellStore((state) => state.setSection);
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const hosts = useConnectionsStore((state) => state.hosts);
  const activeHost = hosts.find((host) => host.id === activeConnectionId);
  const kubernetes = useCapabilityStore(
    (state) => state.probes[activeConnectionId]?.kubernetes,
  );
  const [tab, setTab] = useState<MainTab>("pods");
  const [applyOpen, setApplyOpen] = useState(false);
  const [applySession, setApplySession] = useState(0);
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const detailsRef = useRef<ImperativePanelHandle>(null);
  const selectedPod = pods.find((pod) => pod.name === selectedPodName) ?? pods[0];

  function toggleDetails() {
    if (!detailsRef.current) return;
    if (detailsRef.current.isCollapsed()) {
      detailsRef.current.expand();
    } else {
      detailsRef.current.collapse();
    }
  }

  if (!activeHost) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Kubernetes" description="No host selected" />
        <EmptyState
          className="flex-1"
          icon={<Boxes className="h-5 w-5" />}
          title="Select a host"
          description="Select a host to inspect its Kubernetes context."
        />
      </div>
    );
  }

  if (!kubernetes || kubernetes.status === "checking") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader
          title="Kubernetes"
          description={`${activeHost.name} · Checking…`}
        />
        <EmptyState
          className="flex-1"
          icon={<Spinner className="h-5 w-5" label="Checking Kubernetes" />}
          title="Checking Kubernetes"
          description={`Looking for a Kubernetes context on ${activeHost.name}.`}
        />
      </div>
    );
  }

  if (kubernetes.status === "error") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Kubernetes" description={activeHost.name} />
        <EmptyState
          className="flex-1"
          icon={<Boxes className="h-5 w-5" />}
          title="Kubernetes check failed"
          description={kubernetes.message}
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSection("connections")}
            >
              Back to Hosts
            </Button>
          }
        />
      </div>
    );
  }

  if (!kubernetes.capability.available) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Kubernetes" description={activeHost.name} />
        <EmptyState
          className="flex-1"
          icon={<Boxes className="h-5 w-5" />}
          title="Kubernetes is not available"
          description={`No Kubernetes context was found on ${activeHost.name}. Select another host or check the host details.`}
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSection("connections")}
            >
              Back to Hosts
            </Button>
          }
        />
      </div>
    );
  }

  const cluster = kubernetes.capability;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Kubernetes"
        description={`${cluster.context ?? "cluster"} · ${cluster.namespace ?? "default"} · ${pods.length} pods · ${pods.filter((pod) => pod.ready === "1/1").length} ready`}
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
              onClick={() => {
                setApplySession((session) => session + 1);
                setApplyOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Apply YAML
            </Button>
          </>
        }
      />

      <TabsBar
        items={[
          { id: "pods", label: "Pods", icon: <Boxes className="h-4 w-4" />, count: pods.length },
          { id: "workloads", label: "Workloads", icon: <Layers className="h-4 w-4" />, count: k8sWorkloads.length },
          { id: "services", label: "Services", icon: <Network className="h-4 w-4" />, count: k8sServices.length },
          { id: "events", label: "Events", icon: <Activity className="h-4 w-4" />, count: k8sEvents.length },
        ]}
        value={tab}
        onValueChange={(value) => setTab(value as MainTab)}
      />

      {tab === "pods" && (
        <PanelGroup direction="vertical" className="animate-pd-fade min-h-0 flex-1">
          <Panel defaultSize={54} minSize={28} className="min-h-0">
            <div className="pd-scroll h-full min-h-0">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-surface">
                  <TableRow>
                    {["Name", "Ready", "Status", "Restarts", "Age", "CPU", "Memory", "Node"].map(
                      (header) => (
                        <TableHead
                          key={header}
                          className={cn(
                            "px-3.5 py-2.5 text-[16px] font-medium text-subtle",
                            (header === "Age" || header === "Node") &&
                              "hidden xl:table-cell",
                          )}
                        >
                          {header}
                        </TableHead>
                      ),
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pods.map((pod) => (
                    <TableRow
                      key={pod.name}
                      tabIndex={0}
                      aria-label={`View details for ${pod.name}`}
                      onClick={() => setSelectedPodName(pod.name)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedPodName(pod.name);
                        }
                      }}
                      className={cn(
                        "cursor-pointer border-b border-border/50 transition-colors hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset focus-visible:outline-none",
                        pod.name === selectedPodName && "bg-accent/[0.05]",
                      )}
                    >
                      <TableCell className="px-3.5 py-2.5">
                        <span className="font-mono text-[16px] text-text">{pod.name}</span>
                      </TableCell>
                      <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.ready}</TableCell>
                      <TableCell className="px-3.5 py-2.5"><Status tone={podTone(pod.status)} label={pod.status} /></TableCell>
                      <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.restarts}</TableCell>
                      <TableCell className="hidden px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">{pod.age}</TableCell>
                      <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.cpu}</TableCell>
                      <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{pod.memory}</TableCell>
                      <TableCell className="hidden px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">{pod.node}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Panel>
          <ResizeHandle direction="vertical" />
          <Panel
            ref={detailsRef}
            defaultSize={46}
            minSize={22}
            collapsible
            collapsedSize={0}
            onCollapse={() => setDetailsCollapsed(true)}
            onExpand={() => setDetailsCollapsed(false)}
            className="min-h-0"
          >
            <PodDetail
              key={selectedPod.name}
              pod={selectedPod}
              onCollapse={toggleDetails}
            />
          </Panel>
        </PanelGroup>
      )}

      {tab === "pods" && detailsCollapsed && (
        <button
          type="button"
          onClick={toggleDetails}
          aria-controls="pod-details"
          aria-expanded={!detailsCollapsed}
          className="flex h-10 shrink-0 items-center justify-between gap-3 bg-surface px-3.5 text-left transition-colors hover:bg-surface-hover/60"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Boxes className="h-4 w-4 shrink-0 text-signal" />
            <span className="truncate font-mono text-[16px] text-text">
              {selectedPod.name}
            </span>
            <Status tone={podTone(selectedPod.status)} label={selectedPod.status} />
            <span className="hidden truncate text-[16px] text-subtle sm:inline">
              {selectedPod.ready} ready · {selectedPod.restarts} restarts
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-[16px] text-subtle">
            <PanelBottomOpen className="h-4 w-4" />
            Show details
          </span>
        </button>
      )}

      {tab === "workloads" && (
        <div className="animate-pd-fade pd-scroll min-h-0 flex-1">
          <Table>
            <TableHeader className="sticky top-0 bg-surface">
              <TableRow>
                {["Name", "Kind", "Ready", "Updated", "Available", "Age"].map((header) => (
                  <TableHead key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {k8sWorkloads.map((workload) => (
                <TableRow key={workload.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-text">{workload.name}</TableCell>
                  <TableCell className="px-3.5 py-2.5"><Badge variant="outline">{workload.kind}</Badge></TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{workload.ready}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{workload.updated}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{workload.available}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{workload.age}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "services" && (
        <div className="animate-pd-fade pd-scroll min-h-0 flex-1">
          <Table>
            <TableHeader className="sticky top-0 bg-surface">
              <TableRow>
                {["Name", "Type", "Cluster IP", "Ports", "Age"].map((header) => (
                  <TableHead key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {k8sServices.map((service) => (
                <TableRow key={service.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-text">{service.name}</TableCell>
                  <TableCell className="px-3.5 py-2.5"><Badge variant="outline">{service.type}</Badge></TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{service.clusterIP}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{service.ports}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{service.age}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "events" && (
        <div className="animate-pd-fade pd-scroll min-h-0 flex-1 p-3">
          {k8sEvents.map((event) => (
            <div key={`${event.time}-${event.reason}`} className="flex items-start gap-2 border-b border-border/50 py-2 last:border-b-0">
              <Status
                tone={event.type === "Warning" ? "warning" : "neutral"}
                label={event.type}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[16px] text-text">{event.reason}</div>
                <div className="mt-0.5 text-[16px] text-subtle">{event.message}</div>
              </div>
              <span className="font-mono text-[16px] text-subtle">{event.time}</span>
            </div>
          ))}
        </div>
      )}

      <ApplyYamlDialog
        key={applySession}
        open={applyOpen}
        namespace={cluster.namespace ?? "default"}
        onClose={() => setApplyOpen(false)}
        onApply={() => {
          setApplyOpen(false);
          setTab("workloads");
          toast({
            title: "Manifest applied",
            description: "payments · deployment updated",
            tone: "success",
          });
        }}
      />
    </div>
  );
}
