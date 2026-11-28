export interface FileNode {
  name: string;
  type: "file" | "folder";
  status?: "modified" | "added" | "deleted" | "untracked";
  children?: FileNode[];
}

export const fileTree: FileNode = {
  name: "shachi",
  type: "folder",
  children: [
    {
      name: "src",
      type: "folder",
      children: [
        {
          name: "app",
          type: "folder",
          children: [
            { name: "layout.tsx", type: "file" },
            { name: "page.tsx", type: "file", status: "modified" },
            { name: "globals.css", type: "file" },
          ],
        },
        {
          name: "components",
          type: "folder",
          children: [
            {
              name: "shell",
              type: "folder",
              children: [
                { name: "app-shell.tsx", type: "file", status: "added" },
                { name: "title-bar.tsx", type: "file" },
                { name: "command-palette.tsx", type: "file" },
              ],
            },
            { name: "terminal.tsx", type: "file" },
          ],
        },
        {
          name: "features",
          type: "folder",
          children: [
            { name: "connections-view.tsx", type: "file" },
            { name: "workspace-view.tsx", type: "file" },
            { name: "database-view.tsx", type: "file" },
          ],
        },
        { name: "stores", type: "folder", children: [] },
      ],
    },
    { name: "package.json", type: "file" },
    { name: "README.md", type: "file" },
    { name: "tsconfig.json", type: "file" },
  ],
};

export const codeLines = [
  '"use client";',
  "",
  'import { useShellStore } from "@/stores/use-shell-store";',
  'import { CommandPalette } from "@/components/shell/command-palette";',
  "",
  "export function AppShell() {",
  "  const section = useShellStore((state) => state.section);",
  "",
  "  return (",
  '    <main className="flex h-dvh flex-col bg-bg text-text">',
  "      <TitleBar />",
  "      <Workspace section={section} />",
  "      <CommandPalette />",
  "    </main>",
  "  );",
  "}",
];

export type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

export interface LogLine {
  time: string;
  level: LogLevel;
  source: string;
  message: string;
}

export const logLines: LogLine[] = [
  { time: "09:42:18.114", level: "INFO", source: "api", message: "GET /v1/health 200 4ms" },
  { time: "09:42:18.982", level: "INFO", source: "api", message: "POST /v1/sessions 201 38ms" },
  { time: "09:42:21.403", level: "DEBUG", source: "auth", message: "token refreshed for user 8f2a" },
  { time: "09:42:25.881", level: "WARN", source: "worker", message: "job 4c9 delayed by 1.2s, retrying" },
  { time: "09:42:29.004", level: "INFO", source: "deploy", message: "release v1.8.4 promoted to production" },
  { time: "09:42:31.550", level: "ERROR", source: "web", message: "upstream timeout after 3000ms" },
  { time: "09:42:32.102", level: "INFO", source: "api", message: "GET /v1/projects 200 11ms" },
  { time: "09:42:35.770", level: "DEBUG", source: "db", message: "query plan cached for 5m" },
];

export type ContainerStatus = "running" | "exited" | "restarting";

export interface Container {
  id: string;
  name: string;
  image: string;
  status: ContainerStatus;
  cpu: number;
  memory: string;
  ports: string;
  uptime: string;
}

export const containers: Container[] = [
  { id: "c1", name: "api", image: "ghcr.io/shachi/api:1.8.4", status: "running", cpu: 12, memory: "412 MB", ports: "8080→8080", uptime: "3 days" },
  { id: "c2", name: "worker", image: "ghcr.io/shachi/worker:1.8.4", status: "running", cpu: 34, memory: "1.2 GB", ports: "—", uptime: "3 days" },
  { id: "c3", name: "redis", image: "redis:7.4-alpine", status: "running", cpu: 2, memory: "86 MB", ports: "6379→6379", uptime: "12 days" },
  { id: "c4", name: "nginx", image: "nginx:1.27-alpine", status: "running", cpu: 1, memory: "24 MB", ports: "80→80, 443→443", uptime: "12 days" },
  { id: "c5", name: "migrate", image: "ghcr.io/shachi/api:1.8.3", status: "exited", cpu: 0, memory: "0 B", ports: "—", uptime: "3 days ago" },
];

export const images = [
  { repository: "ghcr.io/shachi/api", tag: "1.8.4", size: "184 MB", created: "2 days ago" },
  { repository: "ghcr.io/shachi/worker", tag: "1.8.4", size: "176 MB", created: "2 days ago" },
  { repository: "redis", tag: "7.4-alpine", size: "41 MB", created: "2 weeks ago" },
  { repository: "nginx", tag: "1.27-alpine", size: "52 MB", created: "3 weeks ago" },
];

export const volumes = [
  { name: "app_data", driver: "local", size: "2.4 GB", mount: "/var/lib/shachi" },
  { name: "postgres_data", driver: "local", size: "18.1 GB", mount: "/var/lib/postgresql/data" },
  { name: "redis_data", driver: "local", size: "128 MB", mount: "/data" },
];

export const networks = [
  { name: "bridge", driver: "bridge", scope: "local", containers: "4" },
  { name: "host", driver: "host", scope: "local", containers: "0" },
  { name: "shachi", driver: "bridge", scope: "local", containers: "4" },
];

export type PodStatus = "Running" | "Pending" | "CrashLoopBackOff";

export interface Pod {
  name: string;
  namespace: string;
  status: PodStatus;
  ready: string;
  restarts: number;
  age: string;
  cpu: string;
  memory: string;
  node: string;
}

