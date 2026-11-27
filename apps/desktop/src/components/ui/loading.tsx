import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span className="inline-flex items-center justify-center" role="status">
      <LoaderCircle
        className={cn("h-4 w-4 animate-spin text-accent", className)}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pd-skeleton rounded-[8px]", className)}
    />
  );
}

export function LoadingState({
  label,
  description,
  className,
}: {
  label: string;
  description?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[180px] flex-col items-center justify-center gap-3 p-6 text-center",
        className,
      )}
      aria-busy="true"
      aria-live="polite"
    >
      <span className="pd-icon-tile flex h-12 w-12 items-center justify-center rounded-[8px]">
        <LoaderCircle className="h-5 w-5 animate-spin text-accent" />
      </span>
      <div>
        <div className="text-[18px] font-medium text-text">{label}</div>
        {description && (
          <div className="mt-1 text-[16px] text-subtle">{description}</div>
        )}
      </div>
    </div>
  );
}

export function SkeletonRows({
  rows = 5,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex h-12 items-center gap-3 rounded-[8px] bg-surface px-3"
        >
          <Skeleton className="h-7 w-7 shrink-0 rounded-[8px]" />
          <Skeleton className="h-3 w-[28%]" />
          <Skeleton className="ml-auto h-3 w-[12%]" />
          <Skeleton className="h-3 w-[10%]" />
        </div>
      ))}
    </div>
  );
}