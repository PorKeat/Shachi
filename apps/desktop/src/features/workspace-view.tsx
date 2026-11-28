"use client";

import {
  Copy,
  FolderSync,
  ScrollText,
  SplitSquareHorizontal,
  SquareTerminal,
} from "@/components/ui/icons";
import { useState } from "react";
import { Panel, PanelGroup } from "react-resizable-panels";
import { CodePane } from "@/components/code-pane";
import { FileTree } from "@/components/file-tree";
import { LogViewer } from "@/components/log-viewer";
import { TerminalPane } from "@/components/terminal-pane";
import { Badge } from "@/components/ui/badge";
import { PopoverMenu, PopoverMenuItem } from "@/components/ui/popover-menu";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { Button } from "@/components/ui/button";
import { Status, connectionTone } from "@/components/ui/status";

import { copyText } from "@/lib/clipboard";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";

type BottomPanel = "terminal" | "logs";

export function WorkspaceView() {
  const section = useShellStore((state) => state.section);
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const hosts = useConnectionsStore((state) => state.hosts);
  const connection = hosts.find((item) => item.id === activeConnectionId);
  const openSftp = useShellStore((state) => state.openSftp);
  const openTerminal = useShellStore((state) => state.openTerminal);
  const [bottomPanel, setBottomPanel] = useState<BottomPanel>("terminal");
  const [split, setSplit] = useState(false);
  const [selectedPath, setSelectedPath] = useState("src/app/page.tsx");

  if (section === "terminal") {
    return <TerminalPane className="h-full" minimal />;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[16px] font-medium text-text">
            {connection?.name ?? "Local workspace"}
          </span>
          {connection && (
            <>
              <Status
                tone={connectionTone(connection.status)}
                label={connection.status}
              />
              <Badge variant="outline" className="hidden font-mono sm:inline-flex">
                {connection.user}@{connection.host}
              </Badge>
            </>
          )}
          {connection?.status === "degraded" && (
            <Status tone="warning" label="degraded" />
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
            variant={split ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setSplit((value) => !value)}
            aria-pressed={split}
          >
            <SplitSquareHorizontal className="h-4 w-4" />
            {split ? "Unsplit" : "Split"}
          </Button>
          <PopoverMenu label="More workspace actions" align="end">
            <PopoverMenuItem
              icon={Copy}
              onClick={() => {
                void copyText("shachi/feat/remote-workspace").then((copied) =>
                  toast({
                    title: copied ? "Workspace path copied" : "Copy failed",
                    tone: copied ? "success" : "warning",
                  }),
                );
              }}
            >
              Copy workspace path
            </PopoverMenuItem>
            <PopoverMenuItem icon={FolderSync} onClick={() => openSftp()}>
              Open SFTP
            </PopoverMenuItem>
            <PopoverMenuItem icon={SquareTerminal} onClick={() => openTerminal()}>
              Open terminal
            </PopoverMenuItem>
          </PopoverMenu>
        </div>
      </div>

      <PanelGroup
        direction="horizontal"
        autoSaveId="shachi-project-horizontal"
        className="min-h-0 flex-1"
      >
        <Panel defaultSize={22} minSize={16} maxSize={34} className="min-h-0">
          <div className="h-full border-r border-border">
            <FileTree
              selectedPath={selectedPath}
              onSelectFile={(path) => setSelectedPath(path)}
            />
          </div>
        </Panel>

        <ResizeHandle />

        <Panel minSize={50} className="min-h-0">
          <PanelGroup
            direction="vertical"
            autoSaveId="shachi-project-vertical"
            className="h-full"
          >
            <Panel defaultSize={68} minSize={35} className="min-h-0">
              {split ? (
                <PanelGroup direction="horizontal" className="h-full">
                  <Panel defaultSize={55} minSize={30} className="min-h-0">
                    <CodePane path={selectedPath} />
                  </Panel>
                  <ResizeHandle />
                  <Panel defaultSize={45} minSize={30} className="min-h-0">
                    <CodePane path="src/lib/workspace.ts" highlightLine={12} />
                  </Panel>
                </PanelGroup>
              ) : (
                <CodePane path={selectedPath} />
              )}
            </Panel>
            <ResizeHandle direction="vertical" />
            <Panel defaultSize={32} minSize={20} className="min-h-0">
              <div key={bottomPanel} className="animate-pd-fade h-full">
                {bottomPanel === "terminal" ? (
                  <TerminalPane compact />
                ) : (
                  <LogViewer compact />
                )}
              </div>
            </Panel>
          </PanelGroup>
        </Panel>
      </PanelGroup>
    </div>
  );
}
