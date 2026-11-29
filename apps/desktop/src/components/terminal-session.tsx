"use client";

import type { Terminal as XTerm } from "@xterm/xterm";
import type { FitAddon } from "@xterm/addon-fit";
import {
  LoaderCircle,
  RotateCcw,
  SquareTerminal,
  TriangleAlert,
} from "@/components/ui/icons";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import "@xterm/xterm/css/xterm.css";
import { Button } from "@/components/ui/button";
import type { Connection } from "@/lib/connections";
import {
  closeSshSession,
  isNativeBackend,
  openSshSession,
  resizeSshSession,
  writeSshSession,
  type SshSessionDataEvent,
  type SshSessionExitEvent,
} from "@/services/native-backend";
import { cn } from "@/lib/utils";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useLogsStore } from "@/stores/use-logs-store";
import { useShellStore } from "@/stores/use-shell-store";

export interface TerminalSessionHandle {
  copyBuffer: () => string;
  clear: () => void;
  focus: () => void;
}

type SessionStatus = "connecting" | "open" | "closed" | "error";

function readCssVariable(name: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

function withAlpha(color: string, alpha: string) {
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color;
}

function readTerminalTheme() {
  const muted = readCssVariable("--terminal-subtle", "#6f7b8c");
  const text = readCssVariable("--terminal-text", "#cdd6e2");
  const danger = readCssVariable("--terminal-danger", "#f07c88");
  const success = readCssVariable("--terminal-success", "#5ad9a5");
  const warning = readCssVariable("--terminal-warning", "#e8b45f");
  const accent = readCssVariable("--terminal-accent", "#7fb0ff");
  const literal = readCssVariable("--syntax-literal", "#bb9af7");
  const signal = readCssVariable("--signal", "#59b6ff");

  return {
    background: readCssVariable("--terminal-bg", "#0e1117"),
    foreground: text,
    cursor: readCssVariable("--terminal-cursor", "#e6edf7"),
    cursorAccent: readCssVariable("--terminal-bg", "#0e1117"),
    selectionBackground: withAlpha(accent, "55"),
    selectionInactiveBackground: withAlpha(accent, "33"),
    black: muted,
    red: danger,
    green: success,
    yellow: warning,
    blue: accent,
    magenta: literal,
    cyan: signal,
    white: text,
    brightBlack: muted,
    brightRed: danger,
    brightGreen: success,
    brightYellow: warning,
    brightBlue: accent,
    brightMagenta: literal,
    brightCyan: signal,
    brightWhite: text,
  };
}

function createSessionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `session-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

function decodeBase64(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function extractSshDetail(value: string) {
  const clean = value
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, "")
    .replace(/\r/g, "");
  const patterns = [
    /Permission denied \([^)]+\)\.?/i,
    /Host key verification failed\.?/i,
    /Connection refused\.?/i,
    /Connection timed out\.?/i,
    /No route to host\.?/i,
    /Could not resolve hostname[^\n]*/i,
  ];
  return patterns
    .map((pattern) => clean.match(pattern)?.[0])
    .find((detail): detail is string => Boolean(detail));
}

function terminalHint(message: string) {
  if (/permission denied/i.test(message)) {
    return "OpenSSH rejected the available key. Check the user, key, or ssh-agent for this host.";
  }
  if (/host key verification/i.test(message)) {
    return "The host key is not trusted yet. Verify it in Known Hosts before reconnecting.";
  }
  if (/connection refused|timed out|no route/i.test(message)) {
    return "The host did not accept an SSH connection on this port.";
  }
  return "Check the host, port, and SSH credentials, then reconnect.";
}

export function TerminalSession({
  host,
  password,
  className,
  ref,
}: {
  host: Connection;
  password?: string;
  className?: string;
  ref?: Ref<TerminalSessionHandle>;
}) {
  const terminalTheme = useShellStore((state) => state.terminalTheme);
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<XTerm | null>(null);
  const [status, setStatus] = useState<SessionStatus>("connecting");
  const [message, setMessage] = useState("Connecting…");
  const [attempt, setAttempt] = useState(0);
  const native = isNativeBackend();

  useImperativeHandle(
    ref,
    () => ({
      copyBuffer() {
        const terminal = terminalRef.current;
        if (!terminal) return "";
        const selection = terminal.getSelection();
        if (selection) return selection;

        const buffer = terminal.buffer.active;
        const lines: string[] = [];
        for (let index = 0; index < buffer.length; index += 1) {
          const line = buffer.getLine(index);
          if (!line) continue;
          const text = line.translateToString(true);
          if (line.isWrapped && lines.length > 0) {
            lines[lines.length - 1] += text;
          } else {
            lines.push(text);
          }
        }
        return lines.join("\n").replace(/\s+$/, "");
      },
      clear() {
        terminalRef.current?.clear();
      },
      focus() {
        terminalRef.current?.focus();
      },
    }),
    [],
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (terminalRef.current) {
      terminalRef.current.options.theme = readTerminalTheme();
    }
  }, [terminalTheme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !native) return;

    let disposed = false;
    let opened = false;
    let exited = false;
    let terminal: XTerm | null = null;
    let fitAddon: FitAddon | null = null;
    let sessionId: string | null = null;
    let unlistenData: (() => void) | null = null;
    let unlistenExit: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let frame = 0;
    let outputTail = "";
    let writeQueue = Promise.resolve();
    const disposables: Array<{ dispose: () => void }> = [];

    const logHost = () =>
      useConnectionsStore
        .getState()
        .hosts.find((item) => item.id === host.id)?.name ?? "host";

    const sendInput = (data: string) => {
      if (!sessionId) return;
      const activeSession = sessionId;
      writeQueue = writeQueue
        .then(async () => {
          for (let offset = 0; offset < data.length; offset += 8192) {
            await writeSshSession(
              activeSession,
              data.slice(offset, offset + 8192),
            );
          }
        })
        .catch(() => undefined);
    };

    const finish = (next: SessionStatus, nextMessage: string) => {
      if (disposed) return;
      setStatus(next);
      setMessage(nextMessage);
    };

    const fit = () => {
      if (!fitAddon || !terminal) return;
      if (container.clientWidth < 2 || container.clientHeight < 2) return;
      try {
        fitAddon.fit();
      } catch {
        return;
      }
      if (opened && sessionId) {
        void resizeSshSession(sessionId, terminal.cols, terminal.rows).catch(
          () => undefined,
        );
      }
    };

    setStatus("connecting");
    setMessage(`Connecting to ${host.user}@${host.host}…`);

    void (async () => {
      const [{ Terminal }, { FitAddon }, { listen }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
        import("@tauri-apps/api/event"),
      ]);
      if (disposed) return;

      terminal = new Terminal({
        allowTransparency: false,
        cursorBlink:
          typeof window === "undefined" ||
          !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        cursorStyle: "block",
        fontFamily: readCssVariable("--font-mono", "monospace"),
        fontSize: 16,
        fontWeight: "400",
        fontWeightBold: "600",
        letterSpacing: 0,
        lineHeight: 1.2,
        macOptionIsMeta: true,
        rightClickSelectsWord: true,
        screenReaderMode: true,
        scrollback: 5000,
        theme: readTerminalTheme(),
      });
      terminalRef.current = terminal;

      fitAddon = new FitAddon();
      terminal.loadAddon(fitAddon);
      terminal.open(container);
      fit();

      disposables.push(
        terminal.onData(sendInput),
        terminal.onResize(({ cols, rows }) => {
          if (!opened || !sessionId) return;
          void resizeSshSession(sessionId, cols, rows).catch(() => undefined);
        }),
      );

      terminal.attachCustomKeyEventHandler((event) => {
        if (
          event.type === "keydown" &&
          (event.metaKey || event.ctrlKey) &&
          event.shiftKey &&
          event.key.toLowerCase() === "c"
        ) {
          const selection = terminal?.getSelection() ?? "";
          if (!selection) return true;
          void navigator.clipboard.writeText(selection).catch(() => undefined);
          return false;
        }
        return true;
      });

      sessionId = createSessionId();

      const listeners = await Promise.all([
        listen<SshSessionDataEvent>("ssh-session-data", (event) => {
          if (event.payload.sessionId !== sessionId) return;
          const bytes = decodeBase64(event.payload.data);
          terminal?.write(bytes);
          outputTail = `${outputTail}${new TextDecoder().decode(bytes)}`.slice(
            -4_000,
          );
        }),
        listen<SshSessionExitEvent>("ssh-session-exit", (event) => {
          if (event.payload.sessionId !== sessionId) return;
          exited = true;
          const wasOpen = opened;
          if (opened) {
            opened = false;
            useConnectionsStore.getState().markSessionClosed(host.id);
          }
          if (event.payload.error) {
            useLogsStore.getState().addLog({
              level: "error",
              source: "ssh",
              host: logHost(),
              message: event.payload.error,
            });
            finish("error", event.payload.error);
            return;
          }
          const code = event.payload.exitCode;
          const detail = event.payload.success ? "" : extractSshDetail(outputTail);
          const message = event.payload.success
            ? "Session ended."
            : detail
              ? detail
              : code === null
                ? "SSH session ended with an error."
                : `SSH session exited with code ${code}.`;
          if (wasOpen) {
            useLogsStore.getState().addLog({
              level: event.payload.success ? "info" : "error",
              source: "ssh",
              host: logHost(),
              message,
            });
          }
          finish(event.payload.success ? "closed" : "error", message);
        }),
      ]);

      if (disposed) {
        listeners.forEach((unlisten) => unlisten());
        terminal.dispose();
        if (terminalRef.current === terminal) terminalRef.current = null;
        return;
      }
      [unlistenData, unlistenExit] = listeners;

      resizeObserver = new ResizeObserver(() => {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(fit);
      });
      resizeObserver.observe(container);

      try {
        await openSshSession({
          sessionId,
          host: host.host,
          port: host.port,
          user: host.user,
          identityFile: host.identityFile,
          cols: terminal.cols,
          rows: terminal.rows,
          password,
        });
        if (disposed) {
          void closeSshSession(sessionId).catch(() => undefined);
          return;
        }
        if (exited) return;
        opened = true;
        useConnectionsStore.getState().markSessionOpen(host.id);
        useLogsStore.getState().addLog({
          level: "success",
          source: "ssh",
          host: logHost(),
          message: `Session opened for ${host.user}@${host.host}.`,
        });
        setStatus("open");
        setMessage("");
        terminal.focus();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        useLogsStore.getState().addLog({
          level: "error",
          source: "ssh",
          host: logHost(),
          message,
        });
        finish("error", message);
      }
    })().catch((error) => {
      finish(
        "error",
        error instanceof Error ? error.message : String(error),
      );
    });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      disposables.forEach((item) => item.dispose());
      unlistenData?.();
      unlistenExit?.();
      if (sessionId) {
        void closeSshSession(sessionId).catch(() => undefined);
      }
      if (opened) {
        useConnectionsStore.getState().markSessionClosed(host.id);
        useLogsStore.getState().addLog({
          level: "info",
          source: "ssh",
          host: logHost(),
          message: "Session closed.",
        });
      }
      terminal?.dispose();
      if (terminalRef.current === terminal) terminalRef.current = null;
    };
  }, [
    attempt,
    host.host,
    host.id,
    host.identityFile,
    host.port,
    host.user,
    native,
    password,
  ]);

  return (
    <div className={cn("relative min-h-0 flex-1 bg-code", className)}>
      <div
        ref={containerRef}
        aria-label={`SSH terminal for ${host.name}`}
        className="absolute inset-0 px-2 py-1"
      />

      {!native && (
        <TerminalState
          tone="neutral"
          title="Desktop terminal required"
          message="Interactive SSH sessions run in the Shachi desktop app."
          host={host}
        />
      )}

      {native && status === "connecting" && (
        <TerminalState
          tone="neutral"
          title={`Connecting to ${host.name}`}
          message="Opening an interactive SSH session."
          host={host}
          busy
        />
      )}

      {native && (status === "closed" || status === "error") && (
        <TerminalState
          tone={status === "error" ? "danger" : "neutral"}
          title={status === "error" ? "Connection failed" : "Session ended"}
          message={message}
          hint={status === "error" ? terminalHint(message) : undefined}
          host={host}
          action={
            <Button
              size="sm"
              variant={status === "error" ? "primary" : "secondary"}
              onClick={() => {
                setAttempt((value) => value + 1);
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Reconnect
            </Button>
          }
        />
      )}
    </div>
  );
}

function TerminalState({
  tone,
  title,
  message,
  hint,
  host,
  busy = false,
  action,
}: {
  tone: "neutral" | "danger";
  title: string;
  message?: string;
  hint?: string;
  host: Connection;
  busy?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-code p-6">
      <div className="w-full max-w-[540px] text-center">
        <div
          className={cn(
            "pd-icon-tile mx-auto flex h-14 w-14 items-center justify-center rounded-[16px]",
            tone === "danger" ? "text-danger" : "text-accent",
          )}
        >
          {busy ? (
            <LoaderCircle className="h-6 w-6 animate-spin" />
          ) : tone === "danger" ? (
            <TriangleAlert className="h-6 w-6" />
          ) : (
            <SquareTerminal className="h-6 w-6" />
          )}
        </div>
        <h2
          className={cn(
            "mt-4 text-[20px] font-semibold tracking-[-0.02em]",
            tone === "danger" ? "text-danger" : "text-text",
          )}
          role={tone === "danger" ? "alert" : "status"}
        >
          {title}
        </h2>
        <p className="mt-1 font-mono text-[16px] text-subtle">
          {host.name} · {host.user}@{host.host}:{host.port}
        </p>

        {message && (
          <div className="pd-scroll mt-4 max-h-36 overflow-y-auto rounded-[10px] bg-surface px-4 py-3 text-left font-mono text-[16px] leading-6 break-words whitespace-pre-wrap text-muted">
            {message}
          </div>
        )}

        {hint && (
          <p className="mx-auto mt-3 max-w-[430px] text-[16px] leading-6 text-subtle">
            {hint}
          </p>
        )}

        {action && <div className="mt-5 flex justify-center">{action}</div>}
      </div>
    </div>
  );
}
