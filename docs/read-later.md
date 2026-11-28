# Read Later — Quick Summary

A condensed version of the [documentation](./README.md). Skim this to refresh the project's scope, stack, and rules in a couple of minutes.

## What It Is

Shachi is a lightweight, cross-platform desktop app for working on remote Linux servers: files, terminal, databases, Docker, Kubernetes, monitoring, and port forwarding — all in one place.

**Connect once. Develop, manage, monitor, and troubleshoot remotely.**

## The 8 Features

| #  | Feature                | Highlights                                                        |
| -- | ---------------------- | ----------------------------------------------------------------- |
| 1  | SSH Connection Mgmt    | Password / key / agent auth, host-key verification, reconnection  |
| 2  | Remote File Explorer   | Browse, edit, upload/download, search, watch, open as workspace   |
| 3  | Integrated Terminal    | Interactive shells, multiple sessions, resize, lifecycle mgmt     |
| 4  | Database Management    | PostgreSQL, MySQL/MariaDB, MongoDB, Redis, SSH tunnels, SQL editor |
| 5  | Docker Management      | Containers, images, volumes, networks, logs, container terminal   |
| 6  | Kubernetes Management  | Cluster/namespace explorer, pods, logs, YAML, events, monitoring  |
| 7  | Infrastructure Monitor | CPU, memory, disk, network, processes, health overview            |
| 8  | Port Forwarding        | Local↔remote, multiple sessions, conflict detection               |

## Architecture in One Line

```
UI → Next.js/React frontend → Tauri 2 IPC → Rust backend → SSH/SFTP/TCP transport → Remote Linux server
```

**Principles:**

- Modular services per feature.
- No SSH/DB logic in UI or command handlers.
- Transport is abstracted (no direct SSH coupling).
- Lightweight, testable, reliable, extensible.

## Stack at a Glance

| Layer           | Choice                                         |
| --------------- | ---------------------------------------------- |
| Desktop         | Tauri 2 + Rust + Tokio                         |
| SSH             | `russh` + `russh-sftp` (fallback `ssh2`/OpenSSH) |
| IPC             | Tauri commands + channels/events               |
| Frontend        | Next.js App Router + React + TypeScript        |
| Terminal        | xterm.js + `portable-pty`                      |
| Editor          | CodeMirror 6                                   |
| Styling / UI    | Tailwind CSS v4, shadcn/ui, Radix UI            |
| Motion / Polish | Motion                                         |
| Icons           | Phosphor Icons                                 |
| State / Data    | Zustand, Tauri commands                        |
| Remote DB       | `sqlx`, `redis`, `mongodb` over SSH tunnels    |
| Local storage   | SQLite                                         |
| Secrets         | Tauri Stronghold / OS keychain                 |
| Testing         | Playwright, Cargo Test                         |
| Tooling         | pnpm, ESLint, `cargo clippy`, Tauri Bundler    |

## Security Non-Negotiables

- Verify SSH host keys; never auto-trust unknown hosts.
- Use a maintained SSH transport; never implement SSH cryptography in application code.
- Never store or log plaintext credentials; use OS keychain/Stronghold.
- Clear secrets from memory when sessions end.
- Keep interactive terminals separate from structured command execution.
- Validate all IPC input in Rust; strict capabilities and CSP.
- Require confirmation for destructive queries and row changes; support read-only mode where available.
- Close tunnels when their session ends; restrict forwarding destinations.
- Use one SSH connection per host and multiplex channels over it.

## Remote-Light Contract

- No agent, daemon, or persistent helper on the remote server.
- One SSH TCP connection per host; one PTY per open terminal.
- No remote commands while the app or panel is hidden.
- Monitoring is batched `/proc` sampling at 5-second-or-slower intervals while visible.
- Docker/Kubernetes refresh on demand or on a slow interval.
- Database clients run locally through SSH tunnels.
- SFTP and logs stream with bounded buffers; terminal scrollback is limited.

## Roadmap

1. **Foundation** — Tauri/Next.js/Rust setup, secure IPC, SSH auth, profiles, sessions.
2. **Remote Development** — Filesystem, terminal, file ops, port forwarding, workspaces.
3. **Database Management** — Connections, SSH tunnels, explorers, SQL editor, history.
4. **Infrastructure** — Docker, Kubernetes, monitoring.
5. **Advanced DX** — Sync, recovery, performance, UX.
6. **Production** — Security/cross-platform testing, benchmarks, docs, packaging.

## Rules to Code By

- Read the structure and specs first; don't duplicate services.
- TypeScript strict, no `any`, explicit types.
- Rust owns backend/system work; keep frontend/backend separate.
- Handle errors explicitly; no silent failures.
- No hardcoded secrets or environment-specific values.
- Tests for business logic; integration tests for connections.
- No unnecessary dependencies or permissions.
- No placeholder features presented as complete.
- Run type check, lint, and tests before calling it done.

## Definition of Done

Spec matched • Errors handled & cleaned up • Security satisfied • Tests pass • Nothing broken • Docs updated • Remote load and local memory measured • No extra permissions/dependencies.
