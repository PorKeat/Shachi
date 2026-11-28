"use client";

import {
  Boxes,
  Container as ContainerIcon,
  FileText,
  HardDrive,
  Network,
  PanelBottomClose,
  PanelBottomOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
} from "@/components/ui/icons";
import { useRef, useState, type FormEvent } from "react";
import {
  Panel,
  PanelGroup,
  type ImperativePanelHandle,
} from "react-resizable-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  containers,
  images,
  logLines,
  networks,
  volumes,
  type Container,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useCapabilityStore } from "@/stores/use-capability-store";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";

function containerTone(status: Container["status"]): StatusTone {
  return status === "running"
    ? "success"
    : status === "restarting"
      ? "warning"
      : "neutral";
}

function RunContainerForm({
  hostName,
  onClose,
  onRun,
}: {
  hostName: string;
  onClose: () => void;
  onRun: (input: { name: string; image: string; ports: string }) => void;
}) {
  const [name, setName] = useState("");
  const [image, setImage] = useState("nginx:1.27-alpine");
  const [ports, setPorts] = useState("8080→80");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !image.trim()) {
      setError("Name and image are required.");
      return;
    }
    onRun({
      name: name.trim(),
      image: image.trim(),
      ports: ports.trim() || "—",
    });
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
          placeholder="nginx:1.27-alpine"
          className="mt-1.5 font-mono"
        />
      </label>
      <label className="block">
        <span className="text-[16px] font-medium text-text">Ports</span>
        <Input
          value={ports}
          onChange={(event) => setPorts(event.target.value)}
          placeholder="8080→80"
          className="mt-1.5 font-mono"
        />
      </label>
      {error && <p className="text-[16px] text-danger">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="sm">
          Run container
        </Button>
      </div>
    </form>
  );
}