export const pods: Pod[] = [
  { name: "api-7d8f9c6b5-4kx2m", namespace: "payments", status: "Running", ready: "1/1", restarts: 0, age: "3d", cpu: "42m", memory: "186 Mi", node: "node-01" },
  { name: "api-7d8f9c6b5-h8n4q", namespace: "payments", status: "Running", ready: "1/1", restarts: 0, age: "3d", cpu: "38m", memory: "174 Mi", node: "node-02" },
  { name: "worker-5c9d7f8b6-9m2qk", namespace: "payments", status: "Running", ready: "1/1", restarts: 1, age: "3d", cpu: "120m", memory: "412 Mi", node: "node-01" },
  { name: "web-6b7d8c9f5-2n8xp", namespace: "payments", status: "Pending", ready: "0/1", restarts: 2, age: "18m", cpu: "0m", memory: "0 Mi", node: "—" },
  { name: "redis-0", namespace: "payments", status: "Running", ready: "1/1", restarts: 0, age: "12d", cpu: "8m", memory: "92 Mi", node: "node-03" },
];

export interface K8sEvent {
  time: string;
  type: "Normal" | "Warning";
  reason: string;
  message: string;
}

export const k8sEvents: K8sEvent[] = [
  { time: "18m", type: "Warning", reason: "FailedScheduling", message: "0/6 nodes available: insufficient cpu" },
  { time: "18m", type: "Normal", reason: "Pulling", message: "Pulling image ghcr.io/shachi/web:1.8.4" },
  { time: "3d", type: "Normal", reason: "Started", message: "Started container api" },
  { time: "3d", type: "Normal", reason: "Killing", message: "Stopping container api" },
];

export const yamlSample = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: payments
spec:
  replicas: 2
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: ghcr.io/shachi/api:1.8.4
          ports:
            - containerPort: 8080
          resources:
            requests:
              cpu: 250m
              memory: 256Mi`;

export interface ProcessRow {
  pid: number;
  name: string;
  user: string;
  cpu: number;
  memory: number;
  state: string;
}

export const processes: ProcessRow[] = [
  { pid: 1842, name: "node", user: "deploy", cpu: 18.2, memory: 12.4, state: "running" },
  { pid: 902, name: "postgres", user: "postgres", cpu: 8.1, memory: 18.2, state: "sleeping" },
  { pid: 1430, name: "dockerd", user: "root", cpu: 3.4, memory: 4.1, state: "running" },
  { pid: 2201, name: "nginx", user: "www-data", cpu: 1.2, memory: 0.8, state: "running" },
  { pid: 3390, name: "sshd", user: "root", cpu: 0.2, memory: 0.3, state: "sleeping" },
];

export const cpuSeries = [28, 32, 30, 36, 34, 41, 38, 44, 42, 48, 46, 43, 49, 52, 47, 44, 41, 45, 48, 42, 39, 43, 46, 42];
export const memorySeries = [58, 59, 61, 60, 63, 64, 66, 65, 68, 67, 69, 70, 68, 71, 70, 69, 68, 70, 72, 71, 69, 68, 69, 68];
export const networkSeries = [18, 24, 20, 32, 28, 36, 30, 42, 38, 48, 44, 52, 46, 40, 36, 42, 50, 46, 38, 34, 40, 44, 38, 42];

export const diskUsage = [
  { mount: "/", used: 54, size: "80 GB" },
  { mount: "/var/lib/docker", used: 71, size: "120 GB" },
  { mount: "/var/log", used: 38, size: "20 GB" },
];

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: "success" | "warning" | "neutral";
}

export const activity: ActivityItem[] = [
  { id: "a1", title: "Connected to prod-api-01", detail: "ed25519 · 18ms", time: "2m ago", tone: "success" },
  { id: "a2", title: "Tunnel opened", detail: "localhost:5432 → prod-db-01", time: "12m ago", tone: "neutral" },
  { id: "a3", title: "High CPU on edge-cache-01", detail: "77% for 4m", time: "18m ago", tone: "warning" },
  { id: "a4", title: "Query completed", detail: "8 rows · 24ms", time: "31m ago", tone: "success" },
];

export interface K8sWorkload {
  name: string;
  kind: string;
  ready: string;
  updated: number;
  available: number;
  age: string;
}

export const k8sWorkloads: K8sWorkload[] = [
  { name: "api", kind: "Deployment", ready: "2/2", updated: 2, available: 2, age: "3d" },
  { name: "worker", kind: "Deployment", ready: "1/1", updated: 1, available: 1, age: "3d" },
  { name: "web", kind: "Deployment", ready: "0/1", updated: 1, available: 0, age: "18m" },
  { name: "redis", kind: "StatefulSet", ready: "1/1", updated: 1, available: 1, age: "12d" },
];

export interface K8sService {
  name: string;
  type: string;
  clusterIP: string;
  ports: string;
  age: string;
}

export const k8sServices: K8sService[] = [
  { name: "api", type: "ClusterIP", clusterIP: "10.96.12.41", ports: "8080/TCP", age: "42d" },
  { name: "web", type: "ClusterIP", clusterIP: "10.96.18.7", ports: "80/TCP, 443/TCP", age: "42d" },
  { name: "redis", type: "ClusterIP", clusterIP: "10.96.4.19", ports: "6379/TCP", age: "12d" },
];
