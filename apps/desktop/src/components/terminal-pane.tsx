"use client";

import {
  ChevronsDownUp,
  Copy,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Server,
  SplitSquareHorizontal,
  SquareTerminal,
  Trash2,
} from "@/components/ui/icons";
import { useRef, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  TerminalSession,
  type TerminalSessionHandle,
} from "@/components/terminal-session";
import { copyText } from "@/lib/clipboard";
import { isNativeBackend } from "@/services/native-backend";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";

export function TerminalPane({
  compact = false,
  minimal = false,
  className,
}: {
  compact?: boolean;
  minimal?: boolean;
  className?: string;
}) {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setSection = useShellStore((state) => state.setSection);
  const closeHostTab = useShellStore((state) => state.closeHostTab);
  const hosts = useConnectionsStore((state) => state.hosts);
  const connectedHost = useConnectedHost();
  const connection =
    connectedHost ?? hosts.find((item) => item.id === activeConnectionId);
  const [split, setSplit] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const terminalRef = useRef<TerminalSessionHandle>(null);
  const native = isNativeBackend();
  const prompt = connection ? `${connection.user}@${connection.name}` : "local";

  function copyBuffer() {
    const buffer = terminalRef.current?.copyBuffer() ?? "";
    if (!buffer.trim()) {
      toast({ title: "Terminal buffer is empty", tone: "info" });
      return;
    }
    void copyText(buffer).then((copied) =>
      toast({
        title: copied ? "Buffer copied" : "Copy failed",
        tone: copied ? "success" : "warning",
      }),
    );
  }

  return (
    <section
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-code",
        maximized
          ? "fixed inset-4 z-[70] h-auto rounded-[10px] border border-terminal-border shadow-[var(--shadow)]"
          : className,
      )}
    >
      {!minimal && (
        <div className="flex h-10 shrink-0 items-center gap-3 border-b border-terminal-border bg-terminal-raised px-3">
          <SquareTerminal className="h-4 w-4 text-terminal-accent" />
          <span className="font-mono text-[16px] text-terminal-muted">
            {prompt}
          </span>
          <span className="font-mono text-[16px] text-terminal-subtle">
            · {connection?.shell || "ssh"}
          </span>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setSplit((value) => !value)}
            aria-pressed={split}
            disabled={!connection || !native}
            className={cn(
              "rounded p-1 transition-colors hover:bg-terminal-raised hover:text-terminal-text disabled:opacity-40",
              split ? "text-terminal-accent" : "text-terminal-subtle",
            )}
            aria-label={split ? "Close split terminal" : "Split terminal"}
          >
            <SplitSquareHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={copyBuffer}
            disabled={!connection || !native}
            className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text disabled:opacity-40"
            aria-label="Copy terminal buffer"
          >
            <Copy className="h-4 w-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
                aria-label="More terminal actions"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={copyBuffer}>
                Copy buffer
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => terminalRef.current?.clear()}
              >
                Clear buffer
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setSplit((value) => !value)}
              >
                {split ? "Close split" : "Split terminal"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => closeHostTab("terminal")}>
                Close terminal
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type="button"
            onClick={() => setMaximized((value) => !value)}
            className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
            aria-label={maximized ? "Restore terminal" : "Maximize terminal"}
          >
            {maximized ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      )}

      {!connection || !hosts.length ? (
        <EmptyState
          className="bg-code"
          icon={<Server className="h-5 w-5" />}
          title="No host selected"
          description="Select a host to open an SSH terminal."
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSection("connections")}
            >
              Select host
            </Button>
          }
        />
      ) : !native ? (
        <EmptyState
          className="bg-code"
          icon={<SquareTerminal className="h-5 w-5" />}
          title="Desktop terminal required"
          description="Interactive SSH sessions run in the Shachi desktop app."
        />
      ) : split && !minimal ? (
        <div className="flex min-h-0 flex-1">
          <TerminalSession ref={terminalRef} host={connection} />
          <div className="w-px shrink-0 bg-terminal-border" />
          <TerminalSession key="split" host={connection} />
        </div>
      ) : (
        <TerminalSession ref={terminalRef} host={connection} />
      )}

      {!minimal && !compact && (
        <div className="flex h-9 shrink-0 items-center justify-between border-t border-terminal-border bg-terminal-raised px-3 font-mono text-[16px] text-terminal-subtle">
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <ChevronsDownUp className="h-4 w-4" />
              follow
            </span>
            <span className="h-3 w-px bg-terminal-border" />
            <span>UTF-8</span>
            <span>{connection?.shell || "ssh"}</span>
          </span>
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => terminalRef.current?.clear()}
              disabled={!connection || !native}
              aria-label="Clear terminal buffer"
              className="rounded p-0.5 transition-colors hover:text-terminal-text disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </span>
        </div>
      )}
    </section>
  );
}
