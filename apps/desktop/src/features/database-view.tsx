"use client";

import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  History,
  Lock,
  MessageSquare,
  PanelBottomClose,
  PanelBottomOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Plus,
  RefreshCw,
  Search,
  Square,
  Table2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Panel, PanelGroup } from "react-resizable-panels";
import type { ImperativePanelHandle } from "react-resizable-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SkeletonRows, Spinner } from "@/components/ui/loading";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { StatusDot } from "@/components/ui/status-dot";
import { Tabs } from "@/components/ui/tabs";
import {
  databaseAccounts,
  getDatabaseAccount,
  type DatabaseAccount,
} from "@/lib/database-accounts";
import { queryColumns, queryRows, sqlQuery } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

type ResultTab = "results" | "messages" | "history";

const toneClasses: Record<DatabaseAccount["tone"], string> = {
  signal: "text-signal",
  warning: "text-warning",
  success: "text-success",
  muted: "text-subtle",
};

function ConnectionCard({
  account,
  active,
  onClick,
}: {
  account: DatabaseAccount;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={`${account.engine} ${account.version} · ${account.host}${account.latency ? ` · ${account.latency} ms` : ""}`}
      className={cn(
        "group w-full rounded-[8px] px-3 py-2.5 text-left transition-colors",
        active ? "bg-accent/[0.08]" : "hover:bg-surface-hover/50",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-surface-hover/60",
            toneClasses[account.tone],
          )}
        >
          <Database className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[16px] font-medium text-text">
              {account.name}
            </span>
            <StatusDot
              status={account.status === "online" ? "online" : "offline"}
              pulse={account.status === "online"}
            />
          </div>
          <div className="mt-0.5 flex min-w-0 items-center justify-between gap-3 text-[16px] text-subtle">
            <span className="hidden truncate font-mono xl:inline">
              {account.host}
            </span>
            <span className="truncate xl:hidden">
              {account.engine} {account.version}
            </span>
            {account.latency ? (
              <span className="hidden shrink-0 xl:inline">{account.latency} ms</span>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}

export function DatabaseView() {
  const activeDatabaseId = useShellStore((state) => state.activeDatabaseId);
  const setActiveDatabaseId = useShellStore((state) => state.setActiveDatabaseId);
  const databaseTable = useShellStore((state) => state.databaseTable);
  const setDatabaseTable = useShellStore((state) => state.setDatabaseTable);
  const [query, setQuery] = useState(sqlQuery);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<ResultTab>("results");
  const [connectionQuery, setConnectionQuery] = useState("");
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [sqlCollapsed, setSqlCollapsed] = useState(false);
  const [resultsCollapsed, setResultsCollapsed] = useState(false);
  const railRef = useRef<ImperativePanelHandle>(null);
  const sqlRef = useRef<ImperativePanelHandle>(null);
  const resultsRef = useRef<ImperativePanelHandle>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const lineCount = useMemo(() => query.split("\n").length, [query]);
  const account = getDatabaseAccount(activeDatabaseId);
  const table = account.tables.find((item) => item.name === databaseTable) ?? account.tables[0];
  const online = databaseAccounts.filter((item) => item.status === "online").length;
  const filteredConnections = useMemo(() => {
    const value = connectionQuery.trim().toLowerCase();
    if (!value) return databaseAccounts;
    return databaseAccounts.filter((item) =>
      `${item.name} ${item.engine} ${item.host} ${item.database}`.toLowerCase().includes(value),
    );
  }, [connectionQuery]);

  useEffect(() => {
    setRailCollapsed(Boolean(railRef.current?.isCollapsed()));
    setSqlCollapsed(Boolean(sqlRef.current?.isCollapsed()));
    setResultsCollapsed(Boolean(resultsRef.current?.isCollapsed()));
  }, []);

  function selectAccount(next: DatabaseAccount) {
    setActiveDatabaseId(next.id);
    setDatabaseTable(next.tables[0]?.name ?? "");
    setTab("results");
  }

  function toggleRail() {
    if (!railRef.current) return;
    if (railRef.current.isCollapsed()) {
      railRef.current.expand();
    } else {
      railRef.current.collapse();
    }
  }

  function toggleSql() {
    if (!sqlRef.current) return;
    if (sqlRef.current.isCollapsed()) {
      sqlRef.current.expand();
    } else {
      sqlRef.current.collapse();
    }
  }

  function toggleResults() {
    if (!resultsRef.current) return;
    if (resultsRef.current.isCollapsed()) {
      resultsRef.current.expand();
    } else {
      resultsRef.current.collapse();
    }
  }

  function runQuery() {
    if (account.status === "offline") {
      toast({
        title: "Connection is offline",
        description: `Reconnect ${account.name} before running a query.`,
        tone: "warning",
      });
      return;
    }
    if (running) {
      if (timer.current) window.clearTimeout(timer.current);
      setRunning(false);
      toast({ title: "Query cancelled", tone: "warning" });
      return;
    }
    setRunning(true);
    setTab("results");
    timer.current = window.setTimeout(() => {
      setRunning(false);
      toast({
        title: "Query completed",
        description: `8 rows · 24 ms · ${account.name} · read-only`,
        tone: "success",
      });
    }, 650);
  }

  function exportCsv() {
    const escape = (value: unknown) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [
      queryColumns.map(escape).join(","),
      ...queryRows.map((row) => row.map(escape).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${account.database}-${table?.name ?? "query"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({
      title: "CSV exported",
      description: `${queryRows.length} rows from ${account.name}`,
      tone: "success",
    });
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border px-5">
        <h1 className="truncate text-[20px] font-semibold tracking-[-0.02em] text-text">
          Databases
        </h1>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleRail}
            aria-label={railCollapsed ? "Show connections" : "Hide connections"}
            title={railCollapsed ? "Show connections" : "Hide connections"}
          >
            {railCollapsed ? (
              <PanelLeftOpen className="h-4.5 w-4.5" />
            ) : (
              <PanelLeftClose className="h-4.5 w-4.5" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => toast({ title: "Connections refreshed", tone: "success" })}
            aria-label="Refresh connections"
            title="Refresh connections"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              toast({
                title: "New connection",
                description: "The connection editor is next in the database build.",
                tone: "info",
              })
            }
            className="ml-1"
          >
            <Plus className="h-4 w-4" />
            New connection
          </Button>
        </div>
      </div>

      <PanelGroup
        direction="horizontal"
        autoSaveId="pengudeck-databases-horizontal"
        className="min-h-0 flex-1"
      >
        <Panel
          ref={railRef}
          defaultSize={27}
          minSize={22}
          maxSize={36}
          collapsible
          collapsedSize={0}
          onCollapse={() => setRailCollapsed(true)}
          onExpand={() => setRailCollapsed(false)}
          className="min-h-0"
        >
          <aside className="flex h-full min-h-0 flex-col border-r border-border bg-sidebar/40">
            <div className="border-b border-border px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-semibold text-text">Connections</h2>
                <span className="flex items-center gap-1.5 text-[16px] text-subtle">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {online} online
                </span>
              </div>
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                <Input
                  value={connectionQuery}
                  onChange={(event) => setConnectionQuery(event.target.value)}
                  placeholder="Search"
                  className="h-9 bg-surface/60 pl-9 text-[16px]"
                />
              </div>
            </div>

            <div className="pd-scroll min-h-0 flex-1 p-2">
              <div className="space-y-0.5">
                {filteredConnections.map((item) => (
                  <ConnectionCard
                    key={item.id}
                    account={item}
                    active={item.id === account.id}
                    onClick={() => selectAccount(item)}
                  />
                ))}
                {filteredConnections.length === 0 && (
                  <div className="px-3 py-8 text-center text-[16px] text-subtle">
                    No connections match this search.
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-border pt-2">
                <div className="flex items-center justify-between px-2 py-2">
                  <div className="flex items-center gap-2">
                    <Table2 className="h-4 w-4 text-subtle" />
                    <h3 className="text-[16px] font-medium text-text">Tables</h3>
                    <span className="text-[16px] text-subtle">{account.tables.length}</span>
                  </div>
                  <span className="font-mono text-[16px] text-subtle">{account.schema}</span>
                </div>
                <div className="space-y-0.5">
                  {account.tables.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setDatabaseTable(item.name)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left transition-colors",
                        table?.name === item.name
                          ? "bg-accent/[0.07] text-text"
                          : "text-muted hover:bg-surface-hover/50 hover:text-text",
                      )}
                    >
                      <Table2
                        className={cn(
                          "h-4 w-4 shrink-0",
                          table?.name === item.name ? "text-accent" : "text-subtle",
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate font-mono text-[16px]">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-[16px] text-subtle">{item.rows}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </Panel>

        <ResizeHandle />

        <Panel defaultSize={73} minSize={48} className="min-h-0">
          <div className="flex h-full min-h-0 flex-col">
            <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-border px-4 py-2">
              <span
                className={cn(
                  "pd-icon-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]",
                  toneClasses[account.tone],
                )}
              >
                <Database className="h-4 w-4" />
              </span>
              <div
                className="min-w-0"
                title={`${account.user}@${account.host}`}
              >
                <div className="flex items-center gap-2">
                  <span className="truncate text-[18px] font-medium text-text">
                    {account.name}
                  </span>
                  <StatusDot
                    status={account.status === "online" ? "online" : "offline"}
                    pulse={account.status === "online"}
                  />
                </div>
                <div className="truncate text-[16px] text-subtle">
                  {account.engine} {account.version} · {account.database}
                </div>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <select
                  value={table?.name ?? ""}
                  onChange={(event) => setDatabaseTable(event.target.value)}
                  aria-label="Selected table"
                  className="h-9 rounded-[8px] border border-border bg-surface-raised px-3 font-mono text-[16px] text-text outline-none focus:border-accent/60"
                >
                  {account.tables.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <Badge variant="info" className="hidden gap-1 xl:inline-flex">
                  <Lock className="h-4 w-4" />
                  read-only
                </Badge>
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-[8px] text-signal xl:hidden"
                  title="Read-only session"
                  aria-label="Read-only session"
                >
                  <Lock className="h-4 w-4" />
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={runQuery}
                  disabled={account.status === "offline"}
                >
                  {running ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? "Cancel" : "Run"}
                </Button>
              </div>
            </div>

            <div className="flex h-9 shrink-0 items-center border-b border-terminal-border bg-terminal-raised pr-2 font-mono text-[16px] text-terminal-subtle">
              <button
                type="button"
                onClick={toggleSql}
                aria-expanded={!sqlCollapsed}
                aria-controls="sql-editor"
                aria-label={sqlCollapsed ? "Show SQL editor" : "Hide SQL editor"}
                title={sqlCollapsed ? "Show SQL editor" : "Hide SQL editor"}
                className="flex h-full min-w-0 flex-1 items-center gap-2 px-3 text-left transition-colors hover:bg-terminal-border/20 hover:text-terminal-text"
              >
                <Table2 className="h-4 w-4 shrink-0" />
                <span className="shrink-0">SQL</span>
                <span className="truncate text-terminal-subtle/70">
                  {lineCount} lines
                </span>
                <span className="hidden truncate text-terminal-subtle/70 md:inline">
                  {account.engine}
                </span>
                <span className="ml-auto flex shrink-0 items-center gap-1.5">
                  <span className="hidden lg:inline">
                    {sqlCollapsed ? "Show editor" : "Hide editor"}
                  </span>
                  {sqlCollapsed ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(query);
                  toast({ title: "Query copied", tone: "success" });
                }}
                aria-label="Copy query"
                title="Copy query"
                className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-terminal-subtle transition-colors hover:bg-terminal-border/30 hover:text-terminal-text"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>

            <PanelGroup
              direction="vertical"
              autoSaveId="pengudeck-databases-vertical"
              className="min-h-0 flex-1"
            >
              <Panel
                ref={sqlRef}
                defaultSize={40}
                minSize={22}
                collapsible
                collapsedSize={0}
                onCollapse={() => setSqlCollapsed(true)}
                onExpand={() => setSqlCollapsed(false)}
                className="min-h-0"
              >
                <section
                  id="sql-editor"
                  aria-hidden={sqlCollapsed}
                  inert={sqlCollapsed}
                  className="flex h-full min-h-0 flex-col overflow-hidden bg-code"
                >
                  <div className="flex min-h-0 flex-1">
                    <div
                      ref={lineNumbersRef}
                      aria-hidden="true"
                      className="w-12 shrink-0 select-none overflow-hidden border-r border-terminal-border"
                    >
                      <div className="py-3 text-right font-mono text-[16px] leading-[1.7] text-terminal-subtle/70">
                        {Array.from({ length: Math.max(lineCount, 8) }, (_, index) => (
                          <div key={index} className="pr-3">
                            {index + 1}
                          </div>
                        ))}
                      </div>
                    </div>
                    <textarea
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      onScroll={(event) => {
                        if (lineNumbersRef.current) {
                          lineNumbersRef.current.scrollTop =
                            event.currentTarget.scrollTop;
                        }
                      }}
                      spellCheck={false}
                      aria-label="SQL query"
                      className="min-h-0 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-[16px] leading-[1.7] text-code-text outline-none placeholder:text-terminal-subtle"
                      placeholder="select * from users;"
                    />
                  </div>
                </section>
              </Panel>

              {!sqlCollapsed && !resultsCollapsed && (
                <ResizeHandle direction="vertical" />
              )}

              <Panel
                ref={resultsRef}
                defaultSize={60}
                minSize={28}
                collapsible
                collapsedSize={0}
                onCollapse={() => setResultsCollapsed(true)}
                onExpand={() => setResultsCollapsed(false)}
                className="min-h-0"
              >
                <div
                  id="query-results"
                  aria-hidden={resultsCollapsed}
                  inert={resultsCollapsed}
                  className="flex h-full min-h-0 flex-col"
                >
                  <div className="flex shrink-0 items-center justify-between gap-1 border-b border-border pr-3">
                    <Tabs
                      items={[
                        {
                          id: "results",
                          label: "Results",
                          icon: <Table2 className="h-4 w-4" />,
                          count: 8,
                        },
                        {
                          id: "messages",
                          label: "Messages",
                          icon: <MessageSquare className="h-4 w-4" />,
                        },
                        {
                          id: "history",
                          label: "History",
                          icon: <History className="h-4 w-4" />,
                        },
                      ]}
                      value={tab}
                      onValueChange={(value) => setTab(value as ResultTab)}
                      className="min-w-0 flex-1 border-b-0"
                    />
                    {tab === "results" && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={exportCsv}
                        disabled={running}
                        className="shrink-0"
                      >
                        <Download className="h-4 w-4" />
                        Export
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={toggleResults}
                      aria-label="Hide results"
                      aria-controls="query-results"
                      title="Hide results"
                      className="h-8 w-8 shrink-0"
                    >
                      <PanelBottomClose className="h-4 w-4" />
                    </Button>
                  </div>

                  {tab === "results" && running && (
                    <div
                      className="flex min-h-0 flex-1 flex-col"
                      aria-busy="true"
                      aria-live="polite"
                    >
                      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4 text-[16px] text-muted">
                        <Spinner />
                        Running query on {account.name}…
                      </div>
                      <div className="pd-scroll min-h-0 flex-1 p-4">
                        <SkeletonRows rows={7} />
                      </div>
                    </div>
                  )}

                  {tab === "results" && !running && (
                    <div className="flex min-h-0 flex-1 flex-col">
                      <div className="pd-scroll min-h-0 flex-1">
                        <table className="w-full border-collapse text-left">
                          <thead className="sticky top-0 z-10 bg-surface">
                            <tr className="border-b border-border">
                              <th className="w-12 px-4 py-3 text-[16px] font-medium text-subtle">
                                #
                              </th>
                              {queryColumns.map((column) => (
                                <th
                                  key={column}
                                  className="px-4 py-3 text-[16px] font-medium text-subtle"
                                >
                                  {column}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {queryRows.map((row, rowIndex) => (
                              <tr
                                key={row[0]}
                                className="border-b border-border/50 transition-colors hover:bg-surface-hover/60"
                              >
                                <td className="px-4 py-3 font-mono text-[16px] text-subtle">
                                  {rowIndex + 1}
                                </td>
                                {row.map((value, index) => (
                                  <td
                                    key={`${row[0]}-${index}`}
                                    className={cn(
                                      "whitespace-nowrap px-4 py-3 font-mono text-[16px]",
                                      index === 0 ? "text-accent" : "text-muted",
                                    )}
                                  >
                                    {index === 3 ? (
                                      <Badge
                                        variant={
                                          value === "active"
                                            ? "success"
                                            : value === "past_due"
                                              ? "warning"
                                              : value === "canceled"
                                                ? "danger"
                                                : "outline"
                                        }
                                      >
                                        {value}
                                      </Badge>
                                    ) : (
                                      value
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="flex h-10 shrink-0 items-center justify-between border-t border-border px-4 font-mono text-[16px] text-subtle">
                        <span>{queryRows.length} rows</span>
                        <span>
                          {account.name} · 24 ms · read-only
                        </span>
                      </div>
                    </div>
                  )}

                  {tab === "messages" && (
                    <div className="pd-scroll min-h-0 flex-1 p-5">
                      <div className="flex items-start gap-3 rounded-[10px] bg-success/5 p-4">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                        <div>
                          <div className="text-[16px] font-medium text-text">
                            Query executed successfully
                          </div>
                          <div className="mt-1 font-mono text-[16px] text-subtle">
                            SELECT 8 · 24 ms · 0 warnings
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex items-start gap-3 rounded-[10px] bg-surface-raised p-4">
                        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-signal" />
                        <div>
                          <div className="text-[16px] font-medium text-text">
                            Read-only session
                          </div>
                          <div className="mt-1 text-[16px] leading-6 text-subtle">
                            INSERT, UPDATE, DELETE, and DDL statements are blocked in this tab.
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {tab === "history" && (
                    <div className="pd-scroll min-h-0 flex-1">
                      {[
                        { query: "select * from users limit 50;", time: "now", rows: 8 },
                        { query: "select count(*) from sessions;", time: "12m ago", rows: 1 },
                        {
                          query: "select plan, count(*) from accounts group by 1;",
                          time: "31m ago",
                          rows: 3,
                        },
                        {
                          query: "select * from audit_log order by created_at desc limit 20;",
                          time: "1h ago",
                          rows: 20,
                        },
                      ].map((item) => (
                        <button
                          key={item.query}
                          type="button"
                          onClick={() => {
                            setQuery(item.query);
                            setTab("results");
                          }}
                          className="flex w-full items-center gap-3 border-b border-border/50 px-5 py-3 text-left transition-colors hover:bg-surface-hover/60"
                        >
                          <History className="h-4 w-4 shrink-0 text-subtle" />
                          <span className="min-w-0 flex-1 truncate font-mono text-[16px] text-muted">
                            {item.query}
                          </span>
                          <span className="shrink-0 font-mono text-[16px] text-subtle">
                            {item.rows} rows
                          </span>
                          <span className="w-20 shrink-0 text-right font-mono text-[16px] text-subtle">
                            {item.time}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Panel>
            </PanelGroup>

            {resultsCollapsed && (
              <div className="flex h-10 shrink-0 items-center justify-between border-t border-border bg-surface px-4">
                <div className="flex min-w-0 items-center gap-2 text-[16px] text-muted">
                  <Table2 className="h-4 w-4 shrink-0 text-subtle" />
                  <span className="truncate">
                    {tab === "results"
                      ? "Results"
                      : tab === "messages"
                        ? "Messages"
                        : "History"}
                  </span>
                  {tab === "results" && (
                    <span className="shrink-0 text-subtle">
                      · {queryRows.length} rows
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={toggleResults}
                  aria-label="Show results"
                  aria-controls="query-results"
                  className="shrink-0"
                >
                  <PanelBottomOpen className="h-4 w-4" />
                  Show results
                </Button>
              </div>
            )}
          </div>
        </Panel>
      </PanelGroup>
    </div>
  );
}
