import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StatusTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "accent";

export type ConnectionStatus = "online" | "degraded" | "offline" | "error";

const variants = {
  success: "success",
  warning: "warning",
  danger: "danger",
  info: "info",
  neutral: "outline",
  accent: "info",
} as const;

const connectionTones: Record<ConnectionStatus, StatusTone> = {
  online: "success",
  degraded: "warning",
  offline: "neutral",
  error: "danger",
};

export function connectionTone(status: ConnectionStatus): StatusTone {
  return connectionTones[status];
}

export function Status({
  tone = "neutral",
  label,
  className,
}: {
  tone?: StatusTone;
  label: string;
  className?: string;
}) {
  return (
    <Badge
      variant={variants[tone]}
      className={cn("font-medium", className)}
    >
      {label}
    </Badge>
  );
}
