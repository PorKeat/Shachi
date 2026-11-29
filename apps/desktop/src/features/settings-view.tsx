"use client";

import Image from "next/image";
import {
  BookOpen,
  Check,
  Command,
  Download,
  ExternalLink,
  Info,
  KeyRound,
  Keyboard,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from "@/components/ui/icons";
import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useAppReducedMotion } from "@/components/motion-preference";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/ui/info-tip";
import { Kbd } from "@/components/ui/kbd";
import { usePlatformShortcuts } from "@/hooks/use-platform-shortcuts";
import { PageHeader } from "@/components/ui/page-header";
import { SelectField as Select } from "@/components/ui/select-field";
import { Status } from "@/components/ui/status";
import { Surface } from "@/components/ui/surface";
import { Switch } from "@/components/ui/switch";
import { MOTION_EASE } from "@/lib/motion";
import { settingsNav } from "@/lib/settings-nav";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";
import { toast } from "@/lib/toast";

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <div className="text-[16px] font-medium text-text">{label}</div>
        {description && (
          <div className="mt-0.5 text-[16px] leading-6 text-subtle">{description}</div>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Surface className="p-4">
      <div className="mb-2">
        <h2 className="text-[18px] font-medium text-text">{title}</h2>
        {description && <p className="mt-0.5 text-[16px] text-subtle">{description}</p>}
      </div>
      {children}
    </Surface>
  );
}

function ThemeCard({
  active,
  onClick,
  mode,
}: {
  active: boolean;
  onClick: () => void;
  mode: "dark" | "light";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative overflow-hidden rounded-[10px] p-2 text-left transition-colors",
        active ? "bg-accent/5" : "hover:bg-surface-hover/60",
      )}
    >
      <div
        className={cn(
          "h-20 rounded-[8px] border p-2",
          mode === "dark"
            ? "border-white/10 bg-[var(--preview-dark-surface)]"
            : "border-black/10 bg-[var(--preview-light-surface)]",
        )}
      >
        <div className="flex gap-1">
          <span className={cn("h-2 w-8 rounded-full", mode === "dark" ? "bg-white/15" : "bg-black/10")} />
          <span className={cn("h-2 w-4 rounded-full", mode === "dark" ? "bg-white/10" : "bg-black/5")} />
        </div>
        <div className="mt-2 flex gap-1.5">
          <span className={cn("h-9 w-5 rounded-[3px]", mode === "dark" ? "bg-white/10" : "bg-black/5")} />
          <div className="flex-1 space-y-1">
            <span className={cn("block h-2 w-3/4 rounded-full", mode === "dark" ? "bg-white/15" : "bg-black/10")} />
            <span className={cn("block h-2 w-1/2 rounded-full", mode === "dark" ? "bg-white/10" : "bg-black/5")} />
            <span className="mt-1 block h-5 w-full rounded-[3px] bg-accent/30" />
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[16px] font-medium capitalize text-text">
          {mode === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          {mode}
        </span>
        {active && <Check className="h-4 w-4 text-accent" />}
      </div>
    </button>
  );
}

