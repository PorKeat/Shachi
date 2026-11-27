"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export function AreaChart({
  data,
  label,
  value,
  unit = "%",
  color = "var(--accent)",
  height = 150,
  className,
}: {
  data: number[];
  label: string;
  value: string;
  unit?: string;
  color?: string;
  height?: number;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const width = 600;
  const chartHeight = height;
  const padding = 10;
  const min = Math.min(...data) - 4;
  const max = Math.max(...data) + 4;
  const range = max - min || 1;
  const step = (width - padding * 2) / Math.max(1, data.length - 1);

  const points = data.map((point, index) => {
    const x = padding + index * step;
    const y =
      chartHeight -
      padding -
      ((point - min) / range) * (chartHeight - padding * 2);
    return [x, y] as const;
  });

  const line = points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${points[points.length - 1][0].toFixed(1)},${chartHeight - padding} L${points[0][0].toFixed(1)},${chartHeight - padding} Z`;

  return (
    <div className={cn("rounded-[10px] bg-surface p-4", className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[16px] uppercase tracking-[0.14em] text-subtle">
            {label}
          </div>
          <div className="mt-1 text-[24px] font-semibold tracking-[-0.03em] text-text">
            {value}
            <span className="ml-1 text-[16px] font-normal text-muted">{unit}</span>
          </div>
        </div>
        <span className="rounded-full bg-surface-raised px-2 py-0.5 font-mono text-[16px] text-muted">
          live
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${chartHeight}`}
        className="h-[120px] w-full"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`gradient-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={padding}
            x2={width - padding}
            y1={chartHeight * ratio}
            y2={chartHeight * ratio}
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeDasharray="3 5"
            className="text-text"
          />
        ))}
        <path d={area} fill={`url(#gradient-${id})`} />
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
