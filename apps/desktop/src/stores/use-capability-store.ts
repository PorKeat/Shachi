"use client";

import { create } from "zustand";
import type {
  DockerCapability,
  KubernetesCapability,
} from "@/lib/host-capabilities";
import type { Connection } from "@/lib/connections";
import {
  isNativeBackend,
  probeSshCapabilities,
} from "@/services/native-backend";
import { useLogsStore } from "@/stores/use-logs-store";

export type DockerProbe =
  | { status: "checking" }
  | { status: "ready"; capability: DockerCapability }
  | { status: "error"; message: string };

export type KubernetesProbe =
  | { status: "checking" }
  | { status: "ready"; capability: KubernetesCapability }
  | { status: "error"; message: string };

export interface HostCapabilityProbes {
  target: string;
  docker: DockerProbe;
  kubernetes: KubernetesProbe;
}

const inFlight = new Set<string>();

interface CapabilityState {
  probes: Record<string, HostCapabilityProbes>;
  detect: (host: Connection) => void;
}

function targetFor(host: Connection) {
  return `${host.user}@${host.host}:${host.port}`;
}

export const useCapabilityStore = create<CapabilityState>((set, get) => ({
  probes: {},
  detect: (host) => {
    const target = targetFor(host);
    const current = get().probes[host.id];
    if (current?.target === target) return;
    const flightKey = `${host.id}|${target}`;
    if (inFlight.has(flightKey)) return;

    if (!isNativeBackend()) {
      set((state) => ({
        probes: {
          ...state.probes,
          [host.id]: {
            target,
            docker: { status: "ready", capability: host.capabilities.docker },
            kubernetes: {
              status: "ready",
              capability: host.capabilities.kubernetes,
            },
          },
        },
      }));
      return;
    }

    inFlight.add(flightKey);
    set((state) => ({
      probes: {
        ...state.probes,
        [host.id]: {
          target,
          docker: { status: "checking" },
          kubernetes: { status: "checking" },
        },
      },
    }));

    void probeSshCapabilities({
      host: host.host,
      port: host.port,
      user: host.user,
      timeoutSecs: 10,
    })
      .then((result) => {
        set((state) => {
          if (state.probes[host.id]?.target !== target) return {};
          return {
            probes: {
              ...state.probes,
              [host.id]: {
                target,
                docker: { status: "ready", capability: result.docker },
                kubernetes: {
                  status: "ready",
                  capability: result.kubernetes,
                },
              },
            },
          };
        });
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        useLogsStore.getState().addLog({
          level: "warning",
          source: "probe",
          host: host.name,
          message: `Capability check failed: ${message}`,
        });
        set((state) => {
          if (state.probes[host.id]?.target !== target) return {};
          return {
            probes: {
              ...state.probes,
              [host.id]: {
                target,
                docker: { status: "error", message },
                kubernetes: { status: "error", message },
              },
            },
          };
        });
      })
      .finally(() => {
        inFlight.delete(flightKey);
      });
  },
}));
