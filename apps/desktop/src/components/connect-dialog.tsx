"use client";

import {
  ChevronRight,
  LoaderCircle,
  Server,
  SquareTerminal,
  Wifi,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/status-dot";
import type { Connection } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

type Protocol = "ssh" | "mosh" | "telnet";

const protocols: Array<{
  id: Protocol;
  name: string;
  port: number;
  icon: typeof SquareTerminal;
  tone: string;
  activeTone: string;
}> = [
  {
    id: "ssh",
    name: "SSH",
    port: 22,
    icon: SquareTerminal,
    tone: "border-l-success/70",
    activeTone: "border-success/60 bg-success/[0.06]",
  },
  {
    id: "mosh",
    name: "Mosh",
    port: 22,
    icon: Wifi,
    tone: "border-l-signal/70",
    activeTone: "border-signal/60 bg-signal/[0.06]",
  },
  {
    id: "telnet",
    name: "Telnet",
    port: 23,
    icon: Server,
    tone: "border-l-[#b69cff]/70",
    activeTone: "border-[#b69cff]/60 bg-[#b69cff]/[0.06]",
  },
];

export function ConnectDialog({
  host,
  onClose,
  onConnected,
}: {
  host: Connection | null;
  onClose: () => void;
  onConnected: (host: Connection, protocol: Protocol) => void;
}) {
  const [protocol, setProtocol] = useState<Protocol>("ssh");
  const [connecting, setConnecting] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  if (!host) return null;
  const offline = host.status === "offline";
  const selected = protocols.find((item) => item.id === protocol) ?? protocols[0];

  function connect() {
    if (!host || connecting || offline) return;
    setConnecting(true);
    timer.current = window.setTimeout(() => {
      onConnected(host, protocol);
      setConnecting(false);
    }, 900);
  }

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      onMouseDown={(event) => {
        if (!connecting && event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="connect-dialog-title"
        className="w-full max-w-[540px] rounded-[12px] border border-border-strong bg-surface-raised p-6 shadow-[var(--shadow)]"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !connecting) onClose();
        }}
      >
        <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-accent/10 text-accent">
            <Server className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2
                id="connect-dialog-title"
                className="truncate text-[24px] font-semibold tracking-[-0.015em] text-text"
              >
                {host.name}
              </h2>
              <StatusDot status={host.status} pulse={host.status === "online"} />
            </div>
            <div className="mt-0.5 truncate font-mono text-[16px] text-subtle">
              {host.user}@{host.host}:{host.port}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={connecting}
            aria-label="Close connection dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-subtle transition-colors hover:bg-surface-hover hover:text-text disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <motion.span
            className="h-2.5 w-2.5 rounded-full bg-accent shadow-[0_0_10px_rgba(59,130,246,0.45)]"
            animate={connecting ? { scale: [1, 1.35, 1] } : { scale: 1 }}
            transition={{ duration: 0.9, repeat: connecting ? Infinity : 0 }}
          />
          <motion.div
            className="h-px flex-1 origin-left bg-border"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
          />
          <motion.span
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-subtle"
            animate={connecting ? { x: [0, 4, 0] } : { x: 0 }}
            transition={{ duration: 0.8, repeat: connecting ? Infinity : 0 }}
          >
            <ChevronRight className="h-4 w-4" />
          </motion.span>
        </div>

        <div className="mt-6">
          <h3 className="text-[20px] font-semibold text-text">Choose protocol</h3>
          <p className="mt-1 text-[16px] text-subtle">
            Select how PenguDeck should open this session.
          </p>
        </div>

        <div className="mt-3 space-y-2">
          {protocols.map((item) => {
            const Icon = item.icon;
            const active = protocol === item.id;
            return (
              <button
                key={item.id}
                type="button"
                autoFocus={item.id === "ssh"}
                disabled={connecting || offline}
                onClick={() => setProtocol(item.id)}
                aria-pressed={active}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[8px] border-l-2 px-4 py-3 text-left transition-all disabled:opacity-60",
                  item.tone,
                  active
                    ? item.activeTone
                    : "bg-surface hover:bg-surface-hover/60",
                )}
              >
                <Icon className={cn("h-5 w-5 shrink-0", active ? "text-text" : "text-subtle")} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-medium text-text">
                    {item.name}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[16px] text-subtle">
                    {item.id === "telnet" ? `telnet ${host.host}` : `${item.id} ${host.user}@${host.host}`}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[16px] text-subtle">
                  port: {item.port}
                </span>
              </button>
            );
          })}
        </div>

        {connecting && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-4 overflow-hidden"
          >
            <div className="rounded-[8px] bg-surface px-4 py-3">
              <div className="flex items-center gap-2 text-[16px] text-muted">
                <LoaderCircle className="h-4 w-4 animate-spin text-accent" />
                Establishing {selected.name} session…
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-hover">
                <motion.div
                  className="h-full rounded-full bg-accent"
                  initial={{ width: "8%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 0.85, ease: "easeInOut" }}
                />
              </div>
            </div>
          </motion.div>
        )}

        {offline && (
          <p className="mt-4 rounded-[8px] bg-warning/10 px-4 py-3 text-[16px] text-warning">
            This host is offline. Start it before opening a session.
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={connecting}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={connect}
            disabled={connecting || offline}
          >
            {connecting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            {connecting ? "Connecting…" : offline ? "Host offline" : "Continue"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export type ConnectProtocol = Protocol;
