# Read Later — Quick Summary

A condensed version of the [documentation](./README.md). Skim this to refresh the project's scope, stack, and rules in a couple of minutes.

## What It Is

PenguDeck is a lightweight, cross-platform desktop app for working on remote Linux servers: files, terminal, databases, Git, Docker, Kubernetes, debugging, monitoring, and port forwarding — all in one place.

**Connect once. Develop, manage, monitor, and troubleshoot remotely.**

## The 10 Features

| #  | Feature                | Highlights                                                        |
| -- | ---------------------- | ----------------------------------------------------------------- |
| 1  | SSH Connection Mgmt    | Password / key / agent auth, host-key verification, reconnection  |
| 2  | Remote File Explorer   | Browse, edit, upload/download, search, watch, open as workspace   |
| 3  | Integrated Terminal    | Interactive shells, multiple sessions, resize, lifecycle mgmt     |
| 4  | Database Management    | PostgreSQL, MySQL/MariaDB, MongoDB, Redis, SSH tunnels, SQL editor |
| 5  | Git Integration        | Branches, commits, status, history, diffs                         |
| 6  | Docker Management      | Containers, images, volumes, networks, logs, container terminal   |
| 7  | Kubernetes Management  | Cluster/namespace explorer, pods, logs, YAML, events, monitoring  |
| 8  | Remote Debugging       | DAP integration, port forwarding, process inspection              |
| 9  | Infrastructure Monitor | CPU, memory, disk, network, processes, health overview            |
| 10 | Port Forwarding        | Local↔remote, multiple sessions, conflict detection               |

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

| Layer           | Choice                                   |
| --------------- | ---------------------------------------- |
| Desktop         | Tauri 2 + Rust                           |
| Frontend        | Next.js App Router + React + TypeScript  |
| Styling / UI    | Tailwind CSS v4, shadcn/ui, Base UI      |
| Motion / Polish | Motion, React Bits, Aceternity (sparingly) |
| Icons           | Lucide                                   |
| State / Data    | Zustand, TanStack Query, TanStack Table  |
| Forms / Charts  | React Hook Form + Zod, Recharts          |
| Local storage   | SQLite                                   |
| Secrets         | Tauri Stronghold / OS keychain           |
| Testing         | Vitest, Playwright, Cargo Test           |
| Tooling         | pnpm, ESLint, Prettier, Tauri Bundler    |

## Security Non-Negotiables

- Verify SSH host keys; never auto-trust unknown hosts.
- Never store or log plaintext credentials; use OS keychain/Stronghold.
- Clear secrets from memory when sessions end.
- Keep interactive terminals separate from structured command execution.
- Validate all IPC input in Rust; strict capabilities and CSP.
- Read-only DB mode, query timeouts, confirmation for destructive actions.
- Close tunnels when their session ends; restrict forwarding destinations.

## Roadmap

1. **Foundation** — Tauri/Next.js/Rust setup, secure IPC, SSH auth, profiles, sessions.
2. **Remote Development** — Filesystem, terminal, file ops, port forwarding, workspaces.
3. **Database Management** — Connections, SSH tunnels, explorers, SQL editor, history.
4. **Infrastructure** — Git, Docker, Kubernetes, monitoring.
5. **Advanced DX** — Remote debugging, sync, recovery, performance, UX.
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

Spec matched • Errors handled & cleaned up • Security satisfied • Tests pass • Nothing broken • Docs updated • Performance acceptable • No extra permissions/dependencies.
