"use client";

import { Database } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export function DatabaseView() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title="Databases" description="Live SQL connections." />
      <EmptyState
        className="flex-1"
        icon={<Database className="h-5 w-5" />}
        title="No database connections"
        description="Database support is not connected yet."
      />
    </div>
  );
}
