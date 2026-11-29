import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  context,
  actions,
  className,
}: {
  title: string;
  description?: string;
  context?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 px-5 py-2.5",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="truncate text-lg font-semibold leading-6 tracking-[-0.02em] text-text">
          {title}
        </h1>
        {context}
        {description && (
          <p className="hidden min-w-0 truncate text-[16px] text-subtle xl:block">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
