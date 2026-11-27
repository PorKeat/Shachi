"use client";

import {
  MoreHorizontal,
  ScrollText,
  SplitSquareHorizontal,
  SquareTerminal,
} from "lucide-react";
import { useState } from "react";
import { Panel, PanelGroup } from "react-resizable-panels";
import { CodePane } from "@/components/code-pane";
import { FileTree } from "@/components/file-tree";
import { LogViewer } from "@/components/log-viewer";
import { TerminalPane } from "@/components/terminal-pane";
import { Badge } from "@/components/ui/badge";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/status-dot";
import { connections } from "@/lib/mock-data";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

type BottomPanel = "terminal" | "logs";

export function WorkspaceView() {
  const section = useShellStore((state) => state.section);
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const connection = connections.find((item) => item.id === activeConnectionId);
  const [bottomPanel, setBottomPanel] = useState<BottomPanel>("terminal");

  if (section === "terminal") {
    return <TerminalPane className="h-full" minimal />;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
        <div className="flex min-w-0 items-center gap-2">
          <StatusDot
            status={connection?.status ?? "offline"}
            pulse={connection?.status === "online"}
          />
          <span className="truncate text-[16px] font-medium text-text">
            {connection?.name ?? "No host"}
          </span>
          <Badge variant="outline" className="hidden font-mono sm:inline-flex">
            {connection?.user}@{connection?.host}
          </Badge>
          {connection?.status === "degraded" && (
            <Badge variant="warning">degraded</Badge>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <div className="flex items-center rounded-[8px] bg-surface-raised p-0.5">
            <button
              type="button"
              onClick={() => setBottomPanel("terminal")}
              className={`flex h-9 items-center gap-1.5 rounded-[5px] px-3 text-[16px] transition-colors ${
                bottomPanel === "terminal"
                  ? "bg-surface-hover text-text"
                  : "text-subtle hover:text-text"
              }`}
            >
              <SquareTerminal className="h-4 w-4" />
              Terminal
            </button>
            <button
              type="button"
              onClick={() => setBottomPanel("logs")}
              className={`flex h-9 items-center gap-1.5 rounded-[5px] px-3 text-[16px] transition-colors ${
                bottomPanel === "logs"
                  ? "bg-surface-hover text-text"
                  : "text-subtle hover:text-text"
              }`}
            >
              <ScrollText className="h-4 w-4" />
              Logs
            </button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              toast({
                title: "Split editor",
                description: "Editor splitting arrives with the workspace engine.",
                tone: "info",
              })
            }
          >
            <SplitSquareHorizontal className="h-4 w-4" />
            Split
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            aria-label="More workspace actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <PanelGroup
        direction="horizontal"
        autoSaveId="pengudeck-project-horizontal"
        className="min-h-0 flex-1"
      >
        <Panel defaultSize={22} minSize={16} maxSize={34} className="min-h-0">
          <div className="h-full border-r border-border">
            <FileTree />
          </div>
        </Panel>

        <ResizeHandle />

        <Panel minSize={50} className="min-h-0">
          <PanelGroup
            direction="vertical"
            autoSaveId="pengudeck-project-vertical"
            className="h-full"
          >
            <Panel defaultSize={68} minSize={35} className="min-h-0">
              <CodePane />
            </Panel>
            <ResizeHandle direction="vertical" />
            <Panel defaultSize={32} minSize={20} className="min-h-0">
              {bottomPanel === "terminal" ? (
                <TerminalPane compact />
              ) : (
                <LogViewer compact />
              )}
            </Panel>
          </PanelGroup>
        </Panel>
      </PanelGroup>
    </div>
  );
}
