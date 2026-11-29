"use client";

import {
  Boxes,
  Container as ContainerIcon,
  HardDrive,
  Network,
  PanelBottomClose,
  PanelBottomOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
} from "@/components/ui/icons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Panel,
  PanelGroup,
  type ImperativePanelHandle,
} from "react-resizable-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HostRequiredState, HostScope } from "@/components/host-context";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { Status, type StatusTone } from "@/components/ui/status";
import { TabsBar } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Connection } from "@/lib/connections";
import { cn } from "@/lib/utils";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { isNativeBackend } from "@/services/native-backend";
import { useCapabilityStore } from "@/stores/use-capability-store";
import { useDockerStore } from "@/stores/use-docker-store";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";
import {
  dockerContainerAction,
  dockerContainerLogs,
  dockerPullImage,
  dockerRunContainer,
  type DockerContainer,
  type DockerLogLine,
} from "@/services/docker";

function containerTone(status: string): StatusTone {
  if (status === "running") return "success";
  if (status === "restarting" || status === "paused") return "warning";
  if (status === "dead") return "danger";
  return "neutral";
}

function containerAction(container: DockerContainer) {
  if (container.status === "running") {
    return { action: "stop" as const, label: "Stop", icon: Pause };
  }
  if (container.status === "paused") {
    return { action: "unpause" as const, label: "Resume", icon: Play };
  }
  return { action: "start" as const, label: "Start", icon: Play };
}

