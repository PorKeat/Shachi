import { invoke } from "@tauri-apps/api/core";

export interface DockerTarget {
  host: string;
  port: number;
  user: string;
  identityFile?: string;
  timeoutSecs?: number;
}

export interface DockerContainer {
  id: string;
  name: string;
  image: string;
  status: string;
  cpu: number;
  memory: string;
  ports: string;
  uptime: string;
}

export interface DockerImage {
  repository: string;
  tag: string;
  size: string;
  created: string;
}

export interface DockerVolume {
  name: string;
  driver: string;
  size: string;
  mount: string;
}

export interface DockerNetwork {
  name: string;
  driver: string;
  scope: string;
  containers: number;
}

export interface DockerSnapshot {
  containers: DockerContainer[];
  images: DockerImage[];
  volumes: DockerVolume[];
  networks: DockerNetwork[];
  durationMs: number;
}

export interface DockerActionResult {
  message: string;
}

export interface DockerRunResult {
  containerId?: string;
  message: string;
}

export interface DockerLogLine {
  time: string;
  message: string;
}

export interface DockerLogsResult {
  lines: DockerLogLine[];
}

export async function fetchDockerSnapshot(
  target: DockerTarget,
): Promise<DockerSnapshot> {
  return invoke<DockerSnapshot>("docker_snapshot", { request: target });
}

export async function dockerContainerAction(
  target: DockerTarget,
  containerId: string,
  action: "start" | "stop" | "restart" | "unpause",
): Promise<DockerActionResult> {
  return invoke<DockerActionResult>("docker_container_action", {
    request: { ...target, containerId, action },
  });
}

export async function dockerRunContainer(
  target: DockerTarget,
  input: { name: string; image: string; ports: string },
): Promise<DockerRunResult> {
  return invoke<DockerRunResult>("docker_run_container", {
    request: { ...target, ...input },
  });
}

export async function dockerPullImage(
  target: DockerTarget,
  image: string,
): Promise<DockerActionResult> {
  return invoke<DockerActionResult>("docker_pull_image", {
    request: { ...target, image },
  });
}

export async function dockerContainerLogs(
  target: DockerTarget,
  containerId: string,
  tail = 200,
): Promise<DockerLogsResult> {
  return invoke<DockerLogsResult>("docker_container_logs", {
    request: { ...target, containerId, tail },
  });
}
