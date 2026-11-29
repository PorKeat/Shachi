"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { keyNameFromPath } from "@/lib/ssh-key";

export interface SshKeyCredential {
  id: string;
  name: string;
  path: string;
  createdAt: string;
}

interface KeyState {
  keys: SshKeyCredential[];
  addKey: (name: string, path: string) => SshKeyCredential;
  ensureKey: (path: string, name?: string) => SshKeyCredential;
  removeKey: (id: string) => void;
}

function newKeyId() {
  return `key-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export const useKeyStore = create<KeyState>()(
  persist(
    (set, get) => ({
      keys: [],
      addKey: (name, path) => {
        const cleanPath = path.trim();
        const existing = get().keys.find((key) => key.path === cleanPath);
        if (existing) return existing;
        const key: SshKeyCredential = {
          id: newKeyId(),
          name: name.trim() || keyNameFromPath(cleanPath),
          path: cleanPath,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ keys: [key, ...state.keys] }));
        return key;
      },
      ensureKey: (path, name) => {
        const cleanPath = path.trim();
        const existing = get().keys.find((key) => key.path === cleanPath);
        if (existing) return existing;
        return get().addKey(name || keyNameFromPath(cleanPath), cleanPath);
      },
      removeKey: (id) =>
        set((state) => ({
          keys: state.keys.filter((key) => key.id !== id),
        })),
    }),
    {
      name: "shachi-ssh-keys",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ keys: state.keys }),
    },
  ),
);
