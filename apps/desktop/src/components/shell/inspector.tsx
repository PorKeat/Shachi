"use client";

import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  Check,
  ChevronRight,
  Code2,
  Copy,
  HardDrive,
  LoaderCircle,
  Palette,
  PanelRightClose,
  Plus,
  Search,
  Server,
  ShieldCheck,
  SquareTerminal,
  Terminal,
  Trash2,
} from "@/components/ui/icons";
import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useAppReducedMotion } from "@/components/motion-preference";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Status, connectionTone } from "@/components/ui/status";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { copyText } from "@/lib/clipboard";
import { OsIcon } from "@/components/ui/os-icon";
import { formatLastUsed } from "@/lib/format";
import { MOTION_EASE } from "@/lib/motion";
import { containers, pods } from "@/lib/mock-data";
import { terminalThemes, type TerminalTheme } from "@/lib/terminal-themes";
import { cn } from "@/lib/utils";
import { useCapabilityStore } from "@/stores/use-capability-store";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";
import { useSnippetsStore } from "@/stores/use-snippets-store";
import { toast } from "@/lib/toast";

function Section({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-[10px] bg-surface/80 p-3.5">
      <div className="mb-3 font-mono text-[16px] font-medium tracking-[0.12em] text-subtle uppercase">
        {label}
      </div>
      {children}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-[16px]">
      <span className="shrink-0 text-subtle">{label}</span>
      <span className="min-w-0 truncate text-right font-mono text-[16px] text-muted">
        {value}
      </span>
    </div>
  );
}

function MetricBar({
  label,
  value,
  tone = "accent",
}: {
  label: string;
  value: number;
  tone?: "accent" | "warning" | "danger" | "success";
}) {
  const colors = {
    accent: "bg-accent",
    warning: "bg-warning",
    danger: "bg-danger",
    success: "bg-success",
  };
  return (
    <div className="py-1">
      <div className="mb-1 flex items-center justify-between text-[16px]">
        <span className="text-subtle">{label}</span>
        <span className="font-mono text-muted">{value}%</span>
      </div>
      <Progress
        value={value}
        aria-label={label}
        className="h-1"
        indicatorClassName={colors[tone]}
      />
    </div>
  );
}

function ConnectionInspector() {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const hosts = useConnectionsStore((state) => state.hosts);
  const connection = hosts.find((item) => item.id === activeConnectionId);
  const probe = useCapabilityStore(
    (state) => state.probes[activeConnectionId],
  );
  const detect = useCapabilityStore((state) => state.detect);

  if (!connection) {
    return (
      <Section label="Host">
        <p className="text-[16px] leading-6 text-subtle">
          Select a host to inspect its details.
        </p>
      </Section>
    );
  }

  const dockerValue = !probe
    ? "Not checked"
    : probe.docker.status === "checking"
      ? "Checking…"
      : probe.docker.status === "error"
        ? "Check failed"
        : probe.docker.capability.available
          ? (probe.docker.capability.version ?? "Available")
          : "Not available";
  const kubernetesValue = !probe
    ? "Not checked"
    : probe.kubernetes.status === "checking"
      ? "Checking…"
      : probe.kubernetes.status === "error"
        ? "Check failed"
        : probe.kubernetes.capability.available
          ? (probe.kubernetes.capability.version ?? "Available")
          : "Not available";
  const dockerTone =
    probe?.docker.status === "error"
      ? "text-warning"
      : probe?.docker.status === "ready" && probe.docker.capability.available
        ? "text-muted"
        : "text-subtle";
  const kubernetesTone =
    probe?.kubernetes.status === "error"
      ? "text-warning"
      : probe?.kubernetes.status === "ready" &&
          probe.kubernetes.capability.available
        ? "text-muted"
        : "text-subtle";

  return (
    <>
      <Section label="Host">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px] text-accent">
            <OsIcon
              distro={connection.distro}
              os={connection.os}
              className="h-4 w-4"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-[18px] font-medium text-text">
                {connection.name}
              </span>
              <Status
                tone={connectionTone(connection.status)}
                label={connection.status}
              />
            </div>
            <div className="truncate font-mono text-[16px] text-subtle">
              {connection.user}@{connection.host}:{connection.port}
            </div>
          </div>
        </div>
      </Section>

      <Section label="Connection">
        <DetailRow
          label="OS"
          value={
            connection.os ? (
              connection.os
            ) : (
              <span className="inline-flex items-center gap-1.5">
                {probe?.docker.status === "checking" ? (
                  <>
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin text-subtle" />
                    <span className="text-subtle">Detecting…</span>
                  </>
                ) : (
                  <>
                    <span className="text-subtle">Not detected</span>
                    <span className="text-subtle/60" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => detect(connection, true)}
                      title="Detect the operating system over SSH"
                      className="font-mono text-accent transition-colors hover:text-accent-hover"
                    >
                      Detect
                    </button>
                  </>
                )}
              </span>
            )
          }
        />
        {connection.identityFile && (
          <DetailRow label="SSH key" value={connection.identityFile} />
        )}
        {connection.latency > 0 && (
          <DetailRow label="Latency" value={`${connection.latency} ms`} />
        )}
        {connection.region && (
          <DetailRow label="Region" value={connection.region} />
        )}
        {connection.uptime && (
          <DetailRow label="Uptime" value={connection.uptime} />
        )}
        {connection.lastUsed !== "never" && (
          <DetailRow
            label="Last connected"
            value={formatLastUsed(connection.lastUsed)}
          />
        )}
      </Section>

      {probe && (
        <Section label="Capabilities">
          <DetailRow
            label="Docker"
            value={<span className={dockerTone}>{dockerValue}</span>}
          />
          <DetailRow
            label="Kubernetes"
            value={<span className={kubernetesTone}>{kubernetesValue}</span>}
          />
        </Section>
      )}

      {connection.fingerprint && (
        <Section label="SSH host key">
          <div className="flex items-center gap-2 rounded-[8px] bg-surface-raised px-2 py-1.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
            <span className="min-w-0 flex-1 truncate font-mono text-[16px] text-muted">
              {connection.fingerprint}
            </span>
            <button
              type="button"
              onClick={() => {
                void copyText(connection.fingerprint).then((copied) =>
                  toast({
                    title: copied ? "Fingerprint copied" : "Copy failed",
                    tone: copied ? "success" : "warning",
                  }),
                );
              }}
              className="text-subtle transition-colors hover:text-text"
              aria-label="Copy fingerprint"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        </Section>
      )}

    </>
  );
}