function AppearanceSettings() {
  const theme = useShellStore((state) => state.theme);
  const setTheme = useShellStore((state) => state.setTheme);
  const motionEnabled = useShellStore((state) => state.motionEnabled);
  const setMotionEnabled = useShellStore((state) => state.setMotionEnabled);
  return (
    <div className="space-y-3">
      <Card title="Theme" description="Dark is the default for long remote sessions.">
        <div className="grid grid-cols-2 gap-2">
          <ThemeCard active={theme === "dark"} mode="dark" onClick={() => setTheme("dark")} />
          <ThemeCard active={theme === "light"} mode="light" onClick={() => setTheme("light")} />
        </div>
      </Card>
      <Card title="Interaction" description="Motion follows your system preference when reduced motion is enabled.">
        <SettingRow label="Motion" description="Animate panels, tabs, and the command palette.">
          <Switch
            checked={motionEnabled}
            onCheckedChange={setMotionEnabled}
            label="Motion"
          />
        </SettingRow>
      </Card>
      <Card title="Accent" description="Shachi uses one fixed steel-blue accent.">
        <div className="flex items-center gap-3">
          <span className="h-9 w-9 rounded-full border-2 border-white/80 bg-accent" />
          <div>
            <div className="text-[16px] font-medium text-text">Steel blue</div>
            <div className="mt-0.5 text-[16px] text-subtle">Fixed interaction accent</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function TerminalSettings() {
  const [fontSize, setFontSize] = useState("16");
  const [cursor, setCursor] = useState("block");
  const [copyOnSelect, setCopyOnSelect] = useState(true);
  const [scrollback, setScrollback] = useState("10000");
  return (
    <div className="space-y-3">
      <Card title="Terminal" description="Preview controls for local and remote shells. These do not apply to sessions yet.">
        <SettingRow label="Font size" description="JetBrains Mono is bundled for terminal and data.">
          <Select
            value={fontSize}
            onValueChange={setFontSize}
            options={["16", "18", "20", "24"].map((size) => ({
              value: size,
              label: `${size}px`,
            }))}
            label="Font size"
            className="font-mono"
          />
        </SettingRow>
        <SettingRow label="Cursor" description="Block is recommended for terminal work.">
          <Select
            value={cursor}
            onValueChange={setCursor}
            options={["block", "bar", "underline"].map((style) => ({
              value: style,
              label: style,
            }))}
            label="Cursor style"
            className="font-mono"
          />
        </SettingRow>
        <SettingRow label="Scrollback" description="Lines retained in the local buffer.">
          <Select
            value={scrollback}
            onValueChange={setScrollback}
            options={["1000", "5000", "10000", "50000"].map((value) => ({
              value,
              label: value,
            }))}
            label="Scrollback"
            className="font-mono"
          />
        </SettingRow>
        <SettingRow label="Copy on select" description="Copy highlighted terminal text immediately.">
          <Switch checked={copyOnSelect} onCheckedChange={setCopyOnSelect} label="Copy on select" />
        </SettingRow>
      </Card>
      <Card title="Sample output" description="The terminal preview follows the active theme.">
        <div className="rounded-[10px] bg-code p-3 font-mono text-[16px] leading-6">
          <div>
            <span className="text-terminal-success">deploy@server</span>
            <span className="text-terminal-subtle">:~$ </span>
            <span className="text-terminal-text">shachi status</span>
          </div>
          <div className="text-terminal-muted">ssh connected 18ms</div>
          <div className="text-terminal-muted">docker 4 running</div>
          <div className="text-terminal-success">tunnels 3 active</div>
        </div>
      </Card>
    </div>
  );
}

function SecuritySettings() {
  return (
    <div className="space-y-3">
      <Card title="Access" description="The secure defaults are on by default.">
        <SettingRow label="Verify host keys" description="Never trust an unknown SSH host automatically.">
          <Status tone="success" label="required" />
        </SettingRow>
        <SettingRow
          label="Database access"
          description="Row editing and write queries are enabled."
        >
          <Badge variant="outline">read-write</Badge>
        </SettingRow>
      </Card>
      <Card title="Credential storage" description="Credentials never live in configuration files.">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
          <span className="text-[16px] font-medium text-text">
            OS keychain / Stronghold
          </span>
          <InfoTip label="Credential storage">
            SSH keys and database passwords are stored outside SQLite and cleared
            from memory when sessions end.
          </InfoTip>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[16px] text-subtle">
          <KeyRound className="h-4 w-4" />
          ed25519 key · agent forwarding disabled by default
        </div>
      </Card>
    </div>
  );
}

const shortcuts = [
  ["Command palette", "K"],
  ["Toggle sidebar", "B"],
  ["Toggle inspector", "I"],
  ["New terminal", "T"],
  ["Close tab", "W"],
  ["Run query", "↵"],
  ["Open settings", ","],
];

function KeybindingSettings() {
  const { modifier } = usePlatformShortcuts();
  return (
    <Card title="Keybindings" description="Keyboard-first navigation is part of the Shachi workflow.">
      <div className="divide-y divide-border">
        {shortcuts.map(([label, key]) => (
          <div key={label} className="flex items-center justify-between py-2.5">
            <span className="text-[16px] text-muted">{label}</span>
            <span className="flex items-center gap-1">
              <Kbd>{modifier}</Kbd>
              <Kbd>{key}</Kbd>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[16px] text-subtle">
        <Keyboard className="h-4 w-4" />
        Custom keybindings arrive with the settings service.
      </div>
    </Card>
  );
}

function UpdatesSettings() {
  return (
    <div className="space-y-3">
      <Card title="Version" description="Shachi desktop preview.">
        <div className="flex items-center justify-between rounded-[10px] bg-surface-raised p-3">
          <div>
            <div className="text-[18px] font-medium text-text">0.1.0</div>
            <div className="mt-0.5 font-mono text-[16px] text-subtle">preview · macOS arm64</div>
          </div>
          <Status tone="success" label="up to date" />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-[16px] text-subtle">Channel</div>
          <Badge variant="outline">stable</Badge>
        </div>
      </Card>
      <Card title="Updates" description="Signed desktop builds will be delivered by the Tauri updater.">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => toast({ title: "You're up to date", tone: "success" })}
        >
          <RefreshCw className="h-4 w-4" />
          Check for updates
        </Button>
      </Card>
    </div>
  );
}

function AboutSettings() {
  const setSettingsSection = useShellStore((state) => state.setSettingsSection);
  return (
    <div className="space-y-3">
      <Card title="About Shachi">
        <div className="flex items-center gap-3">
          <Image
            src="/shachi-orca.png"
            alt="Shachi"
            width={48}
            height={48}
            className="rounded-[10px] ring-1 ring-white/10"
          />
          <div>
            <div className="pd-wordmark text-[18px] text-text">
              Sha<span className="text-accent">chi</span>
            </div>
            <div className="mt-0.5 text-[16px] text-subtle">
              The command deck for remote Linux.
            </div>
            <div className="mt-1 font-mono text-[16px] text-subtle">v0.1.0 · preview</div>
          </div>
        </div>
        <p className="mt-3 text-[16px] leading-6 text-muted">
          A unified desktop platform for SSH, files, terminals, databases, Docker,
          Kubernetes, monitoring, and port forwarding.
        </p>
      </Card>
      <Card title="Resources">
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { label: "Documentation", icon: BookOpen },
            { label: "Keyboard shortcuts", icon: Command },
            { label: "Release notes", icon: Download },
            { label: "Licenses", icon: Info },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.label === "Keyboard shortcuts") {
                    setSettingsSection("keybindings");
                    return;
                  }
                  toast({
                    title: item.label,
                    description:
                      item.label === "Documentation"
                        ? "Guides live in docs/ inside the repository."
                        : item.label === "Release notes"
                          ? "Shachi 0.1.0 preview · November 2026."
                          : "MIT · Radix UI, shadcn/ui, Phosphor Icons, Motion, Sonner.",
                    tone: "info",
                  });
                }}
                className="flex items-center gap-2 rounded-[8px] bg-surface-raised px-2.5 py-2 text-left text-[16px] text-muted transition-colors hover:bg-surface-hover hover:text-text"
              >
                <Icon className="h-4 w-4 text-subtle" />
                <span className="flex-1">{item.label}</span>
                <ExternalLink className="h-4 w-4 text-subtle" />
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export function SettingsView() {
  const section = useShellStore((state) => state.settingsSection);
  const setSettingsSection = useShellStore(
    (state) => state.setSettingsSection,
  );
  const reduceMotion = useAppReducedMotion();
  const current = settingsNav.find((item) => item.id === section) ?? settingsNav[0];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Settings"
        description="Appearance, terminal, security, and app behavior."
        actions={<Badge variant="outline">Auto-save</Badge>}
      />
      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="Settings"
          className="pd-scroll w-[220px] shrink-0 p-3"
        >
          <div className="space-y-0.5 rounded-[12px] bg-surface/50 p-2">
            {settingsNav.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSettingsSection(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-10 w-full items-center gap-3 rounded-[8px] px-3 text-left text-[16px] transition-colors",
                    active
                      ? "bg-accent/[0.08] text-text"
                      : "text-muted hover:bg-surface-hover/60 hover:text-text",
                  )}
                >
                  {active && (
                    <span className="absolute top-1/2 left-1 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent" />
                  )}
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0",
                      active
                        ? "text-accent"
                        : "text-subtle group-hover:text-text",
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="pd-scroll min-w-0 flex-1 p-5">
          <motion.div
            key={section}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: MOTION_EASE }
            }
            className="mx-auto max-w-[860px]"
          >
            <div className="mb-4">
              <h2 className="text-[18px] font-semibold leading-6 tracking-[-0.01em] text-text">
                {current.label}
              </h2>
              <p className="mt-1 text-[16px] text-subtle">
                {current.description}
              </p>
            </div>
            {section === "appearance" && <AppearanceSettings />}
            {section === "terminal" && <TerminalSettings />}
            {section === "security" && <SecuritySettings />}
            {section === "keybindings" && <KeybindingSettings />}
            {section === "updates" && <UpdatesSettings />}
            {section === "about" && <AboutSettings />}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
