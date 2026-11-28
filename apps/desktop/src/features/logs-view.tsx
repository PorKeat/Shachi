"use client";

import { ScrollText, Trash2 } from "@/components/ui/icons";
import { useMemo, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Status, type StatusTone } from "@/components/ui/status";
import { Surface } from "@/components/ui/surface";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "@/lib/toast";
import {
  useLogsStore,
  type AppLogEntry,
  type AppLogLevel,
} from "@/stores/use-logs-store";
import { useShellStore } from "@/stores/use-shell-store";

const levels: Record<AppLogLevel, StatusTone> = {
  info: "info",
  success: "success",
  warning: "warning",
  error: "danger",
};

type LogFilter = "all" | "warning" | "error";

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function LogsView() {
  const entries = useLogsStore((state) => state.entries);
  const clearLogs = useLogsStore((state) => state.clearLogs);
  const setSection = useShellStore((state) => state.setSection);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LogFilter>("all");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return entries.filter((entry: AppLogEntry) => {
      if (filter === "warning" && entry.level !== "warning") return false;
      if (filter === "error" && entry.level !== "error") return false;
      if (!normalized) return true;
      return `${entry.source} ${entry.host ?? ""} ${entry.message} ${entry.level}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [entries, filter, query]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Logs"
        description="Local activity from hosts, sessions, and SSH checks."
        actions={
          <Button
            variant="secondary"
            size="sm"
            disabled={entries.length === 0}
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Clear logs
          </Button>
        }
      />

      <div className="flex shrink-0 flex-wrap items-center gap-2 px-5 py-2.5">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter logs..."
          aria-label="Filter logs"
          className="max-w-[320px]"
        />
        <ToggleGroup
          type="single"
          value={filter}
          onValueChange={(value) => {
            if (value) setFilter(value as LogFilter);
          }}
          aria-label="Log level filter"
          className="rounded-[8px] bg-surface-raised p-0.5"
        >
          <ToggleGroupItem value="all" className="h-8 px-3">
            All
          </ToggleGroupItem>
          <ToggleGroupItem value="warning" className="h-8 px-3">
            Warnings
          </ToggleGroupItem>
          <ToggleGroupItem value="error" className="h-8 px-3">
            Errors
          </ToggleGroupItem>
        </ToggleGroup>
        <span className="ml-auto font-mono text-[16px] text-subtle" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={<ScrollText className="h-5 w-5" />}
          title="No activity yet"
          description="Session, host, and SSH events will appear here as you use Shachi."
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
      ) : filtered.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={<ScrollText className="h-5 w-5" />}
          title="No matching logs"
          description="Change the filter or search for another source."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="pd-scroll min-h-0 flex-1 p-5">
          <Surface className="overflow-hidden">
            <div className="pd-scroll overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[190px]">Time</TableHead>
                    <TableHead className="w-[110px]">Level</TableHead>
                    <TableHead className="w-[100px]">Source</TableHead>
                    <TableHead className="w-[180px]">Host</TableHead>
                    <TableHead>Message</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="whitespace-nowrap font-mono text-muted">
                        {formatTime(entry.time)}
                      </TableCell>
                      <TableCell>
                        <Status
                          tone={levels[entry.level]}
                          label={entry.level}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-subtle">
                        {entry.source}
                      </TableCell>
                      <TableCell className="font-mono text-muted">
                        {entry.host ?? "—"}
                      </TableCell>
                      <TableCell className="min-w-[260px] text-text">
                        {entry.message}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Surface>
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Clear logs</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {entries.length} local activity{" "}
              {entries.length === 1 ? "entry" : "entries"}. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="danger"
              onClick={() => {
                clearLogs();
                setConfirmOpen(false);
                toast({ title: "Logs cleared", tone: "info" });
              }}
            >
              <Trash2 className="h-4 w-4" />
              Clear logs
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
