import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  children,
  actions,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-14 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-5 flex h-[60px] w-[60px] items-center justify-center rounded-[12px] bg-surface-raised/80 text-text [&_svg]:h-5 [&_svg]:w-5">
          {icon}
        </div>
      )}
      <h2 className="text-lg font-semibold leading-6 tracking-[-0.01em] text-text">{title}</h2>
      {description && (
        <p className="mt-2 max-w-[440px] text-[16px] leading-6 text-muted">
          {description}
        </p>
      )}
      {children && <div className="mt-5 w-full max-w-[380px]">{children}</div>}
      {actions && <div className="mt-5 flex items-center gap-2">{actions}</div>}
    </div>
  );
}