function ConnectionActions() {
  const openTerminal = useShellStore((state) => state.openTerminal);
  const openFiles = useShellStore((state) => state.openFiles);
  const connectTo = useShellStore((state) => state.connectTo);
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const connection = useConnectionsStore((state) =>
    state.hosts.find((host) => host.id === activeConnectionId),
  );
  const connectedHost = useConnectedHost();

  if (!connection) return null;

  if (connectedHost?.id !== connection.id) {
    return (
      <div className="flex shrink-0 gap-2 p-3 pt-0">
        <Button
          variant="primary"
          size="sm"
          className="flex-1"
          onClick={() => connectTo(connection.id)}
        >
          <Terminal className="h-4 w-4" />
          Connect
        </Button>
      </div>
    );
  }

  return (
    <div className="flex shrink-0 gap-2 p-3 pt-0">
      <Button
        variant="secondary"
        size="sm"
        className="flex-1"
        onClick={openTerminal}
      >
        <Terminal className="h-4 w-4" />
        Terminal
      </Button>
      <Button variant="secondary" size="sm" className="flex-1" onClick={openFiles}>
        <HardDrive className="h-4 w-4" />
        Files
      </Button>
    </div>
  );
}

function DockerInspector() {
  const selectedContainerId = useShellStore((state) => state.selectedContainerId);
  const activeHost = useConnectedHost();
  const connectedHostId = activeHost?.id ?? "";
  const probe = useCapabilityStore(
    (state) => state.probes[connectedHostId],
  );
  const docker =
    probe?.docker.status === "ready" ? probe.docker.capability : undefined;
  const container = containers.find((item) => item.id === selectedContainerId);
  return (
    <>
      <Section label="Docker host">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Server className="h-5 w-5 text-signal" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">
              {activeHost?.name ?? "No host"}
            </div>
            <div className="font-mono text-[16px] text-subtle">
              Docker {docker?.version ?? "unknown"}
            </div>
          </div>
          <Status
            tone={activeHost ? connectionTone(activeHost.status) : "neutral"}
            label={activeHost?.status ?? "offline"}
          />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-[8px] bg-surface-raised p-2">
            <div className="font-mono text-[16px] text-subtle">running</div>
            <div className="mt-0.5 text-[18px] font-medium text-text">
              {containers.filter((item) => item.status === "running").length}
            </div>
          </div>
          <div className="rounded-[8px] bg-surface-raised p-2">
            <div className="font-mono text-[16px] text-subtle">images</div>
            <div className="mt-0.5 text-[18px] font-medium text-text">4</div>
          </div>
        </div>
      </Section>
      <Section label="Selected container">
        <DetailRow label="Name" value={container?.name ?? "—"} />
        <DetailRow label="Image" value={container?.image ?? "—"} />
        <DetailRow label="Status" value={container?.status ?? "—"} />
        <DetailRow label="CPU" value={`${container?.cpu ?? 0}%`} />
        <DetailRow label="Memory" value={container?.memory ?? "—"} />
        <DetailRow label="Ports" value={container?.ports ?? "—"} />
      </Section>
      <Section label="Host resources">
        <MetricBar label="CPU" value={42} />
        <MetricBar label="Memory" value={68} tone="warning" />
        <MetricBar label="Disk" value={54} />
      </Section>
    </>
  );
}

