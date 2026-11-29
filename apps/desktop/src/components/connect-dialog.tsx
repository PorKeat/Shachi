"use client";

import {
  CheckCircle2,
  ChevronRight,
  LoaderCircle,
  Server,
  ShieldCheck,
  SquareTerminal,
  Wifi,
  X,
} from "@/components/ui/icons";
import { motion } from "motion/react";
import { useAppReducedMotion } from "@/components/motion-preference";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Status, connectionTone } from "@/components/ui/status";
import {
  isNativeBackend,
  testSshConnection,
  type SshTestResult,
} from "@/services/native-backend";
import type { Connection } from "@/lib/connections";
import { useLogsStore } from "@/stores/use-logs-store";
import { cn } from "@/lib/utils";

type Protocol = "ssh" | "mosh" | "telnet";

const protocols: Array<{
  id: Protocol;
  name: string;
  port: number;
  icon: typeof SquareTerminal;
}> = [
  { id: "ssh", name: "SSH", port: 22, icon: SquareTerminal },
  { id: "mosh", name: "Mosh", port: 22, icon: Wifi },
  { id: "telnet", name: "Telnet", port: 23, icon: Server },
];

export function ConnectDialog({
  host,
  onClose,
  onConnected,
  actionLabel = "Open terminal",
}: {
  host: Connection | null;
  onClose: () => void;
  onConnected: (host: Connection, protocol: Protocol) => void;
  actionLabel?: string;
}) {
  const [protocol, setProtocol] = useState<Protocol>("ssh");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState<SshTestResult | null>(null);
  const reduceMotion = useAppReducedMotion();
  const native = isNativeBackend();

  if (!host) return null;
  const selected = protocols.find((item) => item.id === protocol) ?? protocols[0];

  async function verify() {
    if (!host || verifying) return;
    setError("");
    setVerified(null);
    setVerifying(true);

    try {
      const result = await testSshConnection({
        host: host.host,
        port: host.port,
        user: host.user,
        identityFile: host.identityFile,
        timeoutSecs: 8,
      });
      setVerifying(false);
      if (!result.ok) {
        const message =
          result.stderr.trim() ||
          `SSH exited with code ${result.exitCode ?? "unknown"}.`;
        useLogsStore.getState().addLog({
          level: "error",
          source: "ssh",
          host: host.name,
          message: `Connection check failed: ${message}`,
        });
        setError(message);
        return;
      }
      useLogsStore.getState().addLog({
        level: "success",
        source: "ssh",
        host: host.name,
        message: `Connection check passed in ${result.durationMs} ms.`,
      });
      setVerified(result);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught);
      useLogsStore.getState().addLog({
        level: "error",
        source: "ssh",
        host: host.name,
        message: `Connection check failed: ${message}`,
      });
      setVerifying(false);
      setError(message);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !verifying) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-w-[540px] p-6"
        onEscapeKeyDown={(event) => {
          if (verifying) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (verifying) event.preventDefault();
        }}
      >
        <div className="flex items-start gap-3">
          <div className="pd-icon-tile flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border-accent/30 text-accent">
            <Server className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <DialogTitle className="truncate">{host.name}</DialogTitle>
              <Status tone={connectionTone(host.status)} label={host.status} />
            </div>
            <DialogDescription className="mt-0.5 truncate font-mono text-[16px] text-subtle">
              {host.user}@{host.host}:{host.port}
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={verifying}
            aria-label="Close connection dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover focus-visible:text-text disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <motion.div
            className="h-px flex-1 origin-left bg-border"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: reduceMotion ? 0 : 0.5,
              delay: reduceMotion ? 0 : 0.08,
            }}
          />
          <motion.span
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-subtle"
            animate={verifying && !reduceMotion ? { x: [0, 4, 0] } : { x: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.8,
              repeat: verifying && !reduceMotion ? Infinity : 0,
            }}
          >
            <ChevronRight className="h-4 w-4" />
          </motion.span>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-semibold leading-6 text-text">
            Choose protocol
          </h3>
          <p className="mt-1 text-[16px] text-subtle">
            Interactive sessions open in a local terminal emulator.
          </p>
        </div>

        <div className="mt-3 space-y-2">
          {protocols.map((item) => {
            const Icon = item.icon;
            const active = protocol === item.id;
            const unsupported = item.id !== "ssh";
            return (
              <button
                key={item.id}
                type="button"
                autoFocus={item.id === "ssh"}
                disabled={verifying || unsupported}
                title={unsupported ? "Only SSH is supported" : undefined}
                onClick={() => {
                  setProtocol(item.id);
                  setError("");
                  setVerified(null);
                }}
                aria-pressed={active}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[8px] border-l-2 border-transparent px-4 py-3 text-left transition-colors outline-none focus-visible:border-accent focus-visible:bg-surface-hover/60 disabled:opacity-60",
                  active
                    ? "border-accent bg-accent/5"
                    : "bg-surface hover:bg-surface-hover/60",
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 shrink-0",
                    active ? "text-text" : "text-subtle",
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-medium text-text">
                    {item.name}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[16px] text-subtle">
                    {item.id === "telnet"
                      ? `telnet ${host.host}`
                      : `${item.id} ${host.user}@${host.host}`}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[16px] text-subtle">
                  {unsupported ? "not supported" : `port: ${item.port}`}
                </span>
              </button>
            );
          })}
        </div>

        {verifying && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
            role="status"
            aria-live="polite"
            className="mt-4 overflow-hidden"
          >
            <div className="rounded-[8px] bg-surface px-4 py-3">
              <div className="flex items-center gap-2 text-[16px] text-muted">
                <LoaderCircle className="h-4 w-4 animate-spin text-accent" />
                Verifying SSH access…
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-hover">
                <motion.div
                  className="h-full rounded-full bg-accent"
                  initial={{ width: "8%" }}
                  animate={{ width: "100%" }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.85,
                    ease: "easeInOut",
                  }}
                />
              </div>
            </div>
          </motion.div>
        )}

        {error && (
          <div className="mt-4 rounded-[8px] bg-danger/10 px-4 py-3">
            <p
              role="alert"
              className="whitespace-pre-wrap font-mono text-[16px] leading-6 text-danger"
            >
              {error}
            </p>
            <p className="mt-2 text-[16px] leading-6 text-subtle">
              Verification uses batch mode with keys or the SSH agent. If the
              host requires a password, Shachi asks before opening the terminal.
            </p>
          </div>
        )}

        {verified && (
          <div className="mt-4 flex items-start gap-3 rounded-[8px] bg-success/5 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-medium text-text">
                  SSH verified
                </span>
                <Status tone="success" label={`${verified.durationMs} ms`} />
              </div>
              <p className="mt-1 text-[16px] leading-6 text-subtle">
                Authentication succeeded. The terminal opens with the same
                account.
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={verifying}
          >
            Cancel
          </Button>
          {native && (
            <Button
              variant="secondary"
              size="sm"
              onClick={verify}
              disabled={verifying}
            >
              {verifying ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              {verifying ? "Verifying…" : "Verify access"}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => onConnected(host, selected.id)}
            disabled={verifying}
          >
            <SquareTerminal className="h-4 w-4" />
            {actionLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export type ConnectProtocol = Protocol;
