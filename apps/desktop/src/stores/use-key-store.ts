"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { keyNameFromPath } from "@/lib/ssh-key";

export interface SshKeyCredential {
  id: string;
  name: string;
  path: string;
  keyType?: string;
  createdAt: string;
}

interface KeyState {
  keys: SshKeyCredential[];
  addKey: (
    name: string,
    path: string,
    keyType?: string,
  ) => SshKeyCredential;
  ensureKey: (path: string, name?: string) => SshKeyCredential;
  updateKey: (
    id: string,
    name: string,
    path: string,
    keyType?: string,
  ) => SshKeyCredential | undefined;
  removeKey: (id: string) => SshKeyCredential | undefined;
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
      addKey: (name, path, keyType) => {
        const cleanPath = path.trim();
        const existing = get().keys.find((key) => key.path === cleanPath);
        if (existing) return existing;
        const key: SshKeyCredential = {
          id: newKeyId(),
          name: name.trim() || keyNameFromPath(cleanPath),
          path: cleanPath,
          keyType: keyType?.trim() || undefined,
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
      updateKey: (id, name, path, keyType) => {
        const cleanPath = path.trim();
        let updated: SshKeyCredential | undefined;
        set((state) => ({
          keys: state.keys.map((key) => {
            if (key.id !== id) return key;
            updated = {
              ...key,
              name: name.trim() || keyNameFromPath(cleanPath),
              path: cleanPath,
              keyType: keyType?.trim() || key.keyType,
            };
            return updated;
          }),
        }));
        return updated;
      },
      removeKey: (id) => {
        const key = get().keys.find((item) => item.id === id);
        if (!key) return undefined;
        set((state) => ({
          keys: state.keys.filter((item) => item.id !== id),
        }));
        return key;
      },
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
