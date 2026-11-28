"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type AppLogLevel = "info" | "success" | "warning" | "error";

export interface AppLogEntry {
  id: string;
  time: string;
  level: AppLogLevel;
  source: string;
  message: string;
  host?: string;
}

interface LogsState {
  entries: AppLogEntry[];
  addLog: (entry: {
    level: AppLogLevel;
    source: string;
    message: string;
    host?: string;
  }) => void;
  clearLogs: () => void;
}

const MAX_ENTRIES = 1_000;

export const useLogsStore = create<LogsState>()(
  persist(
    (set) => ({
      entries: [],
      addLog: (entry) =>
        set((state) => ({
          entries: [
            {
              ...entry,
              id: `log-${Date.now().toString(36)}-${Math.random()
                .toString(36)
                .slice(2, 7)}`,
              time: new Date().toISOString(),
            },
            ...state.entries,
          ].slice(0, MAX_ENTRIES),
        })),
      clearLogs: () => set({ entries: [] }),
    }),
    {
      name: "shachi-logs",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ entries: state.entries }),
    },
  ),
);
