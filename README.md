<p align="center">
  <img src="docs/assets/shachi-icon.png" alt="Shachi" width="120" />
</p>

<h1 align="center">Shachi</h1>

<p align="center"><strong>The command deck for remote Linux.</strong></p>

Shachi is a unified desktop platform for remote development, database management, and infrastructure operations on Linux servers. SSH, files, terminals, databases, Docker, Kubernetes, monitoring, and port forwarding in one lightweight app.

## UI Preview

![Shachi hosts](docs/assets/shachi-ui.png)

![Shachi dual-pane SFTP](docs/assets/shachi-sftp.png)

![Shachi project workspace](docs/assets/shachi-workspace.png)

![Shachi multi-connection database workspace](docs/assets/shachi-database.png)

The first UI milestone is implemented in [`apps/desktop`](apps/desktop/): a clean, Termius-inspired command deck with Inter typography, a 16px minimum type scale, and JetBrains Mono for code and terminal content, resizable panes across Project, SFTP, and Databases, an SFTP-first tab bar with the Project tab appearing after connection, closable SFTP and terminal tabs, project and member management, an animated connection flow, multi-account database connections, and themes that update the whole terminal. The Tauri 2 desktop shell and native Rust command layer are in place. Interactive SSH terminals, authentication verification, and fixed capability probes are implemented. SFTP, databases, Docker, Kubernetes, monitoring, and forwarding remain fixture-backed while they migrate one feature at a time; multiplexed sessions are next.

## Run the UI

```bash
cd apps/desktop
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Native desktop shell:

```bash
pnpm tauri:dev
```

## Documentation

Start with the [documentation index](docs/README.md).

| Guide                                      | Purpose                                          |
| ------------------------------------------ | ------------------------------------------------ |
| [Overview](docs/overview.md)               | Product summary and feature map                  |
| [Architecture](docs/architecture.md)       | Layers and design principles                     |
| [Security](docs/security.md)               | Security rules for every layer                   |
| [Brand](docs/brand.md)                     | Logo, colors, and asset usage                    |
| [Roadmap](docs/roadmap.md)                 | Delivery phases                                  |
| [Read Later](docs/read-later.md)           | Condensed summary of the whole project           |

## Status

- UI shell, command palette, and all primary screens are implemented.
- Host profiles and snippets are no longer seeded; they start empty and persist locally.
- Interactive SSH terminals, authentication verification, and fixed capability probes are implemented in the native Tauri app.
- Other remote datasets remain fixture-backed while features migrate one at a time.
- End-to-end coverage: 32 UI scenarios and 6 native command/PTY scenarios.
- Next: `russh` transport, multiplexed terminal/SFTP/forwarding channels, binary session streaming, and connection reuse per host.
