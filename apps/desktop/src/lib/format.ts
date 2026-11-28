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
