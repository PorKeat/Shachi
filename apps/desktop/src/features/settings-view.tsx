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
  Palette,
  RefreshCw,
  ShieldCheck,
  SquareTerminal,
  Sun,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { PageHeader } from "@/components/ui/page-header";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  useShellStore,
  type SettingsSection,
} from "@/stores/use-shell-store";
import { toast } from "@/stores/use-toast-store";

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
    <div className="flex items-center justify-between gap-6 border-b border-border py-3.5 last:border-b-0">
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
    <section className="rounded-[10px] bg-surface p-4">
      <div className="mb-2">
        <h2 className="text-[18px] font-medium text-text">{title}</h2>
        {description && <p className="mt-0.5 text-[16px] text-subtle">{description}</p>}
      </div>
      {children}
    </section>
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
            ? "border-white/10 bg-[#0e1117]"
            : "border-black/10 bg-[#f7f9fc]",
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
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [motion, setMotion] = useState(true);
  return (
    <div className="space-y-3">
      <Card title="Theme" description="Dark is the default for long remote sessions.">
        <div className="grid grid-cols-2 gap-2">
          <ThemeCard active={theme === "dark"} mode="dark" onClick={() => setTheme("dark")} />
          <ThemeCard active={theme === "light"} mode="light" onClick={() => setTheme("light")} />
        </div>
      </Card>
      <Card title="Layout" description="Control how much information fits on screen.">
        <SettingRow label="Density" description="Compact mode reduces row height across tables and lists.">
          <div className="flex rounded-[8px] bg-surface-raised p-0.5">
            {(["comfortable", "compact"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setDensity(item)}
                className={cn(
                  "h-9 rounded-[5px] px-3 text-[16px] capitalize transition-colors",
                  density === item ? "bg-accent/15 text-accent" : "text-subtle hover:text-text",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </SettingRow>
        <SettingRow label="Motion" description="Animate panels, tabs, and the command palette.">
          <Switch checked={motion} onCheckedChange={setMotion} label="Motion" />
        </SettingRow>
      </Card>
      <Card title="Accent" description="The primary accent is derived from the PenguDeck mark.">
        <div className="flex items-center gap-2">
          {["#3b82f6", "#59b6ff", "#3dd598", "#e6b05b"].map((color) => (
            <span
              key={color}
              className={cn(
                "h-8 w-8 rounded-full border-2",
                color === "#3b82f6" ? "border-white/80" : "border-transparent",
              )}
              style={{ backgroundColor: color }}
            />
          ))}
          <span className="ml-2 font-mono text-[16px] text-subtle">command blue · default</span>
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
      <Card title="Terminal" description="Applies to every local and remote shell.">
        <SettingRow label="Font size" description="Google Sans Code is bundled with the app.">
          <select
            value={fontSize}
            onChange={(event) => setFontSize(event.target.value)}
            className="h-10 rounded-[8px] border border-border bg-surface-raised px-3 font-mono text-[16px] text-text outline-none"
          >
            {["16", "18", "20", "24"].map((size) => (
              <option key={size} value={size}>{size}px</option>
            ))}
          </select>
        </SettingRow>
        <SettingRow label="Cursor" description="Block is recommended for terminal work.">
          <select
            value={cursor}
            onChange={(event) => setCursor(event.target.value)}
            className="h-10 rounded-[8px] border border-border bg-surface-raised px-3 font-mono text-[16px] text-text outline-none"
          >
            {["block", "bar", "underline"].map((style) => (
              <option key={style} value={style}>{style}</option>
            ))}
          </select>
        </SettingRow>
        <SettingRow label="Scrollback" description="Lines retained in the local buffer.">
          <select
            value={scrollback}
            onChange={(event) => setScrollback(event.target.value)}
            className="h-10 rounded-[8px] border border-border bg-surface-raised px-3 font-mono text-[16px] text-text outline-none"
          >
            {["1000", "5000", "10000", "50000"].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </SettingRow>
        <SettingRow label="Copy on select" description="Copy highlighted terminal text immediately.">
          <Switch checked={copyOnSelect} onCheckedChange={setCopyOnSelect} label="Copy on select" />
        </SettingRow>
      </Card>
      <Card title="Preview" description="The terminal preview follows the active theme.">
        <div className="rounded-[10px] bg-code p-3 font-mono text-[16px] leading-6">
          <div>
            <span className="text-terminal-success">deploy@prod-api-01</span>
            <span className="text-terminal-subtle">:~$ </span>
            <span className="text-terminal-text">pengudeck status</span>
          </div>
          <div className="text-terminal-muted">● ssh connected 18ms</div>
          <div className="text-terminal-muted">● docker 4 running</div>
          <div className="text-terminal-success">● tunnels 3 active</div>
        </div>
      </Card>
    </div>
  );
}

function SecuritySettings() {
  const [hostKeys, setHostKeys] = useState(true);
  const [readOnly, setReadOnly] = useState(true);
  const [autoLock, setAutoLock] = useState("15");
  return (
    <div className="space-y-3">
      <Card title="Access" description="The secure defaults are on by default.">
        <SettingRow label="Verify host keys" description="Never trust an unknown SSH host automatically.">
          <div className="flex items-center gap-2">
            <Badge variant="success">required</Badge>
            <Switch checked={hostKeys} onCheckedChange={setHostKeys} label="Verify host keys" />
          </div>
        </SettingRow>
        <SettingRow label="Read-only database sessions" description="New database sessions start in read-only mode.">
          <Switch checked={readOnly} onCheckedChange={setReadOnly} label="Read-only database sessions" />
        </SettingRow>
        <SettingRow label="Auto-lock" description="Clear sensitive in-memory state after inactivity.">
          <select
            value={autoLock}
            onChange={(event) => setAutoLock(event.target.value)}
            className="h-10 rounded-[8px] border border-border bg-surface-raised px-3 font-mono text-[16px] text-text outline-none"
          >
            {["5", "15", "30", "60"].map((value) => (
              <option key={value} value={value}>{value} min</option>
            ))}
          </select>
        </SettingRow>
      </Card>
      <Card title="Credential storage" description="Credentials never live in configuration files.">
        <div className="flex items-start gap-3 rounded-[10px] bg-success/5 p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <div>
            <div className="text-[16px] font-medium text-text">OS keychain / Stronghold</div>
            <div className="mt-1 text-[16px] leading-6 text-subtle">
              SSH keys and database passwords are stored outside SQLite and cleared from memory when
              sessions end.
            </div>
          </div>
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
  ["Command palette", "⌘", "K"],
  ["Toggle sidebar", "⌘", "B"],
  ["Toggle inspector", "⌘", "I"],
  ["New terminal", "⌘", "T"],
  ["Close tab", "⌘", "W"],
  ["Run query", "⌘", "↵"],
  ["Open settings", "⌘", ","],
];

function KeybindingSettings() {
  return (
    <Card title="Keybindings" description="Keyboard-first navigation is part of the PenguDeck workflow.">
      <div className="divide-y divide-border">
        {shortcuts.map(([label, modifier, key]) => (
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
      <Card title="Version" description="PenguDeck desktop preview.">
        <div className="flex items-center justify-between rounded-[10px] bg-surface-raised p-3">
          <div>
            <div className="text-[18px] font-medium text-text">0.1.0</div>
            <div className="mt-0.5 font-mono text-[16px] text-subtle">preview · macOS arm64</div>
          </div>
          <Badge variant="success">up to date</Badge>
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
  return (
    <div className="space-y-3">
      <Card title="About PenguDeck">
        <div className="flex items-center gap-3">
          <Image
            src="/pengudeck-icon.png"
            alt="PenguDeck"
            width={48}
            height={48}
            className="rounded-[10px] ring-1 ring-white/10"
          />
          <div>
            <div className="text-[18px] font-semibold tracking-[-0.02em] text-text">
              Pengu<span className="text-accent">Deck</span>
            </div>
            <div className="mt-0.5 text-[16px] text-subtle">
              The command deck for remote Linux.
            </div>
            <div className="mt-1 font-mono text-[16px] text-subtle">v0.1.0 · preview</div>
          </div>
        </div>
        <p className="mt-3 text-[16px] leading-6 text-muted">
          A unified desktop platform for SSH, files, terminals, databases, Git, Docker,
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
                onClick={() =>
                  toast({
                    title: item.label,
                    description: "This link is configured in the production build.",
                    tone: "info",
                  })
                }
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

const settingsItems: Array<{
  id: SettingsSection;
  label: string;
  icon: typeof Palette;
}> = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "terminal", label: "Terminal", icon: SquareTerminal },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "keybindings", label: "Keybindings", icon: Keyboard },
  { id: "updates", label: "Updates", icon: Download },
  { id: "about", label: "About", icon: Info },
];

const descriptions: Record<SettingsSection, string> = {
  appearance: "Theme, layout, and motion.",
  terminal: "Font, cursor, and terminal behavior.",
  security: "Host verification, credentials, and session safety.",
  keybindings: "Keyboard shortcuts for the command deck.",
  updates: "Version and release channel.",
  about: "About PenguDeck and its resources.",
};

export function SettingsView() {
  const section = useShellStore((state) => state.settingsSection);
  const setSettingsSection = useShellStore((state) => state.setSettingsSection);
  const titles: Record<SettingsSection, string> = {
    appearance: "Appearance",
    terminal: "Terminal",
    security: "Security",
    keybindings: "Keybindings",
    updates: "Updates",
    about: "About",
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Settings"
        description="Appearance, terminal, security, and app behavior."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => toast({ title: "Preferences saved", tone: "success" })}
          >
            <Check className="h-4 w-4" />
            Save
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1">
        <aside className="w-[200px] shrink-0 border-r border-border bg-sidebar/40 p-2">
          <div className="space-y-0.5">
            {settingsItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSettingsSection(item.id)}
                  className={cn(
                    "flex h-10 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[16px] transition-colors",
                    active
                      ? "bg-surface-hover text-text"
                      : "text-muted hover:bg-surface-hover/60 hover:text-text",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-text" : "text-subtle",
                    )}
                  />
                  {item.label}
                </button>
              );
            })}
          </div>
        </aside>
        <div className="pd-scroll min-w-0 flex-1 p-5">
          <div className="mx-auto max-w-[760px]">
            <h2 className="text-[20px] font-semibold tracking-[-0.01em] text-text">
              {titles[section]}
            </h2>
            <p className="mb-4 mt-1 text-[16px] text-subtle">
              {descriptions[section]}
            </p>
            {section === "appearance" && <AppearanceSettings />}
            {section === "terminal" && <TerminalSettings />}
            {section === "security" && <SecuritySettings />}
            {section === "keybindings" && <KeybindingSettings />}
            {section === "updates" && <UpdatesSettings />}
            {section === "about" && <AboutSettings />}
          </div>
        </div>
      </div>
    </div>
  );
}