function ContainerDetail({
  container,
  onToggleStatus,
  onCollapse,
}: {
  container: Container;
  onToggleStatus: (id: string) => void;
  onCollapse: () => void;
}) {
  const [showAllLogs, setShowAllLogs] = useState(false);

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
          onClick={() => setShowAllLogs((value) => !value)}
        >
          <FileText className="h-4 w-4" />
          {showAllLogs ? "Recent logs" : "All logs"}
        </Button>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => onToggleStatus(container.id)}
        >
          {container.status === "running" ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {container.status === "running" ? "Stop" : "Start"}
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
            <div className="mt-0.5 truncate font-mono text-[16px] text-muted">{value}</div>
          </div>
        ))}
      </div>
      <div className="pd-scroll min-h-0 flex-1 px-3.5 py-2.5 font-mono text-[16px]">
        {(showAllLogs ? logLines : logLines.slice(0, 5)).map((line, index) => (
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
    </div>
  );
}

export function DockerView() {
  const dockerTab = useShellStore((state) => state.dockerTab);
  const setDockerTab = useShellStore((state) => state.setDockerTab);
  const setSection = useShellStore((state) => state.setSection);
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const hosts = useConnectionsStore((state) => state.hosts);
  const activeHost = hosts.find((host) => host.id === activeConnectionId);
  const docker = useCapabilityStore(
    (state) => state.probes[activeConnectionId]?.docker,
  );
  const selectedContainerId = useShellStore((state) => state.selectedContainerId);
  const setSelectedContainerId = useShellStore((state) => state.setSelectedContainerId);
  const [items, setItems] = useState<Container[]>(() => [...containers]);
  const [runOpen, setRunOpen] = useState(false);
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const detailsRef = useRef<ImperativePanelHandle>(null);
  const selected =
    items.find((container) => container.id === selectedContainerId) ?? items[0];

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
        <PageHeader title="Docker" description="No host selected" />
        <EmptyState
          className="flex-1"
          icon={<ContainerIcon className="h-5 w-5" />}
          title="Select a host"
          description="Select a host to inspect its Docker environment."
        />
      </div>
    );
  }

  if (!docker || docker.status === "checking") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader
          title="Docker"
          description={`${activeHost.name} · Checking…`}
        />
        <EmptyState
          className="flex-1"
          icon={<Spinner className="h-5 w-5" label="Checking Docker" />}
          title="Checking Docker"
          description={`Looking for the Docker daemon on ${activeHost.name}.`}
        />
      </div>
    );
  }

  if (docker.status === "error") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Docker" description={activeHost.name} />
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
        <PageHeader title="Docker" description={activeHost.name} />
        <EmptyState
          className="flex-1"
          icon={<ContainerIcon className="h-5 w-5" />}
          title="Docker is not available"
          description={`Docker was not detected on ${activeHost.name}. Select another host or check the host details.`}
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

  const tabItems = [
    {
      id: "containers",
      label: "Containers",
      icon: <ContainerIcon className="h-4 w-4" />,
      count: items.length,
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

  function toggleStatus(id: string) {
    setItems((current) =>
      current.map((container) => {
        if (container.id !== id) return container;
        const nextStatus =
          container.status === "running" ? "exited" : "running";
        toast({
          title:
            nextStatus === "running" ? "Container started" : "Container stopped",
          description: container.name,
          tone: nextStatus === "running" ? "success" : "info",
        });
        return {
          ...container,
          status: nextStatus,
          cpu: nextStatus === "running" ? container.cpu : 0,
          uptime: nextStatus === "running" ? "just now" : "—",
        };
      }),
    );
  }

  function runContainer(input: { name: string; image: string; ports: string }) {
    const next: Container = {
      id: `c-${Date.now().toString(36)}`,
      name: input.name,
      image: input.image,
      status: "running",
      cpu: 0,
      memory: "0 B",
      ports: input.ports,
      uptime: "now",
    };
    setItems((current) => [next, ...current]);
    setSelectedContainerId(next.id);
    setRunOpen(false);
    toast({
      title: "Container running",
      description: `${next.name} from ${next.image}`,
      tone: "success",
    });
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Docker"
        description={`${activeHost.name} · Docker ${docker.capability.version ?? "unknown"} · ${items.filter((container) => container.status === "running").length} running · ${items.filter((container) => container.status === "exited").length} exited`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => toast({ title: "Docker state refreshed", tone: "success" })}
            >
              <RefreshCw className="h-4 w-4" />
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
                  hostName={activeHost.name}
                  onClose={() => setRunOpen(false)}
                  onRun={runContainer}
                />
              </PopoverContent>
            </Popover>
          </>
        }
      />

      <TabsBar
        items={tabItems}
        value={dockerTab}
        onValueChange={(value) =>
          setDockerTab(value as "containers" | "images" | "volumes" | "networks")
        }
      />

      {dockerTab === "containers" && (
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
                  {items.map((container) => (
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
                        container.id === selectedContainerId && "bg-accent/[0.05]",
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
                          aria-label={
                            container.status === "running"
                              ? `Stop ${container.name}`
                              : `Start ${container.name}`
                          }
                          title={
                            container.status === "running"
                              ? `Stop ${container.name}`
                              : `Start ${container.name}`
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleStatus(container.id);
                          }}
                        >
                          {container.status === "running" ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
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
              container={selected}
              onToggleStatus={toggleStatus}
              onCollapse={toggleDetails}
            />
          </Panel>
        </PanelGroup>
      )}

      {dockerTab === "containers" && detailsCollapsed && (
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

      {dockerTab === "images" && (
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
              {images.map((image) => (
                <TableRow key={`${image.repository}:${image.tag}`} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-text">{image.repository}</TableCell>
                  <TableCell className="px-3.5 py-2.5"><Badge variant="outline">{image.tag}</Badge></TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{image.size}</TableCell>
                  <TableCell className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{image.created}</TableCell>
                  <TableCell className="px-3.5 py-2.5">
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        toast({
                          title: "Image pulled",
                          description: `${image.repository}:${image.tag}`,
                          tone: "success",
                        })
                      }
                    >
                      Pull
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {dockerTab === "volumes" && (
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

      {dockerTab === "networks" && (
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
