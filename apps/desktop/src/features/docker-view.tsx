"use client";

import {
  Boxes,
  Container as ContainerIcon,
  FileText,
  HardDrive,
  Network,
  Pause,
  Play,
  Plus,
  RefreshCw,
} from "lucide-react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { StatusDot } from "@/components/ui/status-dot";
import { Tabs } from "@/components/ui/tabs";
import {
  containers,
  images,
  logLines,
  networks,
  volumes,
  type Container,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

const tabItems = [
  { id: "containers", label: "Containers", icon: <ContainerIcon className="h-4 w-4" />, count: containers.length },
  { id: "images", label: "Images", icon: <Boxes className="h-4 w-4" />, count: images.length },
  { id: "volumes", label: "Volumes", icon: <HardDrive className="h-4 w-4" />, count: volumes.length },
  { id: "networks", label: "Networks", icon: <Network className="h-4 w-4" />, count: networks.length },
];

function ContainerDetail({ container }: { container: Container }) {
  return (
    <div className="flex h-full min-h-0 flex-col border-t border-border bg-sidebar/30">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-3">
        <ContainerIcon className="h-4 w-4 text-signal" />
        <span className="font-mono text-[16px] text-text">{container.name}</span>
        <Badge
          variant={
            container.status === "running"
              ? "success"
              : container.status === "restarting"
                ? "warning"
                : "outline"
          }
        >
          {container.status}
        </Badge>
        <span className="truncate font-mono text-[16px] text-subtle">
          {container.image}
        </span>
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="xs"
          onClick={() =>
            toast({
              title: "Container logs",
              description: "The live log stream is connected in the Docker phase.",
              tone: "info",
            })
          }
        >
          <FileText className="h-4 w-4" />
          Logs
        </Button>
        <Button
          variant="ghost"
          size="xs"
          onClick={() =>
            toast({
              title: container.status === "running" ? "Stop container" : "Start container",
              description: "Container actions require the Docker backend.",
              tone: "info",
            })
          }
        >
          {container.status === "running" ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {container.status === "running" ? "Stop" : "Start"}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2 border-b border-border px-3.5 py-2.5 sm:grid-cols-4">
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
        {logLines.slice(0, 5).map((line, index) => (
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
  const selectedContainerId = useShellStore((state) => state.selectedContainerId);
  const setSelectedContainerId = useShellStore((state) => state.setSelectedContainerId);
  const selected = containers.find((container) => container.id === selectedContainerId) ?? containers[0];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Docker"
        description={`prod-api-01 · Docker 27.5.1 · ${containers.filter((container) => container.status === "running").length} running · ${containers.filter((container) => container.status === "exited").length} exited`}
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
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                toast({
                  title: "Run container",
                  description: "The container wizard is part of the Docker phase.",
                  tone: "info",
                })
              }
            >
              <Plus className="h-4 w-4" />
              Run container
            </Button>
          </>
        }
      />

      <Tabs
        items={tabItems}
        value={dockerTab}
        onValueChange={(value) =>
          setDockerTab(value as "containers" | "images" | "volumes" | "networks")
        }
      />

      {dockerTab === "containers" && (
        <PanelGroup direction="vertical" className="min-h-0 flex-1">
          <Panel defaultSize={58} minSize={30} className="min-h-0">
            <div className="pd-scroll h-full min-h-0">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 z-10 bg-surface">
                  <tr className="border-b border-border">
                    {["Name", "Image", "Status", "CPU", "Memory", "Ports", "Uptime", ""].map(
                      (header) => (
                        <th
                          key={header}
                          className={cn(
                            "px-3.5 py-2.5 text-[16px] font-medium text-subtle",
                            (header === "Image" || header === "Uptime") &&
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
                  {containers.map((container) => (
                    <tr
                      key={container.id}
                      onClick={() => setSelectedContainerId(container.id)}
                      className={cn(
                        "cursor-pointer border-b border-border/50 transition-colors hover:bg-surface-hover/60",
                        container.id === selectedContainerId && "bg-accent/[0.05]",
                      )}
                    >
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <StatusDot
                            status={container.status === "running" ? "online" : "offline"}
                          />
                          <span className="font-mono text-[16px] text-text">
                            {container.name}
                          </span>
                        </div>
                      </td>
                      <td className="hidden max-w-[260px] truncate px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">
                        {container.image}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <Badge
                          variant={
                            container.status === "running"
                              ? "success"
                              : container.status === "restarting"
                                ? "warning"
                                : "outline"
                          }
                        >
                          {container.status}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">
                        {container.cpu}%
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">
                        {container.memory}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">
                        {container.ports}
                      </td>
                      <td className="hidden px-3.5 py-2.5 font-mono text-[16px] text-subtle xl:table-cell">
                        {container.uptime}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9"
                          aria-label={`Actions for ${container.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            toast({
                              title: `${container.name} actions`,
                              description: "Start, stop, logs, and exec are wired next.",
                              tone: "info",
                            });
                          }}
                        >
                          <Pause className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <PanelResizeHandle className="h-px bg-border transition-colors hover:bg-accent/50" />
          <Panel defaultSize={42} minSize={25} className="min-h-0">
            <ContainerDetail container={selected} />
          </Panel>
        </PanelGroup>
      )}

      {dockerTab === "images" && (
        <div className="pd-scroll min-h-0 flex-1">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border">
                {["Repository", "Tag", "Size", "Created", ""].map((header) => (
                  <th key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {images.map((image) => (
                <tr key={`${image.repository}:${image.tag}`} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-text">{image.repository}</td>
                  <td className="px-3.5 py-2.5"><Badge variant="outline">{image.tag}</Badge></td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{image.size}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{image.created}</td>
                  <td className="px-3.5 py-2.5"><Button variant="ghost" size="xs">Pull</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dockerTab === "volumes" && (
        <div className="pd-scroll min-h-0 flex-1">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border">
                {["Name", "Driver", "Size", "Mount point"].map((header) => (
                  <th key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {volumes.map((volume) => (
                <tr key={volume.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-text">{volume.name}</td>
                  <td className="px-3.5 py-2.5"><Badge variant="outline">{volume.driver}</Badge></td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{volume.size}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-subtle">{volume.mount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dockerTab === "networks" && (
        <div className="pd-scroll min-h-0 flex-1">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border">
                {["Name", "Driver", "Scope", "Containers"].map((header) => (
                  <th key={header} className="px-3.5 py-2.5 text-[16px] font-medium text-subtle">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {networks.map((network) => (
                <tr key={network.name} className="border-b border-border/50 hover:bg-surface-hover/60">
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-text">{network.name}</td>
                  <td className="px-3.5 py-2.5"><Badge variant="outline">{network.driver}</Badge></td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{network.scope}</td>
                  <td className="px-3.5 py-2.5 font-mono text-[16px] text-muted">{network.containers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
