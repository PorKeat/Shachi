"use client";

import { create } from "zustand";
import type { Connection } from "@/lib/connections";
import {
  scanDatabases,
  type DatabaseScanResult,
} from "@/services/databases";
import { isNativeBackend } from "@/services/native-backend";

type DatabaseScanStatus = "idle" | "scanning" | "ready" | "error";

export interface HostDatabaseScan {
  target: string;
  status: DatabaseScanStatus;
  result?: DatabaseScanResult;
  error?: string;
  updatedAt?: number;
}

const SCAN_TIMEOUT_MS = 10_000;
const inFlight = new Set<string>();

function targetFor(host: Connection) {
  return `${host.user}@${host.host}:${host.port}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error("Database scan timed out. Try again."));
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function messageFor(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

interface DatabaseState {
  scans: Record<string, HostDatabaseScan>;
  scan: (host: Connection, force?: boolean) => void;
}

export const useDatabaseStore = create<DatabaseState>((set, get) => ({
  scans: {},
  scan: (host, force = false) => {
    if (!isNativeBackend()) return;
    const target = targetFor(host);
    const current = get().scans[host.id];
    if (
      !force &&
      current?.target === target &&
      (current.status === "ready" || current.status === "scanning")
    ) {
      return;
    }
    const flightKey = `${host.id}|${target}`;
    if (inFlight.has(flightKey)) return;
    inFlight.add(flightKey);

    set((state) => ({
      scans: {
        ...state.scans,
        [host.id]: {
          target,
          status: "scanning",
          result: current?.target === target ? current.result : undefined,
          updatedAt: current?.target === target ? current.updatedAt : undefined,
        },
      },
    }));

    void withTimeout(
      scanDatabases({
        host: host.host,
        port: host.port,
        user: host.user,
        identityFile: host.identityFile,
      }),
      SCAN_TIMEOUT_MS,
    )
      .then((result) => {
        if (get().scans[host.id]?.target !== target) return;
        set((state) => ({
          scans: {
            ...state.scans,
            [host.id]: {
              target,
              status: "ready",
              result,
              updatedAt: Date.now(),
            },
          },
        }));
      })
      .catch((error) => {
        if (get().scans[host.id]?.target !== target) return;
        const previous = get().scans[host.id];
        set((state) => ({
          scans: {
            ...state.scans,
            [host.id]: {
              target,
              status: "error",
              result: previous?.result,
              error: messageFor(error),
              updatedAt: previous?.updatedAt,
            },
          },
        }));
      })
      .finally(() => {
        inFlight.delete(flightKey);
      });
  },
}));
