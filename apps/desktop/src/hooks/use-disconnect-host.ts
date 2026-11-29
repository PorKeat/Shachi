"use client";

import { useCallback } from "react";
import type { Connection } from "@/lib/connections";
import { toast } from "@/lib/toast";
import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";
import { useWorkspaceFileStore } from "@/stores/use-workspace-file-store";

/** Closes the active workspace and returns to the host browser. */
export function useDisconnectHost() {
  const disconnectRemote = useShellStore((state) => state.disconnectRemote);
  const clearFile = useWorkspaceFileStore((state) => state.clear);

  return useCallback(
    (host?: Connection) => {
      if (host) {
        const current = useConnectionsStore
          .getState()
          .hosts.find((item) => item.id === host.id);
        if (current) {
          useConnectionsStore
            .getState()
            .updateHost({ ...current, status: "offline" });
        }
      }
      clearFile();
      disconnectRemote();
      toast({
        title: "Disconnected",
        description: host ? `Closed the session on ${host.name}.` : undefined,
        tone: "info",
      });
    },
    [clearFile, disconnectRemote],
  );
}
