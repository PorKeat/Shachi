const TRAFFIC_UNITS = {
  B: 1,
  KB: 1024,
  MB: 1024 ** 2,
  GB: 1024 ** 3,
} as const;

type TrafficUnit = keyof typeof TRAFFIC_UNITS;

function parseTraffic(value: string) {
  const [amount, unit] = value.trim().split(/\s+/);
  const bytes = Number(amount) * (TRAFFIC_UNITS[unit as TrafficUnit] ?? 1);
  return Number.isFinite(bytes) ? bytes : 0;
}

export function sumTrafficLabels(labels: string[]) {
  const total = labels.reduce((sum, label) => sum + parseTraffic(label), 0);
  if (total >= TRAFFIC_UNITS.GB) return `${(total / TRAFFIC_UNITS.GB).toFixed(1)} GB`;
  if (total >= TRAFFIC_UNITS.MB) return `${(total / TRAFFIC_UNITS.MB).toFixed(1)} MB`;
  if (total >= TRAFFIC_UNITS.KB) return `${Math.round(total / TRAFFIC_UNITS.KB)} KB`;
  return `${total} B`;
}

export function formatLastUsed(value: string) {
  if (!value || value === "never") return "never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

const BYTE_UNITS = [
  { size: 1024 ** 4, suffix: "TB" },
  { size: 1024 ** 3, suffix: "GB" },
  { size: 1024 ** 2, suffix: "MB" },
  { size: 1024, suffix: "KB" },
] as const;

export function formatBytes(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  for (const unit of BYTE_UNITS) {
    if (value >= unit.size) {
      const amount = value / unit.size;
      const decimals = unit.suffix === "KB" ? 0 : 1;
      return `${amount.toFixed(decimals)} ${unit.suffix}`;
    }
  }
  return `${Math.round(value)} B`;
}

export function formatRate(value: number) {
  return `${formatBytes(value)}/s`;
}

export function formatUptime(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  if (total < 60) return "<1m";
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
