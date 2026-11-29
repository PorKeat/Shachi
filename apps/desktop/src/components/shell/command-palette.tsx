"use client";

import {
  Activity,
  ArrowLeftRight,
  Boxes,
  Command as CommandIcon,
  Container,
  Database,
  FolderOpen,
  Fingerprint,
  FolderSync,
  Moon,
  PanelRight,
  Plus,
  ScrollText,
  Server,
  Settings,
  SquareTerminal,
} from "@/components/ui/icons";
import { useMemo, useState, type ComponentType } from "react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { usePlatformShortcuts } from "@/hooks/use-platform-shortcuts";
import { isNativeBackend } from "@/services/native-backend";

import { useCapabilityStore } from "@/stores/use-capability-store";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore, type Section } from "@/stores/use-shell-store";

interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  hint?: string;
  keywords?: string;
  icon: ComponentType<{ className?: string }>;
  run: () => void;
}

const hostScopedNav = new Set<Section>([
  "explorer",
  "sftp",
  "terminal",
  "docker",
  "kubernetes",
  "monitoring",
  "ports",
]);

function CommandPalettePanel({ onClose }: { onClose: () => void }) {
  const { shortcut } = usePlatformShortcuts();
  const native = isNativeBackend();
  const [query, setQuery] = useState("");
  const setSection = useShellStore((state) => state.setSection);
  const openNewHost = useShellStore((state) => state.openNewHost);
  const connectTo = useShellStore((state) => state.connectTo);
  const openTerminal = useShellStore((state) => state.openTerminal);
  const openFiles = useShellStore((state) => state.openFiles);
  const openSftp = useShellStore((state) => state.openSftp);
  const toggleTheme = useShellStore((state) => state.toggleTheme);
  const toggleInspector = useShellStore((state) => state.toggleInspector);
  const connectedHost = useConnectedHost();
  const connectedHostId = connectedHost?.id ?? "";
  const hosts = useConnectionsStore((state) => state.hosts);
  const connectedProbe = useCapabilityStore(
    (state) => state.probes[connectedHostId],
  );

  const commands = useMemo<PaletteCommand[]>(() => {
    const nav: Array<{
      id: Section;
      label: string;
      icon: PaletteCommand["icon"];
    }> = [
      { id: "connections", label: "Hosts", icon: Server },
      { id: "explorer", label: "Project", icon: FolderOpen },
      { id: "sftp", label: "SFTP", icon: FolderSync },
      { id: "terminal", label: "Terminal", icon: SquareTerminal },
      { id: "databases", label: "Databases", icon: Database },
      { id: "docker", label: "Docker", icon: Container },
      { id: "kubernetes", label: "Kubernetes", icon: Boxes },
      { id: "monitoring", label: "Monitoring", icon: Activity },
      { id: "ports", label: "Port forwarding", icon: ArrowLeftRight },
      { id: "known-hosts", label: "Known hosts", icon: Fingerprint },
      { id: "logs", label: "Logs", icon: ScrollText },
      { id: "settings", label: "Settings", icon: Settings },
    ];

    const visibleNav = nav.filter((item) => {
      if (item.id === "known-hosts" && !native) return false;
      if (hostScopedNav.has(item.id) && !connectedHost) return false;
      if (item.id === "docker") {
        return (
          connectedProbe?.docker.status === "ready" &&
          connectedProbe.docker.capability.available
        );
      }
      if (item.id === "kubernetes") {
        return (
          connectedProbe?.kubernetes.status === "ready" &&
          connectedProbe.kubernetes.capability.available
        );
      }
      return true;
    });

    const workspaceActions: PaletteCommand[] = connectedHost
      ? [
          {
            id: "action-terminal",
            label: "Open terminal",
            group: "This host",
            hint: shortcut("T"),
            icon: SquareTerminal,
            run: () => openTerminal(),
          },
          {
            id: "action-project",
            label: "Open project workspace",
            group: "This host",
            icon: FolderOpen,
            run: () => openFiles(),
          },
          {
            id: "action-sftp",
            label: "Open SFTP",
            group: "This host",
            icon: FolderSync,
            run: () => openSftp(),
          },
        ]
      : [];

    return [
      ...visibleNav.map((item) => ({
        id: `nav-${item.id}`,
        label: `Go to ${item.label}`,
        group: hostScopedNav.has(item.id) ? "This host" : "Navigation",
        icon: item.icon,
        keywords: item.id,
        run: () => setSection(item.id),
      })),
      ...workspaceActions,
      ...hosts.map((connection) => ({
        id: `connect-${connection.id}`,
        label: `Connect to ${connection.name}`,
        group: "Connections",
        hint:
          connection.id === connectedHostId
            ? "Connected"
            : `${connection.user}@${connection.host}`,
        keywords: `${connection.host} ${connection.tags.join(" ")}`,
        icon: Server,
        run: () => connectTo(connection.id),
      })),
      {
        id: "action-new-connection",
        label: "New connection",
        group: "Actions",
        icon: Plus,
        run: () => {
          setSection("connections");
          openNewHost();
        },
      },
      {
        id: "action-theme",
        label: "Toggle theme",
        group: "Actions",
        icon: Moon,
        run: () => toggleTheme(),
      },
      {
        id: "action-inspector",
        label: "Toggle inspector",
        group: "Actions",
        icon: PanelRight,
        run: () => toggleInspector(),
      },
    ];
  }, [
    connectedHost,
    connectedHostId,
    connectedProbe,
    connectTo,
    hosts,
    native,
    openFiles,
    openNewHost,
    openSftp,
    openTerminal,
    setSection,
    shortcut,
    toggleInspector,
    toggleTheme,
  ]);

  const groups = useMemo(() => {
    const order = ["This host", "Navigation", "Connections", "Actions"];
    const present = new Set(commands.map((command) => command.group));
    return order.filter((group) => present.has(group));
  }, [commands]);

  function runCommand(command: PaletteCommand) {
    onClose();
    command.run();
  }

  return (
    <CommandDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Command palette"
      description="Search hosts, navigation, and actions."
      className="top-[14vh] flex max-h-[min(600px,calc(100dvh-28vh))] max-w-[600px] translate-y-0 flex-col rounded-[12px] border-border bg-surface p-0 shadow-[var(--shadow)]"
    >
      <CommandInput
        aria-label="Search commands"
        placeholder="Search hosts, pages, actions..."
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
            <div className="pd-icon-tile flex h-16 w-16 items-center justify-center rounded-[18px] text-muted">
              <CommandIcon className="h-6 w-6" />
            </div>
            <div className="mt-4 text-lg font-semibold leading-6 text-text">
              No matches for “{query.trim()}”
            </div>
            <div className="mt-1 max-w-[360px] text-[16px] leading-6 text-subtle">
              Create a new connection to reach this host.
            </div>
            <Button
              variant="primary"
              size="sm"
              className="mt-5"
              onClick={() => {
                onClose();
                setSection("connections");
                openNewHost();
              }}
            >
              <Plus className="h-4 w-4" />
              New connection
            </Button>
          </div>
        </CommandEmpty>

        {groups.map((group) => (
          <CommandGroup key={group} heading={group}>
            {commands
              .filter((command) => command.group === group)
              .map((command) => {
                const Icon = command.icon;
                return (
                  <CommandItem
                    key={command.id}
                    value={[
                      command.label,
                      command.group,
                      command.hint,
                      command.keywords,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onSelect={() => runCommand(command)}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-[16px]">
                      {command.label}
                    </span>
                    {command.hint && (
                      <span className="truncate font-mono text-[16px] text-subtle">
                        {command.hint}
                      </span>
                    )}
                  </CommandItem>
                );
              })}
          </CommandGroup>
        ))}
      </CommandList>

      <div
        data-slot="command-footer"
        className="flex h-10 shrink-0 items-center justify-between border-t border-border px-4 font-mono text-[16px] text-subtle"
      >
        <span className="flex items-center gap-2">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </span>
        <span className="pd-brand font-medium">Shachi</span>
      </div>
    </CommandDialog>
  );
}

export function CommandPalette() {
  const open = useShellStore((state) => state.commandOpen);
  const setCommandOpen = useShellStore((state) => state.setCommandOpen);

  if (!open) return null;

  return (
    <CommandPalettePanel onClose={() => setCommandOpen(false)} />
  );
}
