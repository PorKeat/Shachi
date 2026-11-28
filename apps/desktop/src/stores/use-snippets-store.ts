"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface TerminalSnippet {
  id: string;
  label: string;
  command: string;
}

interface SnippetsState {
  snippets: TerminalSnippet[];
  addSnippet: (input: { label: string; command: string }) => void;
  removeSnippet: (id: string) => void;
}

export const useSnippetsStore = create<SnippetsState>()(
  persist(
    (set) => ({
      snippets: [],
      addSnippet: ({ label, command }) =>
        set((state) => ({
          snippets: [
            {
              id: `snippet-${Date.now().toString(36)}-${Math.random()
                .toString(36)
                .slice(2, 7)}`,
              label: label.trim() || command.trim(),
              command: command.trim(),
            },
            ...state.snippets,
          ],
        })),
      removeSnippet: (id) =>
        set((state) => ({
          snippets: state.snippets.filter((snippet) => snippet.id !== id),
        })),
    }),
    {
      name: "shachi-snippets",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ snippets: state.snippets }),
    },
  ),
);
