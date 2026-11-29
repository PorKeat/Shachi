"use client";

import { create } from "zustand";
import {
  readRemoteFile,
  type RemoteTarget,
} from "@/services/remote-files";

interface WorkspaceFileState {
  hostId: string;
  path: string;
  content: string;
  loading: boolean;
  error: string;
  openFile: (target: RemoteTarget, hostId: string, path: string) => Promise<void>;
  clear: () => void;
}

export const useWorkspaceFileStore = create<WorkspaceFileState>((set) => ({
  hostId: "",
  path: "",
  content: "",
  loading: false,
  error: "",
  openFile: async (target, hostId, path) => {
    set({ hostId, path, content: "", loading: true, error: "" });
    try {
      const result = await readRemoteFile(target, path);
      set({
        path: result.path,
        content: result.content,
        loading: false,
        error: "",
      });
    } catch (caught) {
      set({
        loading: false,
        error: caught instanceof Error ? caught.message : String(caught),
      });
    }
  },
  clear: () => set({ hostId: "", path: "", content: "", loading: false, error: "" }),
}));