function KubernetesInspector() {
  const selectedPodName = useShellStore((state) => state.selectedPodName);
  const activeHost = useConnectedHost();
  const connectedHostId = activeHost?.id ?? "";
  const probe = useCapabilityStore(
    (state) => state.probes[connectedHostId],
  );
  const kubernetes =
    probe?.kubernetes.status === "ready"
      ? probe.kubernetes.capability
      : undefined;
  const pod = pods.find((item) => item.name === selectedPodName);
  return (
    <>
      <Section label="Cluster">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Boxes className="h-5 w-5 text-signal" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">
              {kubernetes?.context ?? "No context"}
            </div>
            <div className="font-mono text-[16px] text-subtle">
              Kubernetes {kubernetes?.version ?? "unknown"} ·{" "}
              {kubernetes?.namespace ?? "default"}
            </div>
          </div>
          <Status
            tone={activeHost ? connectionTone(activeHost.status) : "neutral"}
            label={activeHost?.status ?? "offline"}
          />
        </div>
      </Section>
      <Section label="Selected pod">
        <DetailRow label="Name" value={pod?.name ?? "—"} />
        <DetailRow label="Status" value={pod?.status ?? "—"} />
        <DetailRow label="Ready" value={pod?.ready ?? "—"} />
        <DetailRow label="Restarts" value={pod?.restarts ?? 0} />
        <DetailRow label="Node" value={pod?.node ?? "—"} />
        <DetailRow label="CPU" value={pod?.cpu ?? "—"} />
        <DetailRow label="Memory" value={pod?.memory ?? "—"} />
      </Section>
      <Section label="Cluster health">
        <div className="flex items-center gap-2 rounded-[8px] bg-warning/10 p-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
          <div>
            <div className="text-[16px] font-medium text-warning">1 pod pending</div>
            <div className="mt-0.5 text-[16px] text-subtle">Insufficient CPU on node-01</div>
          </div>
        </div>
      </Section>
    </>
  );
}

function MonitoringInspector() {
  const host = useConnectedHost();

  if (!host) {
    return (
      <Section label="System">
        <p className="text-[16px] leading-6 text-subtle">
          Select a host to inspect its monitoring context.
        </p>
      </Section>
    );
  }

  return (
    <>
      <Section label="System">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Activity className="h-5 w-5 text-success" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">{host.name}</div>
            <div className="font-mono text-[16px] text-subtle">
              {host.os} · {host.uptime}
            </div>
          </div>
          <Status tone={connectionTone(host.status)} label={host.status} />
        </div>
      </Section>
      <Section label="Live metrics">
        <p className="text-[16px] leading-6 text-subtle">
          CPU, memory, disk, and process data are shown in the Monitoring view.
        </p>
      </Section>
    </>
  );
}

function PortsInspector() {
  const host = useConnectedHost();
  return (
    <>
      <Section label="Tunnels">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <ArrowLeftRight className="h-5 w-5 text-signal" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">
              Port forwarding
            </div>
            <div className="font-mono text-[16px] text-subtle">
              {host ? `${host.user}@${host.host}` : "Managed in the workspace"}
            </div>
          </div>
          {host && (
            <Status tone={connectionTone(host.status)} label={host.status} />
          )}
        </div>
      </Section>
      <Section label="Live tunnels">
        <p className="text-[16px] leading-6 text-subtle">
          Active tunnels and traffic are shown in the Port forwarding view.
        </p>
      </Section>
      <Section label="Safety">
        <div className="flex items-start gap-2 text-[16px] leading-6 text-subtle">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          Tunnels close automatically when their parent session ends.
        </div>
      </Section>
    </>
  );
}

