"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Activity,
  ArrowLeftRight,
  Boxes,
  Bug,
  Command as CommandIcon,
  Container,
  Database,
  FolderGit2,
  FolderSync,
  GitBranch,
  Moon,
  PanelRight,
  Plus,
  Search,
  Server,
  Settings,
  SquareTerminal,
  Sun,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Kbd } from "@/components/ui/kbd";
import { usePlatformShortcuts } from "@/hooks/use-platform-shortcuts";
import { connections } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore, type Section } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  hint?: string;
  keywords?: string;
  icon: ComponentType<{ className?: string }>;
  run: () => void;
}

function CommandPalettePanel({ onClose }: { onClose: () => void }) {
  const { shortcut } = usePlatformShortcuts();
  const reduceMotion = useReducedMotion();
  const setSection = useShellStore((state) => state.setSection);
  const connectTo = useShellStore((state) => state.connectTo);
  const openTerminal = useShellStore((state) => state.openTerminal);
  const openFiles = useShellStore((state) => state.openFiles);
  const openSftp = useShellStore((state) => state.openSftp);
  const toggleTheme = useShellStore((state) => state.toggleTheme);
  const toggleInspector = useShellStore((state) => state.toggleInspector);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const commands = useMemo<PaletteCommand[]>(() => {
    const nav: Array<{
      id: Section;
      label: string;
      icon: PaletteCommand["icon"];
    }> = [
      { id: "connections", label: "Hosts", icon: Server },
      { id: "explorer", label: "Project", icon: FolderGit2 },
      { id: "sftp", label: "SFTP", icon: FolderSync },
      { id: "terminal", label: "Terminal", icon: SquareTerminal },
      { id: "databases", label: "Databases", icon: Database },
      { id: "git", label: "Git", icon: GitBranch },
      { id: "docker", label: "Docker", icon: Container },
      { id: "kubernetes", label: "Kubernetes", icon: Boxes },
      { id: "monitoring", label: "Monitoring", icon: Activity },
      { id: "debug", label: "Debugging", icon: Bug },
      { id: "ports", label: "Port forwarding", icon: ArrowLeftRight },
      { id: "settings", label: "Settings", icon: Settings },
    ];

    return [
      ...nav.map((item) => ({
        id: `nav-${item.id}`,
        label: `Go to ${item.label}`,
        group: "Navigation",
        icon: item.icon,
        keywords: item.id,
        run: () => setSection(item.id),
      })),
      ...connections.map((connection) => ({
        id: `connect-${connection.id}`,
        label: `Connect to ${connection.name}`,
        group: "Connections",
        hint: `${connection.user}@${connection.host}`,
        keywords: `${connection.host} ${connection.tags.join(" ")}`,
        icon: Server,
        run: () => connectTo(connection.id),
      })),
      {
        id: "action-terminal",
        label: "Open terminal",
        group: "Actions",
        hint: shortcut("T"),
        icon: SquareTerminal,
        run: () => openTerminal(),
      },
      {
        id: "action-project",
        label: "Open project workspace",
        group: "Actions",
        icon: FolderGit2,
        run: () => openFiles(),
      },
      {
        id: "action-sftp",
        label: "Open SFTP",
        group: "Actions",
        icon: FolderSync,
        run: () => openSftp(),
      },
      {
        id: "action-new-connection",
        label: "New connection",
        group: "Actions",
        icon: Plus,
        run: () =>
          toast({
            title: "Connection editor",
            description: "The profile editor is part of the next UI phase.",
            tone: "info",
          }),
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
    connectTo,
    openFiles,
    openSftp,
    openTerminal,
    setSection,
    shortcut,
    toggleInspector,
    toggleTheme,
  ]);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.group} ${command.hint ?? ""} ${command.keywords ?? ""}`
        .toLowerCase()
        .includes(value),
    );
  }, [commands, query]);

  const safeActiveIndex = Math.min(
    activeIndex,
    Math.max(0, filtered.length - 1),
  );

  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      previousFocus.current?.focus();
    };
  }, [onClose]);

  function runCommand(command: PaletteCommand) {
    onClose();
    command.run();
  }

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'input, button, [href], [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % Math.max(1, filtered.length));
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (index) => (index - 1 + filtered.length) % Math.max(1, filtered.length),
      );
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const command = filtered[safeActiveIndex];
      if (command) runCommand(command);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  let lastGroup = "";

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/55 px-4 pt-[12vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.12 }}
      onMouseDown={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="flex max-h-[680px] w-full max-w-[680px] flex-col overflow-hidden rounded-[14px] border border-border-strong bg-surface-raised shadow-[var(--shadow)]"
        initial={{ opacity: 0, y: -8, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -4, scale: 0.99 }}
        transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={handleDialogKeyDown}
      >
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search hosts, files, actions..."
            className="h-14 flex-1 bg-transparent text-[18px] text-text outline-none placeholder:text-subtle"
          />
          <Kbd className="bg-surface">esc</Kbd>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="pd-icon-tile flex h-16 w-16 items-center justify-center rounded-[18px] text-muted">
                <CommandIcon className="h-6 w-6" />
              </div>
              <div className="mt-4 text-lg font-semibold leading-6 text-text">
                No matches for “{query.trim()}”
              </div>
              <div className="mt-1 max-w-[360px] text-[16px] leading-6 text-subtle">
                Create a new connection to reach this host.
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setSection("connections");
                  toast({
                    title: "New connection",
                    description: "Create a host, then connect from Hosts.",
                    tone: "info",
                  });
                }}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-[8px] bg-accent px-4 text-[16px] font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" />
                New connection
              </button>
            </div>
          )}
          {filtered.map((command, index) => {
            const Icon = command.icon;
            const showGroup = command.group !== lastGroup;
            lastGroup = command.group;
            const active = index === safeActiveIndex;
            return (
              <div key={command.id}>
                {showGroup && (
                  <div className="px-2 pb-1 pt-2 font-mono text-[16px] uppercase tracking-[0.16em] text-subtle">
                    {command.group}
                  </div>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => runCommand(command)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition-colors",
                    active
                      ? "bg-accent/12 text-text"
                      : "text-muted hover:bg-surface-hover hover:text-text",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-[8px]",
                      active
                        ? "bg-accent/10 text-accent"
                        : "bg-surface text-subtle",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[16px]">
                    {command.label}
                  </span>
                  {command.hint && (
                    <span className="truncate font-mono text-[16px] text-subtle">
                      {command.hint}
                    </span>
                  )}
                  {active && (
                    <Kbd className="border-accent/20 bg-accent/10 text-accent">
                      ↵
                    </Kbd>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex h-10 shrink-0 items-center justify-between border-t border-border px-4 font-mono text-[16px] text-subtle">
          <span className="flex items-center gap-2">
            <span>↑↓ navigate</span>
            <span>↵ select</span>
            <span>esc close</span>
          </span>
          <span className="flex items-center gap-1">
            <Sun className="h-4 w-4" /> PenguDeck
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function CommandPalette() {
  const open = useShellStore((state) => state.commandOpen);
  const setCommandOpen = useShellStore((state) => state.setCommandOpen);

  return (
    <AnimatePresence>
      {open && <CommandPalettePanel onClose={() => setCommandOpen(false)} />}
    </AnimatePresence>
  );
}