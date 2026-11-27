# Overview

PenguDeck is a desktop application for working on remote Linux servers without switching tools. Connect once, then manage files, run commands, query databases, operate Docker and Kubernetes, debug applications, and monitor infrastructure from a single window.

The project is built to stay modular, secure, lightweight, and extensible over the long term.

## What You Can Do

| Area              | Capability                                                    |
| ----------------- | ------------------------------------------------------------- |
| Connect           | Password, private key, and SSH agent authentication           |
| Files             | Browse, edit, upload, download, search, and watch remote files |
| Terminal          | Interactive remote shells, multiple sessions, resizing        |
| Databases         | PostgreSQL, MySQL/MariaDB, MongoDB, Redis over SSH tunnels    |
| Git               | Status, branches, commits, history, and diffs                 |
| Docker            | Containers, images, volumes, networks, logs, terminals        |
| Kubernetes        | Clusters, namespaces, pods, deployments, logs, YAML, events   |
| Debugging         | Debug Adapter Protocol sessions, port forwarding              |
| Monitoring        | CPU, memory, disk, network, processes, system health          |
| Port Forwarding   | Local-to-remote, remote-to-local, conflict detection          |

Each area has its own specification in [features/](features/).

## How It Fits Together

```
UI → Next.js/React → Tauri 2 IPC → Rust services → SSH/SFTP/TCP → Linux server
```

The frontend renders state and collects input. All system access and remote operations live in Rust. See [Architecture](architecture.md) for the full model.

## Documents

- [Architecture](architecture.md)
- [Tech Stack](tech-stack.md)
- [Security](security.md)
- [Project Structure](project-structure.md)
- [Roadmap](roadmap.md)
- [Guidelines](guidelines.md)

## Vision

Build a unified remote development and infrastructure management experience in a lightweight, secure, cross-platform desktop application.

**Connect once. Develop, manage, monitor, and troubleshoot remotely.**
