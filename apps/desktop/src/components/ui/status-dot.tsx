import { cn } from "@/lib/utils";

type Status = "online" | "degraded" | "offline" | "error";

const colors: Record<Status, string> = {
  online: "bg-success text-success",
  degraded: "bg-warning text-warning",
  offline: "bg-subtle text-subtle",
  error: "bg-danger text-danger",
};

export function StatusDot({
  status = "online",
  pulse = false,
  className,
}: {
  status?: Status;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block h-1.5 w-1.5 shrink-0 rounded-full shadow-[0_0_8px_currentColor]",
        colors[status],
        pulse && "animate-pd-pulse",
        className,
      )}
    />
  );
}
