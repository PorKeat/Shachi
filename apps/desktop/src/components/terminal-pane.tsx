"use client";

import {
  ChevronsDownUp,
  Copy,
  Maximize2,
  MoreHorizontal,
  Plus,
  SplitSquareHorizontal,
  SquareTerminal,
} from "lucide-react";
import { StatusDot } from "@/components/ui/status-dot";
import { connections, terminalLines } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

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
  const connection = connections.find((item) => item.id === activeConnectionId);
  const lines = compact ? terminalLines.slice(0, 7) : terminalLines;
  const prompt = `${connection?.user ?? "deploy"}@${connection?.name ?? "prod-api-01"}`;

  return (
    <section
      className={cn(
        "flex min-h-0 flex-col overflow-hidden bg-code",
        className,
      )}
    >
      {!minimal && (
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-terminal-border bg-terminal-raised px-3">
        <SquareTerminal className="h-4 w-4 text-terminal-accent" />
        <span className="font-mono text-[16px] text-terminal-muted">{prompt}</span>
        <span className="font-mono text-[16px] text-terminal-subtle">· {connection?.shell ?? "zsh"}</span>
        <StatusDot status={connection?.status ?? "offline"} pulse />
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => toast({ title: "Split terminal", description: "Terminal splitting arrives with the PTY backend.", tone: "info" })}
          className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
          aria-label="Split terminal"
        >
          <SplitSquareHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(lines.map((line) => line.text).join("\n"));
            toast({ title: "Buffer copied", tone: "success" });
          }}
          className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
          aria-label="Copy terminal buffer"
        >
          <Copy className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
          aria-label="More terminal actions"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
          aria-label="Maximize terminal"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
      )}

      <div className="pd-scroll min-h-0 flex-1 px-3.5 py-2.5 font-mono text-[16px] leading-[1.65]">
        {minimal && (
          <div className="mb-1 text-terminal-subtle">
            Last login: Thu Nov 26 19:37:19 on ttys005
          </div>
        )}
        {lines.map((line, index) => {
          if (line.type === "prompt") {
            return (
              <div key={index} className="flex flex-wrap gap-x-1.5">
                <span className="text-terminal-success">{prompt}</span>
                <span className="text-terminal-subtle">:</span>
                <span className="text-terminal-accent">~</span>
                <span className="text-terminal-subtle">$</span>
                <span className="text-terminal-text">{line.text}</span>
              </div>
            );
          }
          return (
            <div
              key={index}
              className={cn(
                "whitespace-pre-wrap",
                line.type === "ok" && "text-terminal-success/90",
                line.type === "warn" && "text-terminal-warning/90",
                line.type === "dim" && "text-terminal-subtle",
                line.type === "output" && "text-terminal-muted",
              )}
            >
              {line.text}
            </div>
          );
        })}
        <div className="flex items-center gap-1.5 pt-1">
          <span className="text-terminal-success">{prompt}</span>
          <span className="text-terminal-subtle">:</span>
          <span className="text-terminal-accent">~</span>
          <span className="text-terminal-subtle">$</span>
          <span className="inline-block h-3.5 w-[6px] animate-pd-caret bg-terminal-cursor" />
        </div>
      </div>

      {!minimal && (
      <div className="flex h-9 shrink-0 items-center justify-between border-t border-terminal-border bg-terminal-raised px-3 font-mono text-[16px] text-terminal-subtle">
        <span className="flex items-center gap-2">
          <span className="flex items-center gap-1">
            <ChevronsDownUp className="h-4 w-4" />
            follow
          </span>
          <span className="h-3 w-px bg-terminal-border" />
          <span>UTF-8</span>
          <span>zsh</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="text-terminal-success">●</span>
          <span>18ms</span>
          <Plus className="h-4 w-4" />
        </span>
      </div>
      )}
    </section>
  );
}
