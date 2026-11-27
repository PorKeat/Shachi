# Architecture

The application uses a layered architecture. Each layer has one job, and dependencies point downward: UI calls the frontend, the frontend calls Rust through Tauri, and Rust owns all transport and remote work.

## Layers

```
┌──────────────────────────────────────────────┐
│                 Application UI               │
│                                              │
│ Explorer | Terminal | Database | Git         │
│ Docker | Kubernetes | Monitoring             │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│              Frontend Application            │
│                                              │
│ React | Next.js App Router | TypeScript      │
│ State Management | UI Components             │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                Tauri 2 Runtime               │
│                                              │
│ Command Interface | Event System             │
│ Application Lifecycle | Secure IPC           │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                 Rust Backend                 │
│                                              │
│ Connection Manager | Session Manager         │
│ SSH | Filesystem | Terminal | Database       │
│ Docker | Kubernetes | Monitoring             │
│ Security | Port Forwarding                   │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                Transport Layer               │
│                                              │
│ SSH Authentication | SSH Channels            │
│ SFTP | TCP Forwarding | Network Connections  │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│              Remote Environment              │
│                                              │
│ Linux Server                                 │
│ Shell | Filesystem | Processes               │
│ Docker | Kubernetes | Databases              │
└──────────────────────────────────────────────┘
```

| Layer               | Responsibility                                                       |
| ------------------- | -------------------------------------------------------------------- |
| Application UI      | Feature screens, panels, dialogs, and user input                     |
| Frontend            | React components, routing, client state, and query caching           |
| Tauri 2 Runtime     | Typed commands, events, lifecycle, and the secure IPC boundary       |
| Rust Backend        | Connection/session managers and one service per feature              |
| Transport           | SSH authentication, channels, SFTP, and TCP forwarding               |
| Remote Environment  | The Linux server and everything running on it                        |

## Principles

- **Modular:** Each feature owns its service and its responsibilities.
- **Separation of concerns:** UI components never contain SSH or database logic.
- **Lightweight:** Stay resource-efficient and avoid unnecessary runtime dependencies.
- **Transport abstraction:** Services depend on interfaces, not a specific SSH implementation.
- **Extensible:** Adding a database engine or infrastructure provider should not require rewrites.
- **Testable:** Core logic can be tested without the UI.
- **Reliable:** Disconnections, timeouts, and interrupted operations are handled consistently.

## Data Flow

1. A UI action calls a frontend service.
2. The frontend service invokes a typed Tauri command.
3. Rust validates the input and delegates to a feature service.
4. The service uses the transport layer to reach the remote server.
5. Results return as command responses; streaming data (logs, terminal output, metrics) arrives as events.
6. The frontend updates state and re-renders.

## Related

- [Tech Stack](tech-stack.md)
- [Project Structure](project-structure.md)
- [Security](security.md)
