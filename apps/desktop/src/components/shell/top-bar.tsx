"use client";

import {
  ArrowLeft,
  Bell,
  FolderGit2,
  FolderSync,
  PanelLeft,
  PanelRight,
  Plus,
  Search,
  SquareTerminal,
  Table2,
  X,
} from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { usePlatformShortcuts } from "@/hooks/use-platform-shortcuts";
import {
  PopoverMenu,
  PopoverMenuItem,
  PopoverMenuLabel,
} from "@/components/ui/popover-menu";
import { ProjectDialogs, ProjectSwitcher } from "@/components/shell/project-controls";
import { cn } from "@/lib/utils";
import { useShellStore, type Section } from "@/stores/use-shell-store";

const tabs: Array<{ id: Section; label: string; icon: typeof FolderGit2 }> = [
  { id: "explorer", label: "Project", icon: FolderGit2 },
  { id: "sftp", label: "SFTP", icon: FolderSync },
];

export function TopBar() {
  const section = useShellStore((state) => state.section);
  const setSection = useShellStore((state) => state.setSection);
  const setCommandOpen = useShellStore((state) => state.setCommandOpen);
  const inspectorOpen = useShellStore((state) => state.inspectorOpen);
  const toggleInspector = useShellStore((state) => state.toggleInspector);
  const sidebarOpen = useShellStore((state) => state.sidebarOpen);
  const toggleSidebar = useShellStore((state) => state.toggleSidebar);
  const sftpTabOpen = useShellStore((state) => state.sftpTabOpen);
  const closeSftpTab = useShellStore((state) => state.closeSftpTab);
  const projectTabOpen = useShellStore((state) => state.projectTabOpen);
  const { shortcut } = usePlatformShortcuts();
  const terminalOpen = section === "terminal";
  const focusMode =
    section === "explorer" || section === "sftp" || section === "terminal";

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-topbar px-4">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] transition-colors hover:bg-surface-hover/70 hover:text-text",
            sidebarOpen ? "text-subtle" : "text-accent",
          )}
        >
          <PanelLeft className="h-4.5 w-4.5" />
        </button>

        {focusMode && (
          <button
            type="button"
            onClick={() => setSection("connections")}
            aria-label="Back to Hosts"
            title="Back to Hosts"
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 text-muted transition-colors hover:bg-surface-hover/70 hover:text-text"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
            <span className="hidden text-[16px] xl:inline">Hosts</span>
          </button>
        )}

        <ProjectSwitcher />

        <div className="mx-1 h-6 w-px bg-border" />

        <div className="flex shrink-0 items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            const closeable = tab.id === "sftp";
            if (closeable && !sftpTabOpen) return null;
            if (tab.id === "explorer" && !projectTabOpen) return null;
            return (
              <div
                key={tab.id}
                className={cn(
                  "group flex h-9 items-center rounded-[10px] transition-colors",
                  active
                    ? "bg-surface-raised text-text"
                    : "bg-surface/60 text-muted hover:bg-surface hover:text-text",
                )}
              >
                <button
                  type="button"
                  onClick={() => setSection(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-full items-center gap-2 pl-3 text-[16px] font-medium",
                    closeable ? "pr-1" : "pr-3",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
                {closeable && (
                  <button
                    type="button"
                    onClick={closeSftpTab}
                    aria-label={`Close ${tab.label}`}
                    className={cn(
                      "mr-1.5 flex h-6 w-6 items-center justify-center rounded-[6px] transition-colors hover:bg-surface-hover hover:text-text",
                      active ? "text-muted" : "text-subtle",
                    )}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}

          {terminalOpen && (
            <div className="flex h-9 items-center rounded-[10px] bg-surface-raised text-text">
              <button
                type="button"
                onClick={() => setSection("terminal")}
                aria-current="page"
                className="flex h-full items-center gap-2 pl-3 pr-1 text-[16px] font-medium"
              >
                <SquareTerminal className="h-4 w-4" />
                Local Terminal
              </button>
              <button
                type="button"
                onClick={() => setSection("explorer")}
                aria-label="Close Local Terminal"
                className="mr-1.5 flex h-6 w-6 items-center justify-center rounded-[6px] text-muted transition-colors hover:bg-surface-hover hover:text-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="mx-1 h-6 w-px bg-border-strong" />

          <PopoverMenu
            label="New tab"
            icon={Plus}
            triggerLabel="New Tab"
            align="end"
            buttonClassName="h-9 justify-start gap-2 rounded-[10px] bg-surface/60 px-3.5 font-medium text-muted hover:bg-surface hover:text-text"
          >
            <PopoverMenuLabel>New tab</PopoverMenuLabel>
            <PopoverMenuItem
              icon={SquareTerminal}
              onClick={() => setSection("terminal")}
            >
              Local terminal
            </PopoverMenuItem>
            <PopoverMenuItem
              icon={FolderSync}
              onClick={() => setSection("sftp")}
            >
              SFTP workspace
            </PopoverMenuItem>
            <PopoverMenuItem
              icon={Table2}
              onClick={() => setSection("databases")}
            >
              Query workspace
            </PopoverMenuItem>
          </PopoverMenu>
        </div>

        <div className="flex-1" data-tauri-drag-region />

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label="Search or run a command"
          title={`Search or run a command (${shortcut("K")})`}
          aria-keyshortcuts="Meta+K Control+K"
          className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-border bg-surface/60 px-2.5 text-muted transition-colors hover:border-border-strong hover:bg-surface hover:text-text xl:w-[250px] xl:justify-start xl:px-3"
        >
          <Search className="h-4 w-4 shrink-0 text-subtle transition-colors group-hover:text-text" />
          <span className="hidden min-w-0 flex-1 truncate text-left text-[16px] xl:inline">
            Search anything…
          </span>
          <Kbd className="hidden shrink-0 xl:inline-flex">{shortcut("K")}</Kbd>
        </button>

        {section !== "settings" && (
          <button
            type="button"
            onClick={toggleInspector}
            aria-label={inspectorOpen ? "Hide details panel" : "Show details panel"}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-[8px] transition-colors hover:bg-surface-hover/70 hover:text-text",
              inspectorOpen ? "text-accent" : "text-muted",
            )}
          >
            <PanelRight className="h-4.5 w-4.5" />
          </button>
        )}

        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-surface-hover/70 hover:text-text"
        >
          <Bell className="h-4.5 w-4.5" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
        </button>

        <button
          type="button"
          className="ml-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-[16px] font-semibold text-accent ring-1 ring-accent/25"
          aria-label="Account"
        >
          SP
        </button>
      </header>
      <ProjectDialogs />
    </>
  );
}
