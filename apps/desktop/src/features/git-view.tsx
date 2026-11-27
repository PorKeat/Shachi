"use client";

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Columns2,
  Copy,
  GitBranch,
  GitCommitHorizontal,
  RefreshCw,
  Rows3,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { commits, diffLines, gitChanges } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

type DiffView = "unified" | "split";

function DiffRow({
  line,
  side,
}: {
  line: (typeof diffLines)[number];
  side?: "old" | "new";
}) {
  const isHunk = line.type === "hunk";
  if (isHunk) {
    return (
      <div className="flex h-10 items-center gap-2 border-y border-border bg-surface-raised px-3 font-mono text-[16px] text-signal">
        <span className="text-subtle">@@</span>
        {line.text.replace(/^@@\s*/, "").replace(/\s*@@$/, "")}
      </div>
    );
  }

  const text =
    side === "old"
      ? line.type === "add"
        ? ""
        : line.text
      : side === "new"
        ? line.type === "del"
          ? ""
          : line.text
        : line.text;
  const lineNumber = side === "old" ? line.oldLine : side === "new" ? line.newLine : undefined;
  const tone =
    line.type === "add"
      ? "bg-success/10"
      : line.type === "del"
        ? "bg-danger/10"
        : "";

  return (
    <div className={cn("flex min-h-[22px] font-mono text-[16px] leading-6", tone)}>
      {!side && (
        <>
          <span className="w-9 shrink-0 border-r border-border/50 text-right text-[16px] text-subtle/50">
            {line.oldLine ?? ""}
          </span>
          <span className="w-9 shrink-0 border-r border-border/50 text-right text-[16px] text-subtle/50">
            {line.newLine ?? ""}
          </span>
        </>
      )}
      {side && (
        <span className="w-9 shrink-0 border-r border-border/50 text-right text-[16px] text-subtle/50">
          {lineNumber ?? ""}
        </span>
      )}
      <span
        className={cn(
          "w-4 shrink-0 text-center",
          line.type === "add" ? "text-success" : line.type === "del" ? "text-danger" : "text-subtle/40",
        )}
      >
        {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
      </span>
      <span className="min-w-0 whitespace-pre pr-4 text-code-text">{text || " "}</span>
    </div>
  );
}

function GitChangesPane() {
  const selectedGitPath = useShellStore((state) => state.selectedGitPath);
  const setSelectedGitPath = useShellStore((state) => state.setSelectedGitPath);

  return (
    <aside className="flex w-[280px] shrink-0 flex-col border-r border-border bg-sidebar/40">
      <div className="border-b border-border p-3">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-signal" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[16px] font-medium text-text">pengudeck</div>
            <div className="truncate font-mono text-[16px] text-subtle">
              feat/remote-workspace
            </div>
          </div>
          <Badge variant="outline">↑2</Badge>
        </div>
      </div>
      <div className="pd-scroll min-h-0 flex-1 p-2">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[16px] font-medium text-subtle">Changes</span>
          <span className="font-mono text-[16px] text-subtle">{gitChanges.length}</span>
        </div>
        <div className="space-y-0.5">
          {gitChanges.map((change) => (
            <button
              key={change.path}
              type="button"
              onClick={() => setSelectedGitPath(change.path)}
              className={cn(
                "flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left transition-colors",
                change.path === selectedGitPath
                  ? "bg-surface text-text"
                  : "text-muted hover:bg-surface-hover/60 hover:text-text",
              )}
            >
              <span
                className={cn(
                  "w-3 shrink-0 font-mono text-[16px]",
                  change.status === "M"
                    ? "text-warning"
                    : change.status === "A"
                      ? "text-success"
                      : "text-danger",
                )}
              >
                {change.status}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-[16px]">
                {change.path}
              </span>
              <span className="font-mono text-[16px] text-success">+{change.additions}</span>
              <span className="font-mono text-[16px] text-danger">-{change.deletions}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 border-t border-border pt-2">
          <div className="mb-1 px-1 text-[16px] font-medium text-subtle">Recent commits</div>
          {commits.map((commit) => (
            <div key={commit.hash} className="rounded-[8px] px-2 py-1.5 hover:bg-surface-hover/60">
              <div className="flex items-center gap-1.5">
                <GitCommitHorizontal className="h-4 w-4 text-subtle" />
                <span className="font-mono text-[16px] text-accent">{commit.hash}</span>
                <span className="ml-auto font-mono text-[16px] text-subtle">{commit.time}</span>
              </div>
              <div className="mt-0.5 truncate text-[16px] text-muted">{commit.message}</div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

export function GitView() {
  const selectedGitPath = useShellStore((state) => state.selectedGitPath);
  const change = gitChanges.find((item) => item.path === selectedGitPath) ?? gitChanges[0];
  const [view, setView] = useState<DiffView>("unified");
  const additions = gitChanges.reduce((sum, item) => sum + item.additions, 0);
  const deletions = gitChanges.reduce((sum, item) => sum + item.deletions, 0);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Git"
        description="pengudeck · feat/remote-workspace · 2 ahead · 4 changed files"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => toast({ title: "Fetching origin", tone: "info" })}
            >
              <RefreshCw className="h-4 w-4" />
              Fetch
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => toast({ title: "Pulling origin/main", tone: "info" })}
            >
              <ArrowDownToLine className="h-4 w-4" />
              Pull
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                toast({
                  title: "Commit",
                  description: "The commit workflow is wired to the Git backend next.",
                  tone: "info",
                })
              }
            >
              <GitCommitHorizontal className="h-4 w-4" />
              Commit
            </Button>
          </>
        }
      />

      <div className="flex min-h-0 flex-1">
        <GitChangesPane />
        <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-2 border-b border-border px-4 py-2">
        <span className="min-w-0 max-w-[260px] truncate font-mono text-[16px] text-text">
          {change.path}
        </span>
        <Badge variant={change.status === "A" ? "success" : "warning"}>
          {change.status === "A" ? "added" : change.status === "M" ? "modified" : "deleted"}
        </Badge>
        <span className="hidden font-mono text-[16px] text-success xl:inline">
          +{change.additions}
        </span>
        <span className="hidden font-mono text-[16px] text-danger xl:inline">
          -{change.deletions}
        </span>
        <Badge variant="outline" className="hidden xl:inline-flex">
          sample diff
        </Badge>
        <div className="flex-1" />
        <div className="flex items-center rounded-[8px] bg-surface-raised p-0.5">
          <button
            type="button"
            onClick={() => setView("unified")}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-[5px] px-3 font-mono text-[16px] transition-colors",
              view === "unified" ? "bg-accent/15 text-accent" : "text-subtle hover:text-text",
            )}
          >
            <Rows3 className="h-4 w-4" />
            <span className="hidden xl:inline">Unified</span>
          </button>
          <button
            type="button"
            onClick={() => setView("split")}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-[5px] px-3 font-mono text-[16px] transition-colors",
              view === "split" ? "bg-accent/15 text-accent" : "text-subtle hover:text-text",
            )}
          >
            <Columns2 className="h-4 w-4" />
            <span className="hidden xl:inline">Split</span>
          </button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          aria-label="Copy diff"
          onClick={() => {
            navigator.clipboard.writeText(diffLines.map((line) => line.text).join("\n"));
            toast({ title: "Diff copied", tone: "success" });
          }}
        >
          <Copy className="h-4 w-4" />
        </Button>
      </div>

      <div className="pd-scroll min-h-0 flex-1 bg-code">
        {view === "unified" ? (
          <div className="min-w-[620px]">
            {diffLines.map((line, index) => (
              <DiffRow key={`${line.type}-${index}`} line={line} />
            ))}
          </div>
        ) : (
          <div className="grid min-w-[760px] grid-cols-2">
            <div className="border-r border-terminal-border">
              <div className="flex h-10 items-center gap-2 border-b border-terminal-border bg-terminal-raised px-3 font-mono text-[16px] uppercase tracking-[0.12em] text-subtle">
                <ArrowUpFromLine className="h-4 w-4" />
                before
              </div>
              {diffLines.map((line, index) => (
                <DiffRow key={`old-${index}`} line={line} side="old" />
              ))}
            </div>
            <div>
              <div className="flex h-10 items-center gap-2 border-b border-terminal-border bg-terminal-raised px-3 font-mono text-[16px] uppercase tracking-[0.12em] text-subtle">
                <ArrowDownToLine className="h-4 w-4" />
                after
              </div>
              {diffLines.map((line, index) => (
                <DiffRow key={`new-${index}`} line={line} side="new" />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex h-11 shrink-0 items-center gap-2 border-t border-border bg-surface px-3">
        <Check className="h-4 w-4 text-success" />
        <span className="font-mono text-[16px] text-subtle">
          {gitChanges.length} files · +{additions} −{deletions}
        </span>
        <div className="flex-1" />
        <input
          placeholder="Commit message"
          className="h-10 w-[320px] rounded-[8px] border border-border bg-surface-raised px-3 font-mono text-[16px] text-text outline-none placeholder:text-subtle focus:border-accent/50"
        />
        <Button
          variant="primary"
          size="sm"
          onClick={() =>
            toast({
              title: "Commit preview",
              description: "Connect the Git service to enable commits.",
              tone: "info",
            })
          }
        >
          Commit {gitChanges.length} files
        </Button>
      </div>
        </div>
      </div>
    </div>
  );
}
