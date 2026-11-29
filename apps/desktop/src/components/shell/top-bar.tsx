"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  FolderOpen,
  FolderSync,
  Keyboard,
  LogOut,
  PanelLeft,
  PanelRight,
  Plus,
  Search,
  Settings2,
  SquareTerminal,
  Table2,
  X,
} from "@/components/ui/icons";
import { useState } from "react";
import { useAppReducedMotion } from "@/components/motion-preference";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Kbd } from "@/components/ui/kbd";
import { usePlatformShortcuts } from "@/hooks/use-platform-shortcuts";
import {
  PopoverMenu,
  PopoverMenuItem,
  PopoverMenuLabel,
} from "@/components/ui/popover-menu";
import { ProjectDialogs, ProjectSwitcher } from "@/components/shell/project-controls";
import { MOTION_EASE, MOTION_SPRING } from "@/lib/motion";
import { appNotifications } from "@/lib/notifications";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore, type Section } from "@/stores/use-shell-store";

const tabs: Array<{ id: Section; label: string; icon: typeof FolderOpen }> = [
  { id: "explorer", label: "Project", icon: FolderOpen },
  { id: "sftp", label: "SFTP", icon: FolderSync },
];

export function TopBar() {
  const section = useShellStore((state) => state.section);
  const setSection = useShellStore((state) => state.setSection);
  const setCommandOpen = useShellStore((state) => state.setCommandOpen);
  const setSettingsSection = useShellStore((state) => state.setSettingsSection);
  const inspectorOpen = useShellStore((state) => state.inspectorOpen);
  const toggleInspector = useShellStore((state) => state.toggleInspector);
  const sidebarOpen = useShellStore((state) => state.sidebarOpen);
  const toggleSidebar = useShellStore((state) => state.toggleSidebar);
  const sftpTabOpen = useShellStore((state) => state.sftpTabOpen);
  const closeSftpTab = useShellStore((state) => state.closeSftpTab);
  const closeProjectTab = useShellStore((state) => state.closeProjectTab);
  const closeTerminalTab = useShellStore((state) => state.closeTerminalTab);
  const projectTabOpen = useShellStore((state) => state.projectTabOpen);
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const hosts = useConnectionsStore((state) => state.hosts);
  const activeHost = hosts.find((host) => host.id === activeConnectionId);
  const { shortcut } = usePlatformShortcuts();
  const reduceMotion = useAppReducedMotion();
  const [notifications, setNotifications] = useState(appNotifications);
  const unread = notifications.filter((notification) => !notification.read).length;
  const terminalOpen = section === "terminal";
  const focusMode =
    section === "explorer" || section === "sftp" || section === "terminal";

  return (
    <>
      <header
        data-tauri-drag-region
        className="flex h-14 shrink-0 items-center gap-2 bg-topbar px-4"
      >
        <div className="pd-window-inset shrink-0" aria-hidden="true" />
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
          <LayoutGroup id="topbar-tabs">
          <AnimatePresence initial={false}>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              const closeable = tab.id === "sftp" || tab.id === "explorer";
              if (closeable && !sftpTabOpen) return null;
              if (tab.id === "explorer" && !projectTabOpen) return null;
              return (
                <motion.div
                  key={tab.id}
                  layout
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    paddingLeft: active ? 8 : 0,
                    paddingRight: active ? 8 : 0,
                  }}
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.98 }
                  }
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.18, ease: MOTION_EASE }
                  }
                  className={cn(
                    "group relative flex h-9 items-center rounded-[10px] transition-colors",
                    tab.id === "explorer" ? "order-1" : "order-3",
                    active
                      ? "text-text"
                      : "bg-surface/60 text-muted hover:bg-surface hover:text-text",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="topbar-active-tab"
                      className="absolute inset-0 rounded-[10px] bg-surface-raised"
                      transition={
                        reduceMotion ? { duration: 0 } : MOTION_SPRING
                      }
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setSection(tab.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative z-10 flex h-full items-center gap-2 pl-3 text-[16px] font-medium",
                      closeable ? "pr-1" : "pr-3",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                  {closeable && (
                    <button
                      type="button"
                      onClick={() =>
                        tab.id === "sftp" ? closeSftpTab() : closeProjectTab()
                      }
                      aria-label={`Close ${tab.label}`}
                      className={cn(
                        "relative z-10 mr-1.5 flex h-6 w-6 items-center justify-center rounded-[6px] transition-colors hover:bg-surface-hover hover:text-text",
                        active ? "text-muted" : "text-subtle",
                      )}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {terminalOpen && (
              <motion.div
                key="terminal-tab"
                layout
                initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  paddingLeft: 8,
                  paddingRight: 8,
                }}
                exit={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                }
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.18, ease: MOTION_EASE }
                }
                className="relative order-2 flex h-9 items-center rounded-[10px] text-text"
              >
                <motion.span
                  layoutId="topbar-active-tab"
                  className="absolute inset-0 rounded-[10px] bg-surface-raised"
                  transition={reduceMotion ? { duration: 0 } : MOTION_SPRING}
                />
                <button
                  type="button"
                  onClick={() => setSection("terminal")}
                  aria-current="page"
                  className="relative z-10 flex h-full items-center gap-2 pl-3 pr-1 text-[16px] font-medium"
                >
                  <SquareTerminal className="h-4 w-4" />
                  <span className="max-w-[200px] truncate">
                    {activeHost?.name ?? "SSH Terminal"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={closeTerminalTab}
                  aria-label={`Close ${activeHost?.name ?? "SSH"} terminal`}
                  className="relative z-10 mr-1.5 flex h-6 w-6 items-center justify-center rounded-[6px] text-muted transition-colors hover:bg-surface-hover hover:text-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          </LayoutGroup>

          <motion.div
            layout
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: MOTION_EASE }
            }
            className="order-4 flex items-center"
          >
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
                SSH terminal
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
          </motion.div>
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

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-surface-hover/70 hover:text-text focus-visible:bg-surface-hover/70 data-[state=open]:bg-surface-hover data-[state=open]:text-text"
            >
              <Bell className="h-4.5 w-4.5" />
              {unread > 0 && (
                <Badge
                  variant="info"
                  className="absolute -top-1 -right-1 h-5 min-w-5 justify-center px-1 py-0 font-mono text-[16px] leading-none"
                >
                  {unread}
                </Badge>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[330px] p-1">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Notifications</span>
              <span className="font-mono text-[16px] text-subtle">
                {unread} unread
              </span>
            </DropdownMenuLabel>
            {notifications.length === 0 && (
              <DropdownMenuItem disabled className="px-3 py-2.5">
                No notifications yet
              </DropdownMenuItem>
            )}
            {notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                onSelect={() => {
                  setNotifications((current) =>
                    current.map((item) =>
                      item.id === notification.id
                        ? { ...item, read: true }
                        : item,
                    ),
                  );
                  if (notification.section) setSection(notification.section);
                }}
                className="items-start gap-2.5 px-3 py-2.5"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-text">
                      {notification.title}
                    </span>
                    <span className="shrink-0 font-mono text-[16px] text-subtle">
                      {notification.time}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[16px] leading-6 text-subtle">
                    {notification.description}
                  </span>
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() =>
                setNotifications((current) =>
                  current.map((item) => ({ ...item, read: true })),
                )
              }
              className="gap-2.5 px-3 py-2.5"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="ml-0.5 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/40 data-[state=open]:ring-2 data-[state=open]:ring-accent/40"
              aria-label="Account"
            >
              <Avatar className="h-9 w-9 ring-1 ring-accent/25">
                <AvatarFallback className="bg-accent/15 font-mono font-semibold text-accent-strong">
                  SP
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[230px]">
            <DropdownMenuLabel className="px-3 py-2.5">
              <span className="block text-[16px] font-medium text-text">
                Alex Khoo
              </span>
              <span className="mt-0.5 block font-mono text-[16px] font-normal text-subtle">
                alex@shachi.sh
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                setSettingsSection("security");
                setSection("settings");
              }}
              className="gap-2.5 px-3 py-2.5"
            >
              <Settings2 className="h-4 w-4" />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                setSettingsSection("keybindings");
                setSection("settings");
              }}
              className="gap-2.5 px-3 py-2.5"
            >
              <Keyboard className="h-4 w-4" />
              Keyboard shortcuts
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() =>
                toast({
                  title: "Signed out",
                  description: "The desktop session is locked in preview mode.",
                  tone: "info",
                })
              }
              className="gap-2.5 px-3 py-2.5"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <ProjectDialogs />
    </>
  );
}
