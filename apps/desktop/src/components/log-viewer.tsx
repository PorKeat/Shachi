"use client";

import { Download, Search, ScrollText } from "@/components/ui/icons";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Status } from "@/components/ui/status";
import { Switch } from "@/components/ui/switch";
import { logLines, type LogLevel } from "@/lib/mock-data";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

const levels: Array<"ALL" | LogLevel> = ["ALL", "INFO", "WARN", "ERROR", "DEBUG"];

const levelStyles: Record<LogLevel, string> = {
  INFO: "border-signal/20 bg-signal/10 text-signal",
  WARN: "border-warning/20 bg-warning/10 text-warning",
  ERROR: "border-danger/20 bg-danger/10 text-danger",
  DEBUG: "border-border bg-surface-hover text-subtle",
};

export function LogViewer({ compact = false }: { compact?: boolean }) {
  const [filter, setFilter] = useState<"ALL" | LogLevel>("ALL");
  const [query, setQuery] = useState("");
  const [follow, setFollow] = useState(true);

  const filtered = useMemo(
    () =>
      logLines.filter((line) => {
        const levelMatch = filter === "ALL" || line.level === filter;
        const queryMatch =
          !query ||
          `${line.source} ${line.message}`.toLowerCase().includes(query.toLowerCase());
        return levelMatch && queryMatch;
      }),
    [filter, query],
  );

  return (
    <section className="flex min-h-0 flex-col overflow-hidden bg-sidebar/40">
      <div className="flex h-11 shrink-0 items-center gap-3 border-b border-border px-4">
        <ScrollText className="h-4 w-4 text-signal" />
        <span className="font-mono text-[16px] text-muted">/var/log/deploy.log</span>
        <Status tone="success" label="streaming" />
        <div className="flex-1" />
        <div className="flex items-center gap-1.5 text-[16px] text-subtle">
          Follow
          <Switch checked={follow} onCheckedChange={setFollow} label="Follow log" />
        </div>
        <button
          type="button"
          onClick={() => {
            void copyText(filtered.map((line) => `${line.time} ${line.level} ${line.source} ${line.message}`).join("\n")).then((copied) =>
              toast({
                title: copied ? "Log exported" : "Copy failed",
                description: copied
                  ? `${filtered.length} lines copied to the clipboard.`
                  : "Clipboard access is unavailable.",
                tone: copied ? "success" : "warning",
              }),
            );
          }}
          className="rounded p-1 text-subtle transition-colors hover:bg-surface-hover hover:text-text"
          aria-label="Export log"
        >
          <Download className="h-4 w-4" />
        </button>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Filter log lines"
            placeholder="Filter log lines..."
            className="h-10 pl-10 text-[16px]"
          />
        </div>
        <div className="flex items-center gap-1">
          {levels.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setFilter(level)}
              className={cn(
                "rounded-[6px] px-1.5 py-1 font-mono text-[16px] transition-colors",
                filter === level
                  ? "bg-accent/15 text-accent-strong"
                  : "text-subtle hover:bg-surface-hover hover:text-muted",
              )}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div className="pd-scroll min-h-0 flex-1 font-mono text-[16px]">
        {filtered.map((line, index) => (
          <div
            key={`${line.time}-${index}`}
            className="flex items-start gap-2 border-b border-border/40 px-3 py-1.5 hover:bg-surface-hover/60"
          >
            <span className="w-[74px] shrink-0 text-subtle/70">{line.time}</span>
            <span
              className={cn(
                "w-[44px] shrink-0 rounded-[5px] border px-1 text-center text-[16px] leading-6",
                levelStyles[line.level],
              )}
            >
              {line.level}
            </span>
            <span className="w-[52px] shrink-0 truncate text-signal/80">{line.source}</span>
            <span className="min-w-0 flex-1 text-muted">{line.message}</span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="px-3 py-8 text-center text-[16px] text-subtle">
            No log lines match this filter.
          </div>
        )}
      </div>

      <div className="flex h-10 shrink-0 items-center justify-between border-t border-border px-4 font-mono text-[16px] text-subtle">
        <span>{filtered.length} lines</span>
        <span>{compact ? "tail -f" : "streaming"} · UTF-8</span>
      </div>
    </section>
  );
}
