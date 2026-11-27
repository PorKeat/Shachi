<p align="center">
  <img src="docs/assets/pengudeck-icon.png" alt="PenguDeck" width="120" />
</p>

<h1 align="center">PenguDeck</h1>

<p align="center"><strong>The command deck for remote Linux.</strong></p>

PenguDeck is a unified desktop platform for remote development, database management, and infrastructure operations on Linux servers. SSH, files, terminals, databases, Git, Docker, Kubernetes, monitoring, and port forwarding in one lightweight app.

## UI Preview

![PenguDeck hosts](docs/assets/pengudeck-ui.png)

![PenguDeck dual-pane SFTP](docs/assets/pengudeck-sftp.png)

![PenguDeck project workspace](docs/assets/pengudeck-workspace.png)

![PenguDeck multi-connection database workspace](docs/assets/pengudeck-database.png)

The first UI milestone is implemented in [`apps/desktop`](apps/desktop/): a clean, Termius-inspired command deck with Inter typography, a 16px minimum type scale, and JetBrains Mono for code and terminal content, resizable panes across Project, SFTP, and Databases, an SFTP-first tab bar with the Project tab appearing after connection, closable SFTP and terminal tabs, project and member management, an animated connection flow, multi-account database connections, and themes that update the whole terminal. It runs in the browser with deterministic mock data while the Tauri 2 and Rust backend are wired next.

## Run the UI

```bash
cd apps/desktop
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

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

- UI shell, command palette, and all primary screens are implemented with mock data.
- Next: Tauri 2 shell, typed IPC contracts, real SSH sessions, and the Rust service layer.
