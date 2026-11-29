import { invoke, isTauri } from "@tauri-apps/api/core";

export interface SshTestRequest {
  host: string;
  port: number;
  user: string;
  timeoutSecs?: number;
  password?: string;
  identityFile?: string;
}

export interface SshTestResult {
  ok: boolean;
  exitCode: number | null;
  stderr: string;
  durationMs: number;
}

export interface SshCapabilitiesRequest {
  host: string;
  port: number;
  user: string;
  timeoutSecs?: number;
  identityFile?: string;
}

export interface HostCapabilityResult {
  available: boolean;
  version?: string;
}

export interface KubernetesCapabilityResult extends HostCapabilityResult {
  context?: string;
  namespace?: string;
}

export interface HostSystemResult {
  name: string;
  distro: string;
  version?: string;
  kernel?: string;
}

export interface SshCapabilitiesResult {
  docker: HostCapabilityResult;
  kubernetes: KubernetesCapabilityResult;
  system?: HostSystemResult;
  durationMs: number;
}

export interface SshSessionRequest {
  sessionId: string;
  host: string;
  port: number;
  user: string;
  cols: number;
  rows: number;
  password?: string;
  identityFile?: string;
}

export interface SshSessionDataEvent {
  sessionId: string;
  data: string;
}

export interface SshSessionExitEvent {
  sessionId: string;
  exitCode: number | null;
  success: boolean;
  error: string | null;
}

export function isNativeBackend() {
  return typeof window !== "undefined" && isTauri();
}

export async function testSshConnection(
  request: SshTestRequest,
): Promise<SshTestResult> {
  return invoke<SshTestResult>("ssh_test_connection", { request });
}

export async function probeSshCapabilities(
  request: SshCapabilitiesRequest,
): Promise<SshCapabilitiesResult> {
  return invoke<SshCapabilitiesResult>("ssh_probe_capabilities", { request });
}

export async function openSshSession(
  request: SshSessionRequest,
): Promise<void> {
  return invoke<void>("ssh_session_open", { request });
}

export async function writeSshSession(
  sessionId: string,
  data: string,
): Promise<void> {
  return invoke<void>("ssh_session_write", { sessionId, data });
}

export async function resizeSshSession(
  sessionId: string,
  cols: number,
  rows: number,
): Promise<void> {
  return invoke<void>("ssh_session_resize", { sessionId, cols, rows });
}

export async function closeSshSession(sessionId: string): Promise<void> {
  return invoke<void>("ssh_session_close", { sessionId });
}
