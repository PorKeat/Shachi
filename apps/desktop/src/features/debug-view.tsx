"use client";

import { Bug, FileCode2, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { toast } from "@/stores/use-toast-store";

export function DebugView() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Debugging"
        description="Debug Adapter Protocol · remote sessions · breakpoints · call stack"
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              toast({
                title: "Attach debugger",
                description: "DAP session management is planned for Phase 5.",
                tone: "info",
              })
            }
          >
            <Bug className="h-4 w-4" />
            Attach debugger
          </Button>
        }
      />

      <EmptyState
        className="flex-1"
        icon={<Bug className="h-5 w-5" />}
        title="No active debug session"
        description="Remote debugging via DAP is planned for Phase 5. The workspace is ready for breakpoints, call stack, variables, and a debug console."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                toast({
                  title: "Attach to process",
                  description: "Process discovery is part of the DAP phase.",
                  tone: "info",
                })
              }
            >
              <Terminal className="h-4 w-4" />
              Attach to process
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                toast({
                  title: "Open launch configuration",
                  description: "The launch.json editor is part of the DAP phase.",
                  tone: "info",
                })
              }
            >
              <FileCode2 className="h-4 w-4" />
              Open launch.json
            </Button>
          </>
        }
      />
    </div>
  );
}
