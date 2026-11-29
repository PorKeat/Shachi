"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OsIcon } from "@/components/ui/os-icon";
import type { Connection } from "@/lib/connections";
import { cn } from "@/lib/utils";
import { useShellStore } from "@/stores/use-shell-store";

export function HostScope({
  host,
  className,
}: {
  host: Connection;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex min-w-0 shrink-0 items-center gap-2 rounded-[8px] bg-surface px-2 py-1",
        className,
      )}
      title={`${host.name} · ${host.user}@${host.host}:${host.port}`}
    >
      <OsIcon
        distro={host.distro}
        os={host.os}
        className="h-4 w-4 shrink-0 text-signal"
      />
      <span className="max-w-[160px] truncate text-[16px] font-medium text-text">
        {host.name}
      </span>
      <span className="hidden max-w-[220px] truncate font-mono text-[16px] text-subtle xl:inline">
        {host.user}@{host.host}
      </span>
    </span>
  );
}

export function HostRequiredState({
  feature,
  icon,
}: {
  feature: string;
  icon?: ReactNode;
}) {
  const setSection = useShellStore((state) => state.setSection);
  return (
    <EmptyState
      className="flex-1"
      icon={icon}
      title="No host connected"
      description={`Connect to a host to use ${feature}.`}
      actions={
        <Button
          variant="primary"
          size="sm"
          onClick={() => setSection("connections")}
        >
          Browse hosts
        </Button>
      }
    />
  );
}
