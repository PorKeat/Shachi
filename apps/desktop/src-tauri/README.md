# Shachi Native Shell

Tauri 2 desktop shell and Rust command layer for Shachi.

## Current state

- Tauri 2 wraps the static-exported Next.js frontend.
- `ssh_test_connection` verifies SSH authentication through the system OpenSSH client.
- `backend_info` exposes basic native backend metadata.
- Both commands are permission-gated through `build.rs` / `AppManifest` and the `default` capability.
- The transport is behind `SshTransport` so `russh`/`russh-sftp` can replace the OpenSSH fallback without touching commands or feature services.

## SSH verification rules

- `BatchMode=yes`
- `StrictHostKeyChecking=yes`
- `ConnectionAttempts=1`
- Clamped connection timeout
- Bounded stderr
- Fixed remote command (`true`), never arbitrary shell input
- Host and user validated before spawning `ssh`

This first slice uses agent/key authentication. Interactive password prompts and first-use host-key approval UI are not implemented yet. Unknown host keys are rejected.

## Remote-light rules

- One SSH TCP connection per host is the target for session channels.
- No remote agent, daemon, or persistent helper.
- No background polling from the native shell.
- One short probe process per user-initiated verification only.

## Commands

From `apps/desktop`:

```bash
pnpm tauri:dev
pnpm tauri:build
```

`tauri:build` runs `pnpm build:tauri`, which produces the static Next.js `out/` directory before Tauri embeds it.
