<p align="center">
  <img src="./assets/shachi-icon.png" alt="Shachi" width="96" />
</p>

# Shachi — Documentation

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
| 5  | [Docker](features/docker.md)                         | Containers, images, volumes, networks, logs        |
| 6  | [Kubernetes](features/kubernetes.md)                 | Clusters, pods, deployments, logs, YAML            |
| 7  | [Monitoring](features/monitoring.md)                 | CPU, memory, disk, network, and processes          |
| 8  | [Port Forwarding](features/port-forwarding.md)       | Local↔remote tunnels and conflict detection        |
| 9  | [Known Hosts](features/known-hosts.md)               | Read trusted OpenSSH host keys and fingerprints    |
| 10 | [Activity Logs](features/logs.md)                    | Searchable local SSH and host activity             |
| 11 | [SSH Keys](features/ssh-keys.md)                     | Reusable key paths shared across hosts             |

## Quick Start

The desktop app runs as a Tauri 2 shell with real OpenSSH-backed terminal sessions and host-key verification. See the [Desktop UI guide](../apps/desktop/README.md) to run it. SFTP, Docker, Kubernetes, monitoring, and the project workspace still use preview data while their transports are built. Database connections are not connected yet and start empty.