type ToolTab = "details" | "snippets" | "themes";

function SnippetsPanel() {
  const snippets = useSnippetsStore((state) => state.snippets);
  const addSnippet = useSnippetsStore((state) => state.addSnippet);
  const removeSnippet = useSnippetsStore((state) => state.removeSnippet);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [command, setCommand] = useState("");
  const [error, setError] = useState("");

  const normalized = query.trim().toLowerCase();
  const filtered = snippets.filter(
    (snippet) =>
      !normalized ||
      `${snippet.label} ${snippet.command}`.toLowerCase().includes(normalized),
  );

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!command.trim()) {
      setError("Command is required.");
      return;
    }
    addSnippet({ label, command });
    setLabel("");
    setCommand("");
    setError("");
    setOpen(false);
    toast({ title: "Snippet saved", tone: "success" });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-3">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search snippets"
              placeholder="Search"
              className="h-10 pl-10 text-[16px]"
            />
          </div>
          <Button
            size="icon"
            variant="secondary"
            aria-label="Add snippet"
            title="Add snippet"
            onClick={() => {
              setError("");
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="pd-scroll min-h-0 flex-1 p-2">
        {filtered.map((snippet) => (
          <div
            key={snippet.id}
            className="group flex items-center gap-2 rounded-[8px] px-1.5 transition-colors hover:bg-surface-hover/70"
          >
            <button
              type="button"
              onClick={() => {
                void copyText(snippet.command).then((copied) =>
                  toast({
                    title: copied ? "Snippet copied" : "Copy failed",
                    description: snippet.command,
                    tone: copied ? "success" : "warning",
                  }),
                );
              }}
              className="flex min-w-0 flex-1 items-center gap-2 py-2.5 pl-1 text-left text-muted transition-colors hover:text-text"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-[16px]">
                  {snippet.command}
                </span>
                {snippet.label !== snippet.command && (
                  <span className="mt-0.5 block truncate text-[16px] text-subtle">
                    {snippet.label}
                  </span>
                )}
              </span>
              <Copy className="h-4 w-4 shrink-0 text-subtle transition-colors group-hover:text-text" />
            </button>
            <button
              type="button"
              onClick={() => {
                removeSnippet(snippet.id);
                toast({ title: "Snippet deleted", tone: "info" });
              }}
              aria-label={`Delete ${snippet.label}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-subtle transition-colors hover:bg-surface-hover hover:text-danger focus-visible:bg-surface-hover focus-visible:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center px-3 py-10 text-center">
            <SquareTerminal className="h-5 w-5 text-subtle" />
            <div className="mt-2 text-[16px] text-subtle">
              {snippets.length === 0 ? "No snippets yet" : "No snippets match"}
            </div>
            {snippets.length === 0 && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={() => setOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Add snippet
              </Button>
            )}
          </div>
        )}
      </div>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setError("");
        }}
      >
        <DialogContent className="max-w-[480px] p-6">
          <DialogHeader>
            <DialogTitle>New snippet</DialogTitle>
            <DialogDescription>
              Commands are stored locally and only copied when you choose.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={save} className="flex flex-col gap-3">
            <label className="block">
              <span className="text-[16px] font-medium text-text">Label</span>
              <Input
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="Disk usage"
                className="mt-1.5"
                autoFocus
              />
            </label>
            <label className="block">
              <span className="text-[16px] font-medium text-text">Command</span>
              <Input
                value={command}
                onChange={(event) => {
                  setCommand(event.target.value);
                  setError("");
                }}
                placeholder="df -h"
                className="mt-1.5 font-mono"
                spellCheck={false}
              />
            </label>
            {error && <p className="text-[16px] text-danger">{error}</p>}
            <DialogFooter className="mt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save snippet
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ThemeSwatch({ theme }: { theme: TerminalTheme }) {
  const colors = theme.colors;
  return (
    <div
      className="flex h-12 w-20 shrink-0 flex-col justify-between rounded-[8px] border p-2"
      style={{ backgroundColor: colors.bg, borderColor: colors.border }}
    >
      <div className="flex items-center gap-1">
        <span className="h-1.5 w-3 rounded-full" style={{ backgroundColor: colors.accent }} />
        <span
          className="h-1.5 w-6 rounded-full"
          style={{ backgroundColor: colors.text, opacity: 0.7 }}
        />
      </div>
      <div className="space-y-1.5">
        <span
          className="block h-1.5 w-10 rounded-full"
          style={{ backgroundColor: colors.raised }}
        />
        <span
          className="block h-1.5 w-6 rounded-full"
          style={{ backgroundColor: colors.success }}
        />
      </div>
    </div>
  );
}

function ThemesPanel() {
  const terminalTheme = useShellStore((state) => state.terminalTheme);
  const setTerminalTheme = useShellStore((state) => state.setTerminalTheme);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <button
        type="button"
        onClick={() =>
          toast({
            title: "Font settings",
            description: "Terminal font settings live in Settings → Terminal.",
            tone: "info",
          })
        }
        className="flex h-12 shrink-0 items-center justify-between px-4 text-[16px] text-muted transition-colors hover:bg-surface-hover/60 hover:text-text"
      >
        Font
        <ChevronRight className="h-4 w-4 text-subtle" />
      </button>
      <div className="px-4 pb-2 pt-3 text-[16px] font-medium text-subtle">
        Themes
      </div>
      <div className="pd-scroll min-h-0 flex-1 px-2 pb-2">
        {terminalThemes.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={terminalTheme === item.id}
            onClick={() => {
              setTerminalTheme(item.id);
              toast({
                title: `${item.name} applied`,
                description: item.description,
                tone: "success",
              });
            }}
            className={cn(
              "flex w-full items-center gap-3 rounded-[8px] p-2.5 text-left transition-colors",
              terminalTheme === item.id
                ? "bg-surface text-text"
                : "text-muted hover:bg-surface-hover/60 hover:text-text",
            )}
          >
            <ThemeSwatch theme={item} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[16px]">{item.name}</div>
              <div className="mt-0.5 text-[16px] text-subtle">{item.description}</div>
            </div>
            {terminalTheme === item.id && <Check className="h-4 w-4 text-accent" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function ToolButton({
  active,
  onClick,
  label,
  icon: Icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: typeof Code2;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-[8px] transition-colors",
        active
          ? "bg-accent/15 text-accent-strong"
          : "text-subtle hover:bg-surface-hover hover:text-text",
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

export function Inspector() {
  const section = useShellStore((state) => state.section);
  const toggleInspector = useShellStore((state) => state.toggleInspector);
  const [tab, setTab] = useState<ToolTab>(
    section === "terminal" ? "snippets" : "details",
  );
  const reduceMotion = useAppReducedMotion();

  return (
    <aside className="flex h-full min-h-0 flex-col bg-sidebar">
      <div className="flex h-14 shrink-0 items-center gap-1 px-2.5">
        <ToolButton
          active={tab === "details"}
          onClick={() => setTab("details")}
          label="Show details"
          icon={Code2}
        />
        <ToolButton
          active={tab === "snippets"}
          onClick={() => setTab("snippets")}
          label="Show snippets"
          icon={SquareTerminal}
        />
        <ToolButton
          active={tab === "themes"}
          onClick={() => setTab("themes")}
          label="Show themes"
          icon={Palette}
        />
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10"
          onClick={toggleInspector}
          aria-label="Close details panel"
        >
          <PanelRightClose className="h-5 w-5" />
        </Button>
      </div>

      <motion.div
        key={`${tab}-${section}`}
        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: 0.18, ease: MOTION_EASE }
        }
        className="flex min-h-0 flex-1 flex-col"
      >
        {tab === "details" && (
          <>
            <div className="pd-scroll min-h-0 flex-1 space-y-2 p-3">
              {(section === "connections" || section === "explorer" || section === "sftp" || section === "terminal") && (
                <ConnectionInspector />
              )}
              {section === "docker" && <DockerInspector />}
              {section === "kubernetes" && <KubernetesInspector />}
              {section === "monitoring" && <MonitoringInspector />}
              {section === "ports" && <PortsInspector />}
            </div>
            {(section === "connections" || section === "explorer" || section === "sftp" || section === "terminal") && (
              <ConnectionActions />
            )}
          </>
        )}
        {tab === "snippets" && <SnippetsPanel />}
        {tab === "themes" && <ThemesPanel />}
      </motion.div>
    </aside>
  );
}