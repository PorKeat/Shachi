# Project Structure

The repository is a pnpm workspace with one desktop app, shared packages, tests, docs, and brand assets.

```
shachi/
├── apps/
│   └── desktop/
│       ├── src/
│       │   ├── app/                 # Next.js App Router routes
│       │   ├── components/          # Shared presentational components
│       │   ├── features/            # One folder per product area
│       │   │   ├── connections/
│       │   │   ├── explorer/
│       │   │   ├── terminal/
│       │   │   ├── database/
│       │   │   ├── docker/
│       │   │   ├── kubernetes/
│       │   │   └── monitoring/
│       │   ├── hooks/
│       │   ├── lib/
│       │   ├── stores/
│       │   ├── services/
│       │   └── types/
│       │
│       ├── src-tauri/
│       │   ├── src/
│       │   │   ├── commands/        # Thin IPC entry points
│       │   │   ├── services/        # Feature business logic
│       │   │   ├── transport/       # SSH trait, SFTP, direct-tcpip
│       │   │   ├── security/        # Keys, credentials, validation
│       │   │   ├── state/           # Sessions, connections, app state
│       │   │   ├── events/          # Streamed events to the frontend
│       │   │   └── lib.rs
│       │   ├── capabilities/        # Tauri permissions
│       │   ├── icons/
│       │   ├── Cargo.toml
│       │   └── tauri.conf.json
│       │
│       ├── package.json
│       └── tsconfig.json
│
├── brand/
│   ├── source/
│   │   ├── shachi-icon.png        # Supplied 1024px orca master
│   │   └── shachi-icon-rounded.png # Generated rounded tile
│   ├── shachi-icon.png            # 1024px app icon
│   ├── shachi-icon-rounded.png    # Rounded web/UI tile
│   ├── shachi-mark.png            # 512px icon mark
│   ├── favicon.ico
│   ├── apple-touch-icon.png
│   └── shachi.icns
│
├── packages/
│   ├── shared/                      # Cross-cutting utilities
│   ├── types/                       # Shared TypeScript contracts
│   └── ui/                          # Design system components
│
├── scripts/
│   └── prepare-shachi-assets.py      # Reproducible icon export
│
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── security/
│
├── docs/
│   ├── README.md
│   ├── overview.md
│   ├── architecture.md
│   ├── tech-stack.md
│   ├── security.md
│   ├── brand.md
│   ├── project-structure.md
│   ├── roadmap.md
│   ├── guidelines.md
│   ├── read-later.md
│   ├── assets/
│   │   ├── shachi-icon.png
│   │   └── shachi-mark.png
│   └── features/
│
├── package.json
├── pnpm-workspace.yaml
├── .gitignore
└── README.md
```

## Where Code Belongs

| Path                        | Put Here                                              |
| --------------------------- | ----------------------------------------------------- |
| `src/app`                   | Routes and layouts only                               |
| `src/components`            | Reusable UI with no remote logic                      |
| `src/features/<area>`       | Screens, hooks, and services for one feature          |
| `src/services`              | Frontend calls into Tauri commands                    |
| `src/stores`                | Zustand stores for client state                       |
| `src-tauri/commands`        | Validate input, then delegate                         |
| `src-tauri/services`        | Business logic and orchestration                      |
| `src-tauri/transport`       | Connection and protocol abstractions                  |
| `packages/types`            | Contracts shared by frontend and backend              |
| `brand`                     | Source and exported logo/icon assets                  |
| `scripts`                   | Repository automation such as asset generation        |
| `docs/assets`               | Images referenced by documentation                    |

## Rules

- Feature code stays inside its feature folder until it is genuinely shared.
- Command handlers stay thin; business logic lives in services.
- Shared packages must not import app-specific code.
- The SSH transport stays behind a trait; feature services never depend on a concrete SSH library.
- One SSH connection is shared per host; terminal, SFTP, exec, and forwarding use channels over it.
- Streaming terminal/log output uses Tauri channels, not a local HTTP/WebSocket server.
- The tree is a target, not a license to create empty folders. Add folders when they have a purpose.

## Related

- [Architecture](architecture.md)
- [Guidelines](guidelines.md)
