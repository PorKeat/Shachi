"use client";

import { useConnectionsStore } from "@/stores/use-connections-store";
import { useShellStore } from "@/stores/use-shell-store";

/**
 * The host whose workspace is currently open. `activeConnectionId` is the
 * host selected in the browser; this is the host the user actually connected
 * to, so host-scoped views stay pinned to it.
 */
export function useConnectedHost() {
  const connectedHostId = useShellStore((state) => state.sftpHostId);
  return useConnectionsStore((state) =>
    state.hosts.find((host) => host.id === connectedHostId),
  );
}
