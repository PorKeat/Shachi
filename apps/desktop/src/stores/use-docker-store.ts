"use client";

import { create } from "zustand";
import type { Connection } from "@/lib/connections";
import { isNativeBackend } from "@/services/native-backend";
import {
  fetchDockerSnapshot,
  type DockerSnapshot,
} from "@/services/docker";

interface DockerHostState {
  status: "loading" | "ready" | "error";
  snapshot?: DockerSnapshot;
  error?: string;
  updatedAt?: number;
}

interface DockerState {
  hosts: Record<string, DockerHostState>;
  load: (host: Connection, force?: boolean) => Promise<void>;
}

const CACHE_MS = 15_000;
const inFlight = new Map<string, Promise<void>>();

export const useDockerStore = create<DockerState>()((set, get) => ({
  hosts: {},
  load: (host, force = false) => {
    if (!isNativeBackend()) return Promise.resolve();
    const existing = get().hosts[host.id];
    if (
      !force &&
      existing?.status === "ready" &&
      Date.now() - (existing.updatedAt ?? 0) < CACHE_MS
    ) {
      return Promise.resolve();
    }
    const running = inFlight.get(host.id);
    if (running && !force) return running;

    set((state) => ({
      hosts: {
        ...state.hosts,
        [host.id]: {
          ...existing,
          status: "loading",
          error: undefined,
        },
      },
    }));

    const request = fetchDockerSnapshot({
      host: host.host,
      port: host.port,
      user: host.user,
      identityFile: host.identityFile,
    })
      .then((snapshot) => {
        set((state) => ({
          hosts: {
            ...state.hosts,
            [host.id]: {
              status: "ready",
              snapshot,
              updatedAt: Date.now(),
            },
          },
        }));
      })
      .catch((caught: unknown) => {
        set((state) => ({
          hosts: {
            ...state.hosts,
            [host.id]: {
              status: "error",
              snapshot: existing?.snapshot,
              error: caught instanceof Error ? caught.message : String(caught),
              updatedAt: existing?.updatedAt,
            },
          },
        }));
      })
      .finally(() => {
        inFlight.delete(host.id);
      });

    inFlight.set(host.id, request);
    return request;
  },
}));
