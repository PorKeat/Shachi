"use client";

import {
  ArrowLeft,
  ChevronsDownUp,
  Copy,
  KeyRound,
  LoaderCircle,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  RefreshCw,
  Server,
  SplitSquareHorizontal,
  SquareTerminal,
  Trash2,
  TriangleAlert,
} from "@/components/ui/icons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  TerminalSession,
  type TerminalSessionHandle,
} from "@/components/terminal-session";
import type { Connection } from "@/lib/connections";
import { copyText } from "@/lib/clipboard";
import { isNativeBackend, testSshConnection } from "@/services/native-backend";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useConnectedHost } from "@/hooks/use-connected-host";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";

type AuthState = "checking" | "password" | "host-key" | "error" | "ready";

function authMessageFor(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function isHostKeyFailure(message: string) {
  const text = message.toLowerCase();
  return (
    text.includes("host key verification failed") ||
    text.includes("remote host identification has changed") ||
    text.includes("no matching host key")
  );
}

function isPasswordFailure(message: string) {
  const text = message.toLowerCase();
  return text.includes("password") || text.includes("keyboard-interactive");
}

function TerminalAuthGate({
  state,
  host,
  message,
  password,
  passwordError,
  busy,
  onPasswordChange,
  onSubmit,
  onRetry,
  onKnownHosts,
  onBack,
}: {
  state: Exclude<AuthState, "ready">;
  host: Connection;
  message: string;
  password: string;
  passwordError: string;
  busy: boolean;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onRetry: () => void;
  onKnownHosts: () => void;
  onBack: () => void;
}) {
  const title =
    state === "checking"
      ? "Checking authentication"
      : state === "password"
        ? "Password required"
        : state === "host-key"
          ? "Host key confirmation required"
          : "Could not authenticate";
  const description =
    state === "checking"
      ? `Verifying key access for ${host.user}@${host.host}.`
      : state === "password"
        ? `Key authentication did not succeed for ${host.user}@${host.host}. Enter the server password to continue.`
        : state === "host-key"
          ? "This host is not trusted yet. Review its key in Known Hosts before opening the terminal."
          : "Shachi could not verify access to this host.";

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center bg-code p-6">
      <div className="w-full max-w-[500px] text-center">
        <div
          className={cn(
            "pd-icon-tile mx-auto flex h-14 w-14 items-center justify-center rounded-[16px]",
            state === "error" || state === "host-key"
              ? "text-danger"
              : "text-accent",
          )}
        >
          {state === "checking" ? (
            <LoaderCircle className="h-6 w-6 animate-spin" />
          ) : state === "password" ? (
            <KeyRound className="h-6 w-6" />
          ) : state === "host-key" ? (
            <TriangleAlert className="h-6 w-6" />
          ) : (
            <Server className="h-6 w-6" />
          )}
        </div>
        <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text">
          {title}
        </h2>
        <p className="mt-1 font-mono text-[16px] text-subtle">
          {host.name} · {host.user}@{host.host}:{host.port}
        </p>
        <p className="mx-auto mt-3 max-w-[430px] text-[16px] leading-6 text-subtle">
          {description}
        </p>

        {message && state !== "checking" && state !== "password" && (
          <div
            role="alert"
            className="pd-scroll mx-auto mt-4 max-h-36 max-w-[460px] overflow-y-auto rounded-[10px] bg-surface px-4 py-3 text-left font-mono text-[16px] leading-6 break-words whitespace-pre-wrap text-muted"
          >
            {message}
          </div>
        )}

        {state === "password" && (
          <form
            onSubmit={onSubmit}
            className="mx-auto mt-5 flex max-w-[420px] flex-col gap-2 text-left"
          >
            <label
              htmlFor="terminal-password"
              className="text-[16px] font-medium text-text"
            >
              Password
            </label>
            <Input
              id="terminal-password"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="Enter server password"
              disabled={busy}
            />
            {passwordError && (
              <p role="alert" className="text-[16px] text-danger">
                {passwordError}
              </p>
            )}
            <div className="mt-2 flex items-center justify-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onBack}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={busy || password.length === 0}
              >
                {busy ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                {busy ? "Checking…" : "Connect"}
              </Button>
            </div>
          </form>
        )}

        {state === "host-key" && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onBack}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Hosts
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onRetry}
            >
              <RefreshCw className="h-4 w-4" />
              Check again
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onKnownHosts}
            >
              <KeyRound className="h-4 w-4" />
              Open Known Hosts
            </Button>
          </div>
        )}

        {state === "error" && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onBack}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Hosts
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onRetry}
            >
              Try again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function TerminalPane({
  compact = false,
  minimal = false,
  className,
}: {
  compact?: boolean;
  minimal?: boolean;
  className?: string;
}) {
  const activeConnectionId = useShellStore((state) => state.activeConnectionId);
  const setSection = useShellStore((state) => state.setSection);
  const closeHostTab = useShellStore((state) => state.closeHostTab);
  const hosts = useConnectionsStore((state) => state.hosts);
  const connectedHost = useConnectedHost();
  const connection =
    connectedHost ?? hosts.find((item) => item.id === activeConnectionId);
  const [split, setSplit] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const terminalRef = useRef<TerminalSessionHandle>(null);
  const native = isNativeBackend();
  const gated = !compact;
  const [authState, setAuthState] = useState<AuthState>(
    gated ? "checking" : "ready",
  );
  const [authMessage, setAuthMessage] = useState("");
  const [password, setPassword] = useState("");
  const [passwordDraft, setPasswordDraft] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [authAttempt, setAuthAttempt] = useState(0);
  const targetId = connection?.id;
  const targetHost = connection?.host;
  const targetPort = connection?.port;
  const targetUser = connection?.user;
  const targetIdentityFile = connection?.identityFile;
  const prompt = connection ? `${connection.user}@${connection.name}` : "local";
  const terminalInteractive =
    native && connection !== undefined && (!gated || authState === "ready");

  useEffect(() => {
    if (!gated || !native || !targetId || !targetHost || !targetPort || !targetUser) {
      return;
    }
    let cancelled = false;
    testSshConnection({
      host: targetHost,
      port: targetPort,
      user: targetUser,
      identityFile: targetIdentityFile,
      timeoutSecs: 8,
    })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setAuthState("ready");
          setAuthMessage("");
          setPassword("");
          setPasswordError("");
          return;
        }
        const message =
          result.stderr.trim() ||
          `SSH exited with code ${result.exitCode ?? "unknown"}.`;
        setAuthMessage(message);
        if (isHostKeyFailure(message)) {
          setAuthState("host-key");
        } else if (isPasswordFailure(message)) {
          setAuthState("password");
        } else {
          setAuthState("error");
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setAuthMessage(authMessageFor(error));
        setAuthState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [
    authAttempt,
    gated,
    native,
    targetHost,
    targetId,
    targetIdentityFile,
    targetPort,
    targetUser,
  ]);

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!native || !targetHost || !targetPort || !targetUser || passwordBusy) {
      return;
    }
    setPasswordBusy(true);
    setPasswordError("");
    try {
      const result = await testSshConnection({
        host: targetHost,
        port: targetPort,
        user: targetUser,
        identityFile: targetIdentityFile,
        timeoutSecs: 8,
        password: passwordDraft,
      });
      if (!result.ok) {
        setPasswordError(
          result.stderr.trim() || "Authentication failed. Try again.",
        );
        return;
      }
      setPassword(passwordDraft);
      setPasswordDraft("");
      setAuthState("ready");
    } catch (error) {
      setPasswordError(authMessageFor(error));
    } finally {
      setPasswordBusy(false);
    }
  }

  function retryAuthentication() {
    setAuthState("checking");
    setAuthMessage("");
    setPasswordError("");
    setAuthAttempt((value) => value + 1);
  }

  function copyBuffer() {
    const buffer = terminalRef.current?.copyBuffer() ?? "";
    if (!buffer.trim()) {
      toast({ title: "Terminal buffer is empty", tone: "info" });
      return;
    }
    void copyText(buffer).then((copied) =>
      toast({
        title: copied ? "Buffer copied" : "Copy failed",
        tone: copied ? "success" : "warning",
      }),
    );
  }

  return (
    <section
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-code",
        maximized
          ? "fixed inset-4 z-[70] h-auto rounded-[10px] border border-terminal-border shadow-[var(--shadow)]"
          : className,
      )}
    >
      {!minimal && (
        <div className="flex h-10 shrink-0 items-center gap-3 border-b border-terminal-border bg-terminal-raised px-3">
          <SquareTerminal className="h-4 w-4 text-terminal-accent" />
          <span className="font-mono text-[16px] text-terminal-muted">
            {prompt}
          </span>
          <span className="font-mono text-[16px] text-terminal-subtle">
            · {connection?.shell || "ssh"}
          </span>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setSplit((value) => !value)}
            aria-pressed={split}
            disabled={!connection || !native}
            className={cn(
              "rounded p-1 transition-colors hover:bg-terminal-raised hover:text-terminal-text disabled:opacity-40",
              split ? "text-terminal-accent" : "text-terminal-subtle",
            )}
            aria-label={split ? "Close split terminal" : "Split terminal"}
          >
            <SplitSquareHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={copyBuffer}
            disabled={!terminalInteractive}
            className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text disabled:opacity-40"
            aria-label="Copy terminal buffer"
          >
            <Copy className="h-4 w-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
                aria-label="More terminal actions"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={copyBuffer}>
                Copy buffer
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => terminalRef.current?.clear()}
              >
                Clear buffer
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setSplit((value) => !value)}
              >
                {split ? "Close split" : "Split terminal"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => closeHostTab("terminal")}>
                Close terminal
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type="button"
            onClick={() => setMaximized((value) => !value)}
            className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
            aria-label={maximized ? "Restore terminal" : "Maximize terminal"}
          >
            {maximized ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      )}

      {!connection || !hosts.length ? (
        <EmptyState
          className="bg-code"
          icon={<Server className="h-5 w-5" />}
          title="No host selected"
          description="Select a host to open an SSH terminal."
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSection("connections")}
            >
              Select host
            </Button>
          }
        />
      ) : !native ? (
        <EmptyState
          className="bg-code"
          icon={<SquareTerminal className="h-5 w-5" />}
          title="Desktop terminal required"
          description="Interactive SSH sessions run in the Shachi desktop app."
        />
      ) : gated && authState !== "ready" ? (
        <TerminalAuthGate
          state={authState}
          host={connection}
          message={authMessage}
          password={passwordDraft}
          passwordError={passwordError}
          busy={passwordBusy}
          onPasswordChange={(value) => {
            setPasswordDraft(value);
            setPasswordError("");
          }}
          onSubmit={submitPassword}
          onRetry={retryAuthentication}
          onKnownHosts={() => setSection("known-hosts")}
          onBack={() => setSection("connections")}
        />
      ) : split && !minimal ? (
        <div className="flex min-h-0 flex-1">
          <TerminalSession ref={terminalRef} host={connection} password={password || undefined} />
          <div className="w-px shrink-0 bg-terminal-border" />
          <TerminalSession key="split" host={connection} password={password || undefined} />
        </div>
      ) : (
        <TerminalSession ref={terminalRef} host={connection} password={password || undefined} />
      )}

      {!minimal && !compact && (
        <div className="flex h-9 shrink-0 items-center justify-between border-t border-terminal-border bg-terminal-raised px-3 font-mono text-[16px] text-terminal-subtle">
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <ChevronsDownUp className="h-4 w-4" />
              follow
            </span>
            <span className="h-3 w-px bg-terminal-border" />
            <span>UTF-8</span>
            <span>{connection?.shell || "ssh"}</span>
          </span>
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => terminalRef.current?.clear()}
              disabled={!terminalInteractive}
              aria-label="Clear terminal buffer"
              className="rounded p-0.5 transition-colors hover:text-terminal-text disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </span>
        </div>
      )}
    </section>
  );
}
