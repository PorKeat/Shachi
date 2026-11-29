import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

export interface E2EHost {
  id: string;
  name: string;
  host: string;
  user: string;
  port: number;
  identityFile?: string;
  status: "online" | "degraded" | "offline";
  group: string;
  tags: string[];
  latency: number;
  os: string;
  region: string;
  uptime: string;
  cpu: number;
  memory: number;
  disk: number;
  lastUsed: string;
  fingerprint: string;
  shell: string;
  capabilities: {
    docker: { available: boolean; version?: string };
    kubernetes: {
      available: boolean;
      version?: string;
      context?: string;
      namespace?: string;
    };
  };
}

export interface E2ESnippet {
  id: string;
  label: string;
  command: string;
}

export interface E2EKnownHost {
  host: string;
  keyType: string;
  fingerprint: string;
  hashed: boolean;
  marker?: string;
  line: number;
}

export interface E2ESshConfigHost {
  alias: string;
  hostName: string;
  user: string;
  port: number;
  identityFile?: string;
  source: string;
}

export interface E2EDiscoveredSshKey {
  name: string;
  path: string;
  keyType: string;
}

export interface E2EDockerContainer {
  id: string;
  name: string;
  image: string;
  status: string;
  cpu: number;
  memory: string;
  ports: string;
  uptime: string;
}

export interface E2EDockerImage {
  repository: string;
  tag: string;
  size: string;
  created: string;
}

export interface E2EDockerVolume {
  name: string;
  driver: string;
  size: string;
  mount: string;
}

export interface E2EDockerNetwork {
  name: string;
  driver: string;
  scope: string;
  containers: number;
}

export interface E2EDockerSnapshot {
  containers: E2EDockerContainer[];
  images: E2EDockerImage[];
  volumes: E2EDockerVolume[];
  networks: E2EDockerNetwork[];
}

export interface E2EDockerLogLine {
  time: string;
  message: string;
}

export interface E2ERemoteFile {
  name: string;
  path: string;
  kind: "file" | "folder";
  size: string;
  modified: string;
}

export interface E2ERemoteListing {
  path: string;
  files: E2ERemoteFile[];
}

export interface E2ECapability {
  docker: { available: boolean; version?: string };
  kubernetes: {
    available: boolean;
    version?: string;
    context?: string;
    namespace?: string;
  };
  system?: {
    name: string;
    distro: string;
    version?: string;
    kernel?: string;
  };
}

export interface E2EDatabase {
  id: string;
  engine: "postgresql" | "mysql" | "mariadb" | "redis" | "mongodb";
  label: string;
  version?: string;
  status: "running" | "installed";
  address: string;
  host: string;
  port?: number;
  socket?: string;
  client?: string;
  clientCommand?: string;
  processRunning: boolean;
  portListening: boolean;
}

export interface E2EMonitorDisk {
  filesystem: string;
  mount: string;
  usedPercent: number;
  usedBytes: number;
  totalBytes: number;
}

export interface E2EMonitorProcess {
  pid: number;
  name: string;
  user: string;
  cpu: number;
  memory: number;
  state: string;
}

export interface E2EMonitorSnapshot {
  cpuPercent: number;
  cpuCores: number;
  loadAverage: string;
  memoryPercent: number;
  memoryUsedBytes: number;
  memoryTotalBytes: number;
  diskPercent: number;
  diskUsedBytes: number;
  diskTotalBytes: number;
  networkRxBytesPerSec: number;
  networkTxBytesPerSec: number;
  uptimeSeconds: number;
  disks: E2EMonitorDisk[];
  processes: E2EMonitorProcess[];
  durationMs?: number;
}

export interface E2EScenario {
  native?: boolean;
  hosts?: E2EHost[];
  folders?: string[];
  snippets?: E2ESnippet[];
  capabilities?: Record<string, E2ECapability | { error: string }>;
  capabilityDelayMs?: number;
  monitor?: E2EMonitorSnapshot;
  monitorError?: string;
  monitorDelayMs?: number;
  databases?: E2EDatabase[];
  databaseScanError?: string;
  databaseScanDelayMs?: number;
  knownHosts?: {
    path: string;
    entries: E2EKnownHost[];
    truncated: boolean;
  };
  sshConfig?: {
    path: string;
    hosts: E2ESshConfigHost[];
    skippedPatterns: number;
  };
  sshKeys?: {
    directory: string;
    keys: E2EDiscoveredSshKey[];
  };
  sshKeyWrite?: {
    error?: string;
    keyType?: string;
  };
  docker?: E2EDockerSnapshot;
  dockerError?: string;
  dockerDelayMs?: number;
  dockerLogs?: Record<string, E2EDockerLogLine[]>;
  dockerActionError?: string;
  dockerRun?: {
    containerId?: string;
    error?: string;
  };
  dockerPullError?: string;
  remoteFiles?: Record<string, E2ERemoteListing>;
  localFiles?: E2ERemoteListing;
  remoteFileContent?: Record<
    string,
    { path: string; content: string; truncated: boolean }
  >;
  verification?: {
    ok: boolean;
    message?: string;
    delayMs?: number;
  };
  passwordVerification?: {
    ok: boolean;
    message?: string;
    delayMs?: number;
  };
  session?: {
    welcome?: string;
    authFailure?: string;
    immediateExit?: {
      code: number;
      message: string;
      beforeOpen?: boolean;
    };
    startDelayMs?: number;
    echo?: boolean;
  };
}

