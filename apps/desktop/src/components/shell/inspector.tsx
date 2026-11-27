"use client";

import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  Bug,
  Check,
  ChevronRight,
  Code2,
  Copy,
  Database,
  GitBranch,
  HardDrive,
  Lock,
  Palette,
  PanelRightClose,
  Pin,
  PinOff,
  Search,
  Server,
  ShieldCheck,
  SquareTerminal,
  Terminal,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusDot } from "@/components/ui/status-dot";
import { getDatabaseAccount } from "@/lib/database-accounts";
import { connections, containers, pods, tunnels } from "@/lib/mock-data";
import { terminalThemes, type TerminalTheme } from "@/lib/terminal-themes";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

function Section({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="border-b border-border px-4 py-3.5 last:border-b-0">
      <div className="mb-2 text-[16px] font-medium text-subtle">{label}</div>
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
      <div className="h-1 overflow-hidden rounded-full bg-surface-hover">
        <div
          className={cn("h-full rounded-full", colors[tone])}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function ConnectionInspector() {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const openTerminal = useShellStore((state) => state.openTerminal);
  const openFiles = useShellStore((state) => state.openFiles);
  const connection = connections.find((item) => item.id === activeConnectionId);

  if (!connection) return null;

  return (
    <>
      <Section label="Host">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Server className="h-4 w-4 text-accent" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[18px] font-medium text-text">
                {connection.name}
              </span>
              <StatusDot status={connection.status} pulse={connection.status === "online"} />
            </div>
            <div className="truncate font-mono text-[16px] text-subtle">
              {connection.user}@{connection.host}:{connection.port}
            </div>
          </div>
        </div>
        <div className="mt-2 flex gap-1.5">
          {connection.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      </Section>

      <Section label="Connection">
        <DetailRow label="Auth" value={connection.auth} />
        <DetailRow label="Latency" value={`${connection.latency} ms`} />
        <DetailRow label="OS" value={connection.os} />
        <DetailRow label="Region" value={connection.region} />
        <DetailRow label="Uptime" value={connection.uptime} />
        <DetailRow label="Last used" value={connection.lastUsed} />
      </Section>

      <Section label="Resources">
        <MetricBar
          label="CPU"
          value={connection.cpu}
          tone={connection.cpu > 70 ? "warning" : "accent"}
        />
        <MetricBar
          label="Memory"
          value={connection.memory}
          tone={connection.memory > 70 ? "warning" : "accent"}
        />
        <MetricBar
          label="Disk"
          value={connection.disk}
          tone={connection.disk > 70 ? "warning" : "accent"}
        />
      </Section>

      <Section label="SSH fingerprint">
        <div className="flex items-center gap-2 rounded-[8px] bg-surface-raised px-2 py-1.5">
          <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
          <span className="min-w-0 flex-1 truncate font-mono text-[16px] text-muted">
            {connection.fingerprint}
          </span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(connection.fingerprint);
              toast({ title: "Fingerprint copied", tone: "success" });
            }}
            className="text-subtle transition-colors hover:text-text"
            aria-label="Copy fingerprint"
          >
            <Copy className="h-4 w-4" />
          </button>
        </div>
      </Section>

      <div className="flex gap-2 px-3 py-3">
        <Button variant="secondary" size="sm" className="flex-1" onClick={openTerminal}>
          <Terminal className="h-4 w-4" />
          Terminal
        </Button>
        <Button variant="secondary" size="sm" className="flex-1" onClick={openFiles}>
          <HardDrive className="h-4 w-4" />
          Files
        </Button>
      </div>
    </>
  );
}

function DatabaseInspector() {
  const activeDatabaseId = useShellStore((state) => state.activeDatabaseId);
  const databaseTable = useShellStore((state) => state.databaseTable);
  const account = getDatabaseAccount(activeDatabaseId);
  const table = account.tables.find((item) => item.name === databaseTable) ?? account.tables[0];
  return (
    <>
      <Section label="Connection">
        <div className="flex items-center gap-3">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Database className="h-5 w-5 text-signal" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">
              {account.name}
            </div>
            <div className="truncate font-mono text-[16px] text-subtle">
              {account.engine} {account.version} · {account.host}
            </div>
          </div>
          <StatusDot status={account.status === "online" ? "online" : "offline"} />
        </div>
      </Section>
      <Section label="Selected table">
        <DetailRow label="Table" value={table?.name ?? "—"} />
        <DetailRow label="Database" value={account.database} />
        <DetailRow label="Schema" value={account.schema} />
        <DetailRow label="Rows" value={table?.rows ?? "—"} />
        <DetailRow label="Size" value={table?.size ?? "—"} />
        <DetailRow label="Mode" value="read-only" />
      </Section>
      <Section label="Session">
        <DetailRow label="User" value={account.user} />
        <DetailRow label="Host" value={account.host} />
        <DetailRow
          label="Status"
          value={account.status === "online" ? "connected" : "offline"}
        />
        <DetailRow
          label="Latency"
          value={account.latency ? `${account.latency} ms` : "—"}
        />
      </Section>
      <Section label="Safety">
        <div className="flex items-start gap-3 rounded-[8px] bg-surface-raised p-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <div>
            <div className="text-[16px] font-medium text-text">Read-only connection</div>
            <div className="mt-1 text-[16px] leading-6 text-subtle">
              Destructive statements require an explicit write session.
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}

function DockerInspector() {
  const selectedContainerId = useShellStore((state) => state.selectedContainerId);
  const container = containers.find((item) => item.id === selectedContainerId);
  return (
    <>
      <Section label="Docker host">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Server className="h-5 w-5 text-signal" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">prod-api-01</div>
            <div className="font-mono text-[16px] text-subtle">Docker 27.5.1</div>
          </div>
          <StatusDot status="online" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-[8px] bg-surface-raised p-2">
            <div className="font-mono text-[16px] text-subtle">running</div>
            <div className="mt-0.5 text-[18px] font-medium text-text">4</div>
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
              prod-ap-southeast-1
            </div>
            <div className="font-mono text-[16px] text-subtle">k8s v1.31.2 · payments</div>
          </div>
          <StatusDot status="online" />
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
  return (
    <>
      <Section label="System">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Activity className="h-5 w-5 text-success" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">prod-api-01</div>
            <div className="font-mono text-[16px] text-subtle">healthy · 42d uptime</div>
          </div>
          <StatusDot status="online" pulse />
        </div>
      </Section>
      <Section label="Load average">
        <DetailRow label="1 min" value="0.82" />
        <DetailRow label="5 min" value="0.74" />
        <DetailRow label="15 min" value="0.61" />
      </Section>
      <Section label="Alerts">
        <div className="flex items-center gap-2 rounded-[8px] bg-warning/10 p-2">
          <AlertTriangle className="h-4 w-4 text-warning" />
          <div className="text-[16px] text-warning">edge-cache-01 CPU above 70%</div>
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-[8px] bg-surface-raised p-2">
          <Check className="h-4 w-4 text-success" />
          <div className="text-[16px] text-muted">All other checks passing</div>
        </div>
      </Section>
    </>
  );
}

function GitInspector() {
  return (
    <>
      <Section label="Repository">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <GitBranch className="h-5 w-5 text-signal" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">pengudeck</div>
            <div className="font-mono text-[16px] text-subtle">feat/remote-workspace</div>
          </div>
          <Badge variant="success">clean</Badge>
        </div>
      </Section>
      <Section label="Branch">
        <DetailRow label="Ahead" value="2 commits" />
        <DetailRow label="Behind" value="0 commits" />
        <DetailRow label="Last commit" value="12m ago" />
        <DetailRow label="Author" value="Seng Porkeat" />
      </Section>
      <Section label="Latest commit">
        <div className="rounded-[8px] bg-surface-raised p-2">
          <div className="font-mono text-[16px] text-accent">8f2a91c</div>
          <div className="mt-1 text-[16px] leading-6 text-muted">
            feat(ui): add command palette and app shell
          </div>
        </div>
      </Section>
    </>
  );
}

function PortsInspector() {
  return (
    <>
      <Section label="Tunnels">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <ArrowLeftRight className="h-5 w-5 text-signal" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">3 active</div>
            <div className="font-mono text-[16px] text-subtle">1 stopped · 0 conflicts</div>
          </div>
          <StatusDot status="online" pulse />
        </div>
      </Section>
      <Section label="Active">
        {tunnels
          .filter((tunnel) => tunnel.status === "active")
          .map((tunnel) => (
            <div key={tunnel.id} className="border-b border-border py-1.5 last:border-b-0">
              <div className="font-mono text-[16px] text-muted">{tunnel.local}</div>
              <div className="mt-0.5 truncate font-mono text-[16px] text-subtle">
                → {tunnel.remote}
              </div>
            </div>
          ))}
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

function DebugInspector() {
  return (
    <>
      <Section label="Debugger">
        <div className="flex items-center gap-2">
          <div className="pd-icon-tile flex h-10 w-10 items-center justify-center rounded-[12px]">
            <Bug className="h-5 w-5 text-subtle" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">No session</div>
            <div className="font-mono text-[16px] text-subtle">DAP · listening</div>
          </div>
        </div>
      </Section>
      <Section label="Next">
        <p className="text-[16px] leading-6 text-subtle">
          Remote debugging is planned for Phase 5. The UI shell is ready for attach,
          breakpoints, call stack, variables, and console panels.
        </p>
      </Section>
    </>
  );
}

type ToolTab = "details" | "snippets" | "themes";

const snippets = [
  "ssh production-mail-backup",
  "cd ssh-project",
  "docker compose ps",
  "kubectl get pods -n payments",
  "tail -f /var/log/deploy.log",
  "git status",
  "systemctl status api",
  "cd ~/KubeView_Project",
  "exit",
];

function SnippetsPanel() {
  const [query, setQuery] = useState("");
  const filtered = snippets.filter(
    (snippet) => !query || snippet.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="h-10 pl-10 text-[16px]"
          />
        </div>
      </div>
      <div className="pd-scroll min-h-0 flex-1 p-2">
        {filtered.map((snippet) => (
          <button
            key={snippet}
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(snippet);
              toast({ title: "Snippet copied", description: snippet, tone: "success" });
            }}
            className="group flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2.5 text-left font-mono text-[16px] text-muted transition-colors hover:bg-surface-hover/70 hover:text-text"
          >
            <span className="min-w-0 flex-1 truncate">{snippet}</span>
            <Copy className="h-4 w-4 shrink-0 text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="px-2 py-6 text-center text-[16px] text-subtle">
            No snippets found
          </div>
        )}
      </div>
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
        className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4 text-[16px] text-muted transition-colors hover:bg-surface-hover/60 hover:text-text"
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
          ? "bg-accent/15 text-accent"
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
  const [pinned, setPinned] = useState(true);

  return (
    <aside className="animate-pd-panel flex h-full min-h-0 flex-col border-l border-border bg-sidebar">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-border px-2.5">
        <ToolButton
          active={pinned}
          onClick={() => setPinned((value) => !value)}
          label={pinned ? "Unpin panel" : "Pin panel"}
          icon={pinned ? Pin : PinOff}
        />
        <div className="mx-1 h-6 w-px bg-border" />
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

      {tab === "details" && (
        <div className="pd-scroll min-h-0 flex-1">
          {(section === "connections" || section === "explorer" || section === "sftp" || section === "terminal") && (
            <ConnectionInspector />
          )}
          {section === "databases" && <DatabaseInspector />}
          {section === "docker" && <DockerInspector />}
          {section === "kubernetes" && <KubernetesInspector />}
          {section === "monitoring" && <MonitoringInspector />}
          {section === "git" && <GitInspector />}
          {section === "ports" && <PortsInspector />}
          {section === "debug" && <DebugInspector />}
        </div>
      )}
      {tab === "snippets" && <SnippetsPanel />}
      {tab === "themes" && <ThemesPanel />}
    </aside>
  );
}