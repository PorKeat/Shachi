<p align="center">
  <img src="./assets/pengudeck-icon.png" alt="PenguDeck" width="96" />
</p>

# PenguDeck — Documentation

A unified desktop platform for remote development, database management, and infrastructure operations.

## Start Here

| Guide                                        | What It Covers                              |
| -------------------------------------------- | ------------------------------------------- |
| [Overview](overview.md)                      | Product summary and feature map             |
| [Architecture](architecture.md)              | Layers, data flow, and design principles    |
| [Tech Stack](tech-stack.md)                  | Frameworks, libraries, and tooling          |
| [Security](security.md)                      | Security rules for every layer              |
| [Brand](brand.md)                            | Logo, colors, and asset usage               |
| [Project Structure](project-structure.md)    | Repository layout and module boundaries     |
| [Roadmap](roadmap.md)                        | Delivery phases from foundation to release  |
| [Guidelines](guidelines.md)                  | Contributor rules and definition of done    |
| [Read Later](read-later.md)                  | Condensed refresher of the whole project    |
| [Desktop UI](../apps/desktop/README.md)      | Run and review the UI preview               |

## Features

| #  | Feature                                              | Summary                                            |
| -- | ---------------------------------------------------- | -------------------------------------------------- |
| 1  | [SSH Connections](features/ssh-connections.md)       | Authentication, profiles, host verification        |
| 2  | [File Explorer](features/file-explorer.md)           | Browse, edit, transfer, and search remote files    |
| 3  | [Terminal](features/terminal.md)                     | Interactive shells with multiple sessions          |
| 4  | [Databases](features/databases.md)                   | PostgreSQL, MySQL/MariaDB, MongoDB, Redis           |
| 5  | [Git](features/git.md)                               | Branches, commits, history, and diffs              |
| 6  | [Docker](features/docker.md)                         | Containers, images, volumes, networks, logs        |
| 7  | [Kubernetes](features/kubernetes.md)                 | Clusters, pods, deployments, logs, YAML            |
| 8  | [Remote Debugging](features/remote-debugging.md)     | DAP sessions, forwarding, process inspection       |
| 9  | [Monitoring](features/monitoring.md)                 | CPU, memory, disk, network, and processes          |
| 10 | [Port Forwarding](features/port-forwarding.md)       | Local↔remote tunnels and conflict detection        |

## Quick Start

The first UI milestone is implemented in [`apps/desktop`](../apps/desktop/README.md) and runs with `pnpm dev`. It uses mock data; the Tauri 2 shell and Rust service layer are next.