export interface BridgeCall {
  command: string;
  args: Record<string, unknown>;
}

export interface BridgeSession {
  cols: number;
  rows: number;
  closed: boolean;
}

export interface BridgeHandle {
  calls: BridgeCall[];
  clipboardWrites: string[];
  emitted: Array<{ event: string; payload: unknown }>;
  sessions: Record<string, BridgeSession>;
  emitData: (sessionId: string, text: string) => void;
  emitExit: (
    sessionId: string,
    exitCode: number,
    success: boolean,
    error?: string | null,
  ) => void;
  setSessionConfig: (
    patch: Partial<NonNullable<E2EScenario["session"]>>,
  ) => void;
}

export function makeHost(
  overrides: Partial<E2EHost> & Pick<E2EHost, "id" | "name" | "host" | "user">,
): E2EHost {
  return {
    port: 22,
    status: "offline",
    group: "General",
    tags: [],
    latency: 0,
    os: "",
    region: "",
    uptime: "",
    cpu: 0,
    memory: 0,
    disk: 0,
    lastUsed: "never",
    fingerprint: "",
    shell: "",
    capabilities: {
      docker: { available: false },
      kubernetes: { available: false },
    },
    ...overrides,
  };
}

export async function installTauriBridge(
  page: Page,
  scenario: E2EScenario = {},
) {
  await page.addInitScript((config: E2EScenario) => {
    const DEFAULT_MONITOR: E2EMonitorSnapshot = {
      cpuPercent: 12.4,
      cpuCores: 4,
      loadAverage: "0.42 / 0.36 / 0.31",
      memoryPercent: 48.2,
      memoryUsedBytes: 8 * 1024 ** 3,
      memoryTotalBytes: 16 * 1024 ** 3,
      diskPercent: 51.5,
      diskUsedBytes: 48 * 1024 ** 3,
      diskTotalBytes: 96 * 1024 ** 3,
      networkRxBytesPerSec: 256 * 1024,
      networkTxBytesPerSec: 96 * 1024,
      uptimeSeconds: 12 * 86_400 + 4 * 3_600,
      disks: [
        {
          filesystem: "/dev/sda1",
          mount: "/",
          usedPercent: 51.5,
          usedBytes: 48 * 1024 ** 3,
          totalBytes: 96 * 1024 ** 3,
        },
        {
          filesystem: "/dev/sdb1",
          mount: "/var/log",
          usedPercent: 38,
          usedBytes: 4 * 1024 ** 3,
          totalBytes: 10 * 1024 ** 3,
        },
      ],
      processes: [
        {
          pid: 1842,
          name: "node",
          user: "deploy",
          cpu: 12.4,
          memory: 8.2,
          state: "running",
        },
        {
          pid: 902,
          name: "postgres",
          user: "postgres",
          cpu: 4.1,
          memory: 18.2,
          state: "sleeping",
        },
        {
          pid: 1430,
          name: "dockerd",
          user: "root",
          cpu: 1.4,
          memory: 4.1,
          state: "running",
        },
      ],
      durationMs: 24,
    };

    const testWindow = window as typeof window & {
      isTauri?: boolean;
      __TAURI_EVENT_PLUGIN_INTERNALS__?: unknown;
      __TAURI_INTERNALS__?: unknown;
      __SHACHI_E2E__?: BridgeHandle;
    };
    if (config.native !== false) {
      testWindow.isTauri = true;
    }

    const callbacks = new Map<
      number,
      { callback: (message: unknown) => void; once: boolean }
    >();
    const listeners = new Map<string, Map<number, number>>();
    let nextCallbackId = 1;
    let nextEventId = 1;
    let nextListenerId = 1;

    const calls: BridgeCall[] = [];
    const clipboardWrites: string[] = [];
    const emitted: Array<{ event: string; payload: unknown }> = [];
    const sessions = new Map<
      string,
      {
        cols: number;
        rows: number;
        closed: boolean;
        line: string;
        echo: boolean;
      }
    >();
    const publicSessions: Record<string, BridgeSession> = {};

    const sessionConfig = { ...(config.session ?? {}) };

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      const originalWrite = navigator.clipboard.writeText.bind(
        navigator.clipboard,
      );
      Object.defineProperty(navigator.clipboard, "writeText", {
        configurable: true,
        value: async (text: string) => {
          clipboardWrites.push(text);
          try {
            await originalWrite(text);
          } catch {
            // Clipboard permissions are not required for the UI test.
          }
        },
      });
    }

    const sleep = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));

    const encode = (text: string) => {
      const bytes = new TextEncoder().encode(text);
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    };

    const syncSessions = () => {
      for (const key of Object.keys(publicSessions)) delete publicSessions[key];
      for (const [id, session] of sessions) {
        publicSessions[id] = {
          cols: session.cols,
          rows: session.rows,
          closed: session.closed,
        };
      }
    };

    const emit = (event: string, payload: unknown) => {
      emitted.push({ event, payload });
      const handlers = listeners.get(event);
      if (!handlers) return;
      for (const handlerId of handlers.values()) {
        const entry = callbacks.get(handlerId);
        if (entry) {
          entry.callback({ event, id: nextEventId++, payload });
        }
      }
    };

    const emitData = (sessionId: string, text: string) => {
      emit("ssh-session-data", { sessionId, data: encode(text) });
    };

    const emitExit = (
      sessionId: string,
      exitCode: number,
      success: boolean,
      error: string | null = null,
    ) => {
      const session = sessions.get(sessionId);
      if (session) {
        session.closed = true;
        syncSessions();
      }
      emit("ssh-session-exit", {
        sessionId,
        exitCode,
        success,
        error,
      });
    };

    const handleWrite = (sessionId: string, data: string) => {
      const session = sessions.get(sessionId);
      if (!session) throw new Error("This session is no longer open.");
      if (!session.echo) return;

      for (const character of data) {
        if (character === "\r" || character === "\n") {
          const line = session.line;
          session.line = "";
          emitData(sessionId, "\r\n");
          if (line === "exit") {
            emitExit(sessionId, 0, true, null);
            return;
          }
          if (line === "stty size") {
            emitData(sessionId, `${session.rows} ${session.cols}\r\n`);
          } else if (line.startsWith("echo ")) {
            emitData(sessionId, `${line.slice(5)}\r\n`);
          } else if (line.length > 0) {
            emitData(sessionId, `ran: ${line}\r\n`);
          }
          emitData(sessionId, "$ ");
          continue;
        }
        if (character === "\u0003") {
          session.line = "";
          emitData(sessionId, "^C\r\n$ ");
          continue;
        }
        if (character === "\u007f") {
          if (session.line.length > 0) {
            session.line = session.line.slice(0, -1);
            emitData(sessionId, "\b \b");
          }
          continue;
        }
        if (character >= " ") {
          session.line += character;
          emitData(sessionId, character);
        }
      }
    };

    testWindow.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
      unregisterListener() {},
    };

    testWindow.__TAURI_INTERNALS__ = {
      transformCallback(
        callback: (message: unknown) => void,
        once = false,
      ) {
        const id = nextCallbackId++;
        callbacks.set(id, { callback, once });
        return id;
      },
      unregisterCallback(id: number) {
        callbacks.delete(id);
      },
      convertFileSrc(path: string) {
        return path;
      },
      async invoke(command: string, args: Record<string, unknown> = {}) {
        calls.push({
          command,
          args: JSON.parse(JSON.stringify(args)),
        });

        if (command === "plugin:event|listen") {
          const event = String(args.event);
          const handler = Number(args.handler);
          const listenerId = nextListenerId++;
          const handlers = listeners.get(event) ?? new Map<number, number>();
          handlers.set(listenerId, handler);
          listeners.set(event, handlers);
          return listenerId;
        }

        if (command === "plugin:event|unlisten") {
          listeners
            .get(String(args.event))
            ?.delete(Number(args.eventId));
          return null;
        }

        if (command === "backend_info") {
          return {
            name: "shachi-native",
            version: "0.1.0",
            transport: "openssh",
            remoteLight: true,
          };
        }

        if (command === "known_hosts_list") {
          return (
            config.knownHosts ?? {
              path: "~/.ssh/known_hosts",
              entries: [],
              truncated: false,
            }
          );
        }

        if (command === "remote_files_list") {
          const request = args.request as { path?: string };
          return (
            config.remoteFiles?.[request.path ?? ""] ?? {
              path: request.path || "/home/test",
              files: [],
            }
          );
        }

        if (command === "local_files_list") {
          return (
            config.localFiles ?? {
              path: "/Users/test",
              files: [],
            }
          );
        }

        if (command === "remote_file_read") {
          const request = args.request as { path?: string };
          return (
            config.remoteFileContent?.[request.path ?? ""] ?? {
              path: request.path || "",
              content: "",
              truncated: false,
            }
          );
        }

        if (command === "ssh_config_list") {
          return (
            config.sshConfig ?? {
              path: "/Users/test/.ssh/config",
              hosts: [],
              skippedPatterns: 0,
            }
          );
        }

        if (command === "ssh_keys_discover") {
          return (
            config.sshKeys ?? {
              directory: "~/.ssh",
              keys: [],
            }
          );
        }

        if (command === "ssh_key_write") {
          const request = args.request as { path: string };
          if (config.sshKeyWrite?.error) {
            throw new Error(config.sshKeyWrite.error);
          }
          return {
            path: request.path,
            keyType: config.sshKeyWrite?.keyType ?? "OpenSSH",
          };
        }

        if (command === "docker_snapshot") {
          await sleep(config.dockerDelayMs ?? 15);
          if (config.dockerError) throw new Error(config.dockerError);
          return {
            containers: config.docker?.containers ?? [],
            images: config.docker?.images ?? [],
            volumes: config.docker?.volumes ?? [],
            networks: config.docker?.networks ?? [],
            durationMs: 12,
          };
        }

        if (command === "docker_container_action") {
          if (config.dockerActionError) {
            throw new Error(config.dockerActionError);
          }
          const request = args.request as {
            containerId: string;
            action: string;
          };
          const container = config.docker?.containers.find(
            (item) => item.id === request.containerId,
          );
          if (container) {
            container.status =
              request.action === "stop"
                ? "exited"
                : request.action === "start" || request.action === "unpause"
                  ? "running"
                  : container.status;
          }
          return {
            message: `${request.action} ${container?.name ?? request.containerId}`,
          };
        }

        if (command === "docker_run_container") {
          if (config.dockerRun?.error) throw new Error(config.dockerRun.error);
          const request = args.request as {
            name: string;
            image: string;
            ports: string;
          };
          const containerId = config.dockerRun?.containerId ?? "run-e2e";
          config.docker?.containers.unshift({
            id: containerId,
            name: request.name,
            image: request.image,
            status: "running",
            cpu: 0,
            memory: "0 B",
            ports: request.ports || "—",
            uptime: "now",
          });
          return {
            containerId,
            message: `Started ${request.name} from ${request.image}.`,
          };
        }

        if (command === "docker_pull_image") {
          if (config.dockerPullError) throw new Error(config.dockerPullError);
          const request = args.request as { image: string };
          return { message: `Pulled ${request.image}` };
        }

        if (command === "docker_container_logs") {
          const request = args.request as { containerId: string };
          return {
            lines: config.dockerLogs?.[request.containerId] ?? [],
          };
        }

        if (command === "ssh_test_connection") {
          const request = args.request as { password?: string };
          const verification = request.password
            ? (config.passwordVerification ?? { ok: true })
            : (config.verification ?? { ok: true });
          await sleep(verification.delayMs ?? 10);
          if (!verification.ok) {
            return {
              ok: false,
              exitCode: 255,
              stderr: verification.message ?? "Permission denied (publickey).",
              durationMs: 12,
            };
          }
          return { ok: true, exitCode: 0, stderr: "", durationMs: 12 };
        }

        if (command === "ssh_probe_capabilities") {
          await sleep(config.capabilityDelayMs ?? 25);
          const request = args.request as { host: string };
          const capability = config.capabilities?.[request.host] ?? {
            docker: { available: false },
            kubernetes: { available: false },
          };
          if ("error" in capability) {
            throw new Error(capability.error);
          }
          return { ...capability, durationMs: 12 };
        }

        if (command === "ssh_monitor_snapshot") {
          await sleep(config.monitorDelayMs ?? 30);
          if (config.monitorError) {
            throw new Error(config.monitorError);
          }
          return { ...DEFAULT_MONITOR, ...config.monitor, durationMs: 24 };
        }

        if (command === "ssh_database_scan") {
          await sleep(config.databaseScanDelayMs ?? 30);
          if (config.databaseScanError) {
            throw new Error(config.databaseScanError);
          }
          return {
            databases: config.databases ?? [],
            durationMs: 24,
          };
        }

        if (command === "ssh_session_open") {
          const request = args.request as {
            sessionId: string;
            host: string;
            user: string;
            cols: number;
            rows: number;
          };
          const id = request.sessionId;
          const session = {
            cols: request.cols,
            rows: request.rows,
            closed: false,
            line: "",
            echo: sessionConfig.echo ?? true,
          };
          sessions.set(id, session);
          syncSessions();

          const immediate = sessionConfig.immediateExit;
          if (immediate?.beforeOpen) {
            emitExit(id, immediate.code, false, immediate.message);
            return null;
          }

          const delay = sessionConfig.startDelayMs ?? 10;
          if (sessionConfig.authFailure) {
            setTimeout(() => {
              emitData(id, `${sessionConfig.authFailure}\r\n`);
              emitExit(
                id,
                255,
                false,
                sessionConfig.authFailure ?? "Authentication failed.",
              );
            }, delay);
            return null;
          }

          if (immediate) {
            setTimeout(() => {
              emitData(id, `${immediate.message}\r\n`);
              emitExit(id, immediate.code, false, immediate.message);
            }, delay);
            return null;
          }

          setTimeout(() => {
            emitData(
              id,
              sessionConfig.welcome ??
                `Welcome to ${request.user}@${request.host}\r\n$ `,
            );
          }, delay);
          return null;
        }

        if (command === "ssh_session_write") {
          handleWrite(
            String(args.sessionId),
            String(args.data ?? ""),
          );
          return null;
        }

        if (command === "ssh_session_resize") {
          const session = sessions.get(String(args.sessionId));
          if (session) {
            session.cols = Number(args.cols);
            session.rows = Number(args.rows);
            syncSessions();
          }
          return null;
        }

        if (command === "ssh_session_close") {
          const session = sessions.get(String(args.sessionId));
          if (session && !session.closed) {
            session.closed = true;
            syncSessions();
            setTimeout(() => emitExit(String(args.sessionId), 0, true), 0);
          }
          return null;
        }

        return null;
      },
    };

    const normalizeHost = (host: E2EHost): E2EHost => ({
      ...host,
      status: "offline",
      group: host.group || "General",
      tags: host.tags ?? [],
      capabilities: host.capabilities ?? {
        docker: { available: false },
        kubernetes: { available: false },
      },
    });

    if (localStorage.getItem("shachi-connections") === null) {
      localStorage.setItem(
        "shachi-connections",
        JSON.stringify({
          state: {
            hosts: (config.hosts ?? []).map(normalizeHost),
            folders: config.folders ?? [],
          },
          version: 1,
        }),
      );
    }

    if (
      config.snippets &&
      localStorage.getItem("shachi-snippets") === null
    ) {
      localStorage.setItem(
        "shachi-snippets",
        JSON.stringify({
          state: { snippets: config.snippets },
          version: 1,
        }),
      );
    }

    if (localStorage.getItem("shachi-theme") === null) {
      localStorage.setItem("shachi-theme", "dark");
    }
    localStorage.setItem("shachi-motion", "off");

    testWindow.__SHACHI_E2E__ = {
      calls,
      clipboardWrites,
      emitted,
      sessions: publicSessions,
      emitData,
      emitExit,
      setSessionConfig(patch) {
        Object.assign(sessionConfig, patch);
      },
    };
  }, scenario);
}

export async function bridgeHandle(page: Page): Promise<BridgeHandle> {
  return page.evaluate(
    () => (window as unknown as { __SHACHI_E2E__: BridgeHandle }).__SHACHI_E2E__,
  );
}

export async function bridgeCalls(
  page: Page,
  command?: string,
): Promise<BridgeCall[]> {
  const calls = (await bridgeHandle(page)).calls;
  return command
    ? calls.filter((call) => call.command === command)
    : calls;
}

export async function bridgeSessions(
  page: Page,
): Promise<Record<string, BridgeSession>> {
  return (await bridgeHandle(page)).sessions;
}

export async function waitForBridgeCommand(
  page: Page,
  command: string,
  count = 1,
): Promise<BridgeCall> {
  await expect
    .poll(async () => (await bridgeCalls(page, command)).length)
    .toBeGreaterThanOrEqual(count);
  const calls = await bridgeCalls(page, command);
  return calls[count - 1];
}

export async function gotoHosts(page: Page) {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Hosts" }).first(),
  ).toBeVisible();
}
