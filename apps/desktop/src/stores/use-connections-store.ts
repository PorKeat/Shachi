"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Connection } from "@/lib/connections";

interface ConnectionsState {
  hosts: Connection[];
  folders: string[];
  sessionCounts: Record<string, number>;
  createHost: (host: Connection) => void;
  updateHost: (host: Connection) => void;
  replaceIdentityFile: (previous: string, next: string | null) => void;
  addHosts: (hosts: Connection[]) => void;
  moveHost: (id: string, folder: string) => void;
  createFolder: (name: string) => void;
  renameFolder: (previous: string, name: string) => void;
  deleteFolder: (folder: string) => void;
  markSessionOpen: (hostId: string) => void;
  markSessionClosed: (hostId: string) => void;
}

function offlineHost(host: Connection): Connection {
  return {
    ...host,
    status: "offline",
    latency: 0,
    uptime: "",
    cpu: 0,
    memory: 0,
    disk: 0,
  };
}

export const useConnectionsStore = create<ConnectionsState>()(
  persist(
    (set) => ({
      hosts: [],
      folders: [],
      sessionCounts: {},
      createHost: (host) =>
        set((state) => ({
          hosts: [host, ...state.hosts],
          folders: state.folders.includes(host.group)
            ? state.folders
            : [...state.folders, host.group],
        })),
      updateHost: (host) =>
        set((state) => ({
          hosts: state.hosts.map((item) =>
            item.id === host.id ? host : item,
          ),
          folders: state.folders.includes(host.group)
            ? state.folders
            : [...state.folders, host.group],
        })),
      replaceIdentityFile: (previous, next) =>
        set((state) => ({
          hosts: state.hosts.map((host) => {
            if (host.identityFile !== previous) return host;
            const updated = { ...host, configPinned: true };
            if (next) {
              updated.identityFile = next;
            } else {
              delete updated.identityFile;
            }
            return updated;
          }),
        })),
      addHosts: (hosts) =>
        set((state) => ({
          hosts: [...state.hosts, ...hosts],
          folders: state.folders.includes("Imported")
            ? state.folders
            : [...state.folders, "Imported"],
        })),
      moveHost: (id, folder) =>
        set((state) => ({
          hosts: state.hosts.map((host) =>
            host.id === id ? { ...host, group: folder } : host,
          ),
        })),
      createFolder: (name) =>
        set((state) => ({
          folders: state.folders.includes(name)
            ? state.folders
            : [...state.folders, name],
        })),
      renameFolder: (previous, name) =>
        set((state) => ({
          folders: state.folders.map((folder) =>
            folder === previous ? name : folder,
          ),
          hosts: state.hosts.map((host) =>
            host.group === previous ? { ...host, group: name } : host,
          ),
        })),
      deleteFolder: (folder) =>
        set((state) => ({
          folders: state.folders.filter((item) => item !== folder),
        })),
      markSessionOpen: (hostId) =>
        set((state) => ({
          sessionCounts: {
            ...state.sessionCounts,
            [hostId]: (state.sessionCounts[hostId] ?? 0) + 1,
          },
          hosts: state.hosts.map((host) =>
            host.id === hostId
              ? { ...host, status: "online", lastUsed: new Date().toISOString() }
              : host,
          ),
        })),
      markSessionClosed: (hostId) =>
        set((state) => {
          const remaining = Math.max(
            0,
            (state.sessionCounts[hostId] ?? 0) - 1,
          );
          const sessionCounts = { ...state.sessionCounts };
          if (remaining === 0) {
            delete sessionCounts[hostId];
          } else {
            sessionCounts[hostId] = remaining;
          }
          return {
            sessionCounts,
            hosts: state.hosts.map((host) =>
              host.id === hostId && remaining === 0
                ? { ...host, status: "offline" }
                : host,
            ),
          };
        }),
    }),
    {
      name: "shachi-connections",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        hosts: state.hosts.map(offlineHost),
        folders: state.folders,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<ConnectionsState>;
        return {
          ...current,
          ...saved,
          hosts: (saved.hosts ?? []).map(offlineHost),
          folders: saved.folders ?? [],
          sessionCounts: {},
        };
      },
    },
  ),
);