function RunContainerForm({
  hostName,
  onClose,
  onRun,
}: {
  hostName: string;
  onClose: () => void;
  onRun: (input: { name: string; image: string; ports: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [ports, setPorts] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !image.trim()) {
      setError("Name and image are required.");
      return;
    }
    setSubmitting(true);
    try {
      await onRun({
        name: name.trim(),
        image: image.trim(),
        ports: ports.trim(),
      });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-3">
      <div>
        <h2 className="text-[18px] font-semibold text-text">Run container</h2>
        <p className="mt-1 text-[16px] leading-6 text-subtle">
          Start a container on {hostName}.
        </p>
      </div>
      <label className="block">
        <span className="text-[16px] font-medium text-text">Name</span>
        <Input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          placeholder="web-2"
          className="mt-1.5 font-mono"
          autoFocus
        />
      </label>
      <label className="block">
        <span className="text-[16px] font-medium text-text">Image</span>
        <Input
          value={image}
          onChange={(event) => {
            setImage(event.target.value);
            setError("");
          }}
          placeholder="nginx:alpine"
          className="mt-1.5 font-mono"
        />
      </label>
      <label className="block">
        <span className="text-[16px] font-medium text-text">Ports</span>
        <Input
          value={ports}
          onChange={(event) => {
            setPorts(event.target.value);
            setError("");
          }}
          placeholder="8080:80"
          className="mt-1.5 font-mono"
        />
      </label>
      {error && <p className="text-[16px] text-danger">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onClose}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={submitting}>
          {submitting ? "Starting…" : "Run container"}
        </Button>
      </div>
    </form>
  );
}

function ContainerDetail({
  host,
  container,
  pending,
  onToggleStatus,
  onCollapse,
}: {
  host: Connection;
  container: DockerContainer;
  pending: boolean;
  onToggleStatus: (container: DockerContainer) => void;
  onCollapse: () => void;
}) {
  const [logs, setLogs] = useState<DockerLogLine[]>([]);
  const [logsStatus, setLogsStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [logsError, setLogsError] = useState("");
  const [logsNonce, setLogsNonce] = useState(0);
  const action = containerAction(container);
  const ActionIcon = action.icon;

  useEffect(() => {
    let cancelled = false;
    dockerContainerLogs(
      {
        host: host.host,
        port: host.port,
        user: host.user,
        identityFile: host.identityFile,
      },
      container.id,
    )
      .then((result) => {
        if (cancelled) return;
        setLogs(result.lines);
        setLogsStatus("ready");
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setLogsError(caught instanceof Error ? caught.message : String(caught));
        setLogsStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [
    container.id,
    host.host,
    host.identityFile,
    host.port,
    host.user,
    logsNonce,
  ]);

  function refreshLogs() {
    setLogsStatus("loading");
    setLogsError("");
    setLogsNonce((value) => value + 1);
  }

  return (
    <div
      id="container-details"
      className="animate-pd-fade flex h-full min-h-0 flex-col bg-surface/20"
    >
      <div className="flex h-10 shrink-0 items-center gap-2 bg-surface-raised/50 px-3">
        <ContainerIcon className="h-4 w-4 text-signal" />
        <span className="font-mono text-[16px] text-text">{container.name}</span>
        <Status
          tone={containerTone(container.status)}
          label={container.status}
        />
        <span className="truncate font-mono text-[16px] text-subtle">
          {container.image}
        </span>
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="xs"
          onClick={refreshLogs}
          disabled={logsStatus === "loading"}
        >
          <RefreshCw
            className={cn(
              "h-4 w-4",
              logsStatus === "loading" && "animate-spin",
            )}
          />
          Refresh logs
        </Button>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => onToggleStatus(container)}
          disabled={pending}
        >
          <ActionIcon className="h-4 w-4" />
          {pending ? "Working…" : action.label}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onCollapse}
          aria-label="Hide container details"
          title="Hide details"
        >
          <PanelBottomClose className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2 px-3.5 py-2.5 sm:grid-cols-4">
        {[
          ["CPU", `${container.cpu}%`],
          ["Memory", container.memory],
          ["Ports", container.ports],
          ["Uptime", container.uptime],
        ].map(([label, value]) => (
          <div key={label}>
            <div className="font-mono text-[16px] uppercase tracking-[0.1em] text-subtle">
              {label}
            </div>
            <div className="mt-0.5 truncate font-mono text-[16px] text-muted">
              {value}
            </div>
          </div>
        ))}
      </div>
      <div className="pd-scroll min-h-0 flex-1 px-3.5 py-2.5 font-mono text-[16px]">
        {logsStatus === "loading" ? (
          <div className="flex items-center gap-2 py-4 text-subtle">
            <Spinner label="Reading container logs" />
            Reading logs…
          </div>
        ) : logsStatus === "error" ? (
          <div className="py-3">
            <p className="text-[16px] text-danger">{logsError}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-2"
              onClick={refreshLogs}
            >
              Try again
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <p className="py-4 text-subtle">No log output.</p>
        ) : (
          logs.map((line, index) => (
            <div
              key={`${line.time}-${index}`}
              className="flex gap-2 border-b border-border/40 py-1 last:border-b-0"
            >
              {line.time && (
                <span className="w-32 shrink-0 pr-2 text-subtle/70">
                  {line.time}
                </span>
              )}
              <span className="min-w-0 whitespace-pre-wrap break-words text-muted">
                {line.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function DockerView() {
  const native = isNativeBackend();
  const dockerTab = useShellStore((state) => state.dockerTab);
  const setDockerTab = useShellStore((state) => state.setDockerTab);
  const setSection = useShellStore((state) => state.setSection);
  const connectedHost = useConnectedHost();
  const connectedHostId = connectedHost?.id ?? "";
  const docker = useCapabilityStore(
    (state) => state.probes[connectedHostId]?.docker,
  );
  const selectedContainerId = useShellStore((state) => state.selectedContainerId);
  const setSelectedContainerId = useShellStore(
    (state) => state.setSelectedContainerId,
  );
  const loadDocker = useDockerStore((state) => state.load);
  const dockerState = useDockerStore((state) => state.hosts[connectedHostId]);
  const snapshot = dockerState?.snapshot;
  const containers = snapshot?.containers ?? [];
  const images = snapshot?.images ?? [];
  const volumes = snapshot?.volumes ?? [];
  const networks = snapshot?.networks ?? [];
  const dockerReady =
    docker?.status === "ready" && docker.capability.available;
  const refreshing = dockerState?.status === "loading";
  const [runOpen, setRunOpen] = useState(false);
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const [pendingAction, setPendingAction] = useState("");
  const detailsRef = useRef<ImperativePanelHandle>(null);
  const selected =
    containers.find((container) => container.id === selectedContainerId) ??
    containers[0];

  useEffect(() => {
    if (!connectedHost || !dockerReady) return;
    void loadDocker(connectedHost);
  }, [connectedHost, dockerReady, loadDocker]);

  function toggleDetails() {
    if (!detailsRef.current) return;
    if (detailsRef.current.isCollapsed()) {
      detailsRef.current.expand();
    } else {
      detailsRef.current.collapse();
    }
  }

  if (!connectedHost) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Docker" />
        <HostRequiredState
          feature="Docker"
          icon={<ContainerIcon className="h-5 w-5" />}
        />
      </div>
    );
  }

  if (!native) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Docker" context={<HostScope host={connectedHost} />} />
        <EmptyState
          className="flex-1"
          icon={<ContainerIcon className="h-5 w-5" />}
          title="Desktop Docker required"
          description="Live Docker data comes from the connected host in the Shachi desktop app."
        />
      </div>
    );
  }

  if (!docker || docker.status === "checking") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader
          title="Docker"
          context={<HostScope host={connectedHost} />}
          description="Checking…"
        />
        <EmptyState
          className="flex-1"
          icon={<Spinner className="h-5 w-5" label="Checking Docker" />}
          title="Checking Docker"
          description={`Looking for the Docker daemon on ${connectedHost.name}.`}
        />
      </div>
    );
  }

  if (docker.status === "error") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Docker" context={<HostScope host={connectedHost} />} />
        <EmptyState
          className="flex-1"
          icon={<ContainerIcon className="h-5 w-5" />}
          title="Docker check failed"
          description={docker.message}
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

  if (!docker.capability.available) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Docker" context={<HostScope host={connectedHost} />} />
        <EmptyState
          className="flex-1"
          icon={<ContainerIcon className="h-5 w-5" />}
          title="Docker is not available"
          description={`Docker was not detected on ${connectedHost.name}. Select another host or check the host details.`}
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

  if (!snapshot && (dockerState?.status === "error" || dockerState?.error)) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Docker" context={<HostScope host={connectedHost} />} />
        <EmptyState
          className="flex-1"
          icon={<ContainerIcon className="h-5 w-5" />}
          title="Could not read Docker"
          description={dockerState.error}
          actions={
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={() => void loadDocker(connectedHost, true)}
              >
                <RefreshCw className="h-4 w-4" />
                Try again
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSection("connections")}
              >
                Back to Hosts
              </Button>
            </>
          }
        />
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader
          title="Docker"
          context={<HostScope host={connectedHost} />}
          description="Reading Docker…"
        />
        <EmptyState
          className="flex-1"
          icon={<Spinner className="h-5 w-5" label="Reading Docker" />}
          title="Reading Docker"
          description={`Loading containers, images, volumes, and networks from ${connectedHost.name}.`}
        />
      </div>
    );
  }

  const tabItems = [
    {
      id: "containers",
      label: "Containers",
      icon: <ContainerIcon className="h-4 w-4" />,
      count: containers.length,
    },
    {
      id: "images",
      label: "Images",
      icon: <Boxes className="h-4 w-4" />,
      count: images.length,
    },
    {
      id: "volumes",
      label: "Volumes",
      icon: <HardDrive className="h-4 w-4" />,
      count: volumes.length,
    },
    {
      id: "networks",
      label: "Networks",
      icon: <Network className="h-4 w-4" />,
      count: networks.length,
    },
  ];

  async function toggleStatus(container: DockerContainer) {
    if (!connectedHost) return;
    const action = containerAction(container);
    setPendingAction(`container:${container.id}`);
    try {
      const result = await dockerContainerAction(
        {
          host: connectedHost.host,
          port: connectedHost.port,
          user: connectedHost.user,
          identityFile: connectedHost.identityFile,
        },
        container.id,
        action.action,
      );
      toast({
        title: `${action.label === "Stop" ? "Stopped" : action.label === "Resume" ? "Resumed" : "Started"} ${container.name}`,
        description: result.message,
        tone: "success",
      });
      await loadDocker(connectedHost, true);
    } catch (caught) {
      toast({
        title: `Could not ${action.label.toLowerCase()} ${container.name}`,
        description: caught instanceof Error ? caught.message : String(caught),
        tone: "warning",
      });
    } finally {
      setPendingAction("");
    }
  }

  async function runContainer(input: {
    name: string;
    image: string;
    ports: string;
  }) {
    if (!connectedHost) return;
    const result = await dockerRunContainer(
      {
        host: connectedHost.host,
        port: connectedHost.port,
        user: connectedHost.user,
        identityFile: connectedHost.identityFile,
      },
      input,
    );
    await loadDocker(connectedHost, true);
    if (result.containerId) setSelectedContainerId(result.containerId);
    toast({
      title: "Container running",
      description: result.message,
      tone: "success",
    });
  }

  async function pullImage(repository: string, tag: string) {
    if (!connectedHost) return;
    const image = `${repository}:${tag}`;
    setPendingAction(`pull:${image}`);
    try {
      const result = await dockerPullImage(
        {
          host: connectedHost.host,
          port: connectedHost.port,
          user: connectedHost.user,
          identityFile: connectedHost.identityFile,
        },
        image,
      );
      toast({
        title: "Image pulled",
        description: result.message,
        tone: "success",
      });
      await loadDocker(connectedHost, true);
    } catch (caught) {
      toast({
        title: "Could not pull image",
        description: caught instanceof Error ? caught.message : String(caught),
        tone: "warning",
      });
    } finally {
      setPendingAction("");
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Docker"
        context={<HostScope host={connectedHost} />}
        description={`Docker ${docker.capability.version ?? "unknown"} · ${containers.filter((container) => container.status === "running").length} running · ${containers.length} total`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void loadDocker(connectedHost, true)}
              disabled={refreshing}
            >
              <RefreshCw
                className={cn("h-4 w-4", refreshing && "animate-spin")}
              />
              Refresh
            </Button>
            <Popover open={runOpen} onOpenChange={setRunOpen}>
              <PopoverTrigger asChild>
                <Button variant="primary" size="sm">
                  <Plus className="h-4 w-4" />
                  Run container
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} className="w-[360px] p-4">
                <RunContainerForm
                  hostName={connectedHost.name}
                  onClose={() => setRunOpen(false)}
                  onRun={runContainer}
                />
              </PopoverContent>
            </Popover>
          </>
        }
      />

      {dockerState?.status === "error" && dockerState.error && (
        <div className="mx-5 mb-2 rounded-[8px] border border-warning/20 bg-warning/10 px-3 py-2 text-[16px] text-warning">
          Refresh failed: {dockerState.error}
        </div>
      )}

      <TabsBar
        items={tabItems}
        value={dockerTab}
        onValueChange={(value) =>
          setDockerTab(value as "containers" | "images" | "volumes" | "networks")
        }
      />

      {dockerTab === "containers" && containers.length === 0 && (
        <EmptyState
          className="flex-1"
          icon={<ContainerIcon className="h-5 w-5" />}
          title="No containers"
          description="Run a container to see it here."
          actions={
            <Button variant="primary" size="sm" onClick={() => setRunOpen(true)}>
              <Plus className="h-4 w-4" />
              Run container
            </Button>
          }
        />
      )}

      {dockerTab === "containers" && containers.length > 0 && selected && (
        <PanelGroup direction="vertical" className="animate-pd-fade min-h-0 flex-1">
          <Panel defaultSize={58} minSize={30} className="min-h-0">
            <div className="pd-scroll h-full min-h-0">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-surface">
                  <TableRow>
                    {["Name", "Image", "Status", "CPU", "Memory", "Ports", "Uptime", ""].map(
                      (header) => (
                        <TableHead
                          key={header}
                          className={cn(
                            "px-3.5 py-2.5 text-[16px] font-medium text-subtle",
                            (header === "Image" || header === "Uptime") &&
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
                  {containers.map((container) => {
                    const action = containerAction(container);
                    const ActionIcon = action.icon;
                    return (
                      <TableRow
                        key={container.id}
                        tabIndex={0}
                        aria-label={`View details for ${container.name}`}
                        onClick={() => setSelectedContainerId(container.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedContainerId(container.id);
                          }
                        }}
                        className={cn(
                          "cursor-pointer border-b border-border/50 transition-colors hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset focus-visible:outline-none",
                          container.id === selected.id && "bg-accent/[0.05]",
                        )}
                      >
                        <TableCell className="px-3.5 py-2.5">
                          <span className="font-mono text-[16px] text-text">
                            {container.name}
                          </span>
                        </TableCell>
                        <TableCell className="hidden max-w-[260px] truncate px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">
                          {container.image}
                        </TableCell>
                        <TableCell className="px-3.5 py-2.5">
                          <Status
                            tone={containerTone(container.status)}
                            label={container.status}
                          />
                        </TableCell>
                        <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">
                          {container.cpu}%
                        </TableCell>
                        <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">
                          {container.memory}
                        </TableCell>
                        <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">
                          {container.ports}
                        </TableCell>
                        <TableCell className="hidden px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">
                          {container.uptime}
                        </TableCell>
                        <TableCell className="px-3.5 py-2.5 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            aria-label={`${action.label} ${container.name}`}
                            title={`${action.label} ${container.name}`}
                            disabled={pendingAction === `container:${container.id}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              void toggleStatus(container);
                            }}
                          >
                            <ActionIcon className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Panel>
          <ResizeHandle direction="vertical" />
          <Panel
            ref={detailsRef}
            defaultSize={42}
            minSize={22}
            collapsible
            collapsedSize={0}
            onCollapse={() => setDetailsCollapsed(true)}
            onExpand={() => setDetailsCollapsed(false)}
            className="min-h-0"
          >
            <ContainerDetail
              key={selected.id}
              host={connectedHost}
              container={selected}
              pending={pendingAction === `container:${selected.id}`}
              onToggleStatus={(container) => void toggleStatus(container)}
              onCollapse={toggleDetails}
            />
          </Panel>
        </PanelGroup>
      )}

      {dockerTab === "containers" && detailsCollapsed && selected && (
        <button
          type="button"
          onClick={toggleDetails}
          aria-controls="container-details"
          aria-expanded={!detailsCollapsed}
          className="flex h-10 shrink-0 items-center justify-between gap-3 bg-surface px-3.5 text-left transition-colors hover:bg-surface-hover/60"
        >
          <span className="flex min-w-0 items-center gap-2">
            <ContainerIcon className="h-4 w-4 shrink-0 text-signal" />
            <span className="truncate font-mono text-[16px] text-text">
              {selected.name}
            </span>
            <Status
              tone={containerTone(selected.status)}
              label={selected.status}
            />
            <span className="hidden truncate text-[16px] text-subtle sm:inline">
              {selected.cpu}% CPU · {selected.memory}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-[16px] text-subtle">
            <PanelBottomOpen className="h-4 w-4" />
            Show details
          </span>
        </button>
      )}

      {dockerTab === "images" && images.length === 0 && (
        <EmptyState
          className="flex-1"
          icon={<Boxes className="h-5 w-5" />}
          title="No images"
          description="Images available to this Docker daemon will appear here."
        />
      )}

      {dockerTab === "images" && images.length > 0 && (
        <div className="animate-pd-fade pd-scroll min-h-0 flex-1">
          <Table>
            <TableHeader className="sticky top-0 bg-surface">
              <TableRow>
                {["Repository", "Tag", "Size", "Created", ""].map((header) => (
                  <TableHead key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {images.map((image) => {
                const pullable = image.tag !== "<none>";
                return (
                <TableRow key={`${image.repository}:${image.tag}`} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-text">{image.repository}</TableCell>
                  <TableCell className="px-3.5 py-2.5"><Badge variant="outline">{image.tag}</Badge></TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{image.size}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{image.created}</TableCell>
                  <TableCell className="px-3.5 py-2.5">
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={
                        !pullable ||
                        pendingAction === `pull:${image.repository}:${image.tag}`
                      }
                      title={!pullable ? "Dangling image has no tag" : undefined}
                      onClick={() => void pullImage(image.repository, image.tag)}
                    >
                      Pull
                    </Button>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {dockerTab === "volumes" && volumes.length === 0 && (
        <EmptyState
          className="flex-1"
          icon={<HardDrive className="h-5 w-5" />}
          title="No volumes"
          description="Docker volumes on this host will appear here."
        />
      )}

      {dockerTab === "volumes" && volumes.length > 0 && (
        <div className="animate-pd-fade pd-scroll min-h-0 flex-1">
          <Table>
            <TableHeader className="sticky top-0 bg-surface">
              <TableRow>
                {["Name", "Driver", "Size", "Mount point"].map((header) => (
                  <TableHead key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {volumes.map((volume) => (
                <TableRow key={volume.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-text">{volume.name}</TableCell>
                  <TableCell className="px-3.5 py-2.5"><Badge variant="outline">{volume.driver}</Badge></TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{volume.size}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{volume.mount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {dockerTab === "networks" && networks.length === 0 && (
        <EmptyState
          className="flex-1"
          icon={<Network className="h-5 w-5" />}
          title="No networks"
          description="Docker networks on this host will appear here."
        />
      )}

      {dockerTab === "networks" && networks.length > 0 && (
        <div className="animate-pd-fade pd-scroll min-h-0 flex-1">
          <Table>
            <TableHeader className="sticky top-0 bg-surface">
              <TableRow>
                {["Name", "Driver", "Scope", "Containers"].map((header) => (
                  <TableHead key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {networks.map((network) => (
                <TableRow key={network.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-text">{network.name}</TableCell>
                  <TableCell className="px-3.5 py-2.5"><Badge variant="outline">{network.driver}</Badge></TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{network.scope}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{network.containers}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
