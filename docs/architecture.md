# Architecture

The application uses a layered architecture. Each layer has one job, and dependencies point downward: UI calls the frontend, the frontend calls Rust through Tauri, and Rust owns all transport and remote work.

## Layers

```
┌──────────────────────────────────────────────┐
│                 Application UI               │
│                                              │
│ Explorer | Terminal | Database               │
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
│ Commands | Channels/Events | Capabilities    │
│ Application Lifecycle | Secure IPC           │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                 Rust Backend                 │
│                                              │
│ Connection Manager | Session Manager         │
│ SSH | SFTP | PTY | Database | Monitoring     │
│ Docker | Kubernetes | Port Forwarding        │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                Transport Layer               │
│                                              │
│ SSH Authentication | PTY | Exec | SFTP       │
│ direct-tcpip | Known-hosts verification      │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│              Remote Environment              │
│                                              │
│ sshd | shell | filesystem | processes        │
│ Short-lived, on-demand commands only         │
└──────────────────────────────────────────────┘
```

| Layer               | Responsibility                                                       |
| ------------------- | -------------------------------------------------------------------- |
| Application UI      | Feature screens, panels, dialogs, and user input                     |
| Frontend            | React components, routing, client state, and query caching           |
| Tauri 2 Runtime     | Typed commands, streaming channels, lifecycle, and the secure IPC boundary |
| Rust Backend        | Connection/session managers and one service per feature              |
| Transport           | SSH authentication, channels, SFTP, and TCP forwarding               |
| Remote Environment  | The Linux server and everything running on it                        |

## Principles

- **Modular:** Each feature owns its service and its responsibilities.
- **Separation of concerns:** UI components never contain SSH or database logic.
- **Lightweight:** Stay resource-efficient and avoid unnecessary runtime dependencies.
- **Remote-light:** No agents, no daemons, and no unnecessary remote processes.
- **Transport abstraction:** Services depend on interfaces, not a specific SSH implementation.
- **Extensible:** Adding a database engine or infrastructure provider should not require rewrites.
- **Testable:** Core logic can be tested without the UI.
- **Reliable:** Disconnections, timeouts, and interrupted operations are handled consistently.

## Transport and connection model

The transport layer uses one SSH connection per host, with multiple channels over that connection.

| Channel | Use |
| ------- | --- |
| PTY/channel request | Interactive terminal tabs |
| Exec channel | Short structured commands |
| SFTP subsystem | File browsing and transfers |
| `direct-tcpip` | Port forwarding and database tunnels |

Rules:

- One SSH session per host. Do not open a separate SSH connection for terminal, SFTP, Docker, Kubernetes, monitoring, and database panels.
- One PTY per open terminal tab. Close the PTY when the tab closes.
- Reuse the SFTP subsystem. Do not create a new subsystem per file operation.
- Use `direct-tcpip` for local port forwarding and database access.
- Keep the SSH transport behind a trait so the library can change without touching feature services.
- Verify host keys against known-hosts before opening any session.
- Close channels and local listeners on disconnect, tab close, and app exit.

### SSH library decision

- Primary: `russh` + `russh-sftp`, running on Tokio.
- Fallback: `ssh2`/libssh2 or system OpenSSH when an authentication or configuration feature is not supported by the primary transport.
- Current implementation: `OpenSshTransport` in `src-tauri/src/transport/openssh.rs` verifies authentication and runs fixed capability probes with system OpenSSH, batch mode, strict host-key checking, a clamped timeout, and bounded output. Interactive terminals use `portable-pty` with `-tt` and are managed by `services/session.rs`; sessions are capped, killed on pane close, and drained on app exit. The `russh` transport will replace these processes behind the transport boundary.
- Do not implement SSH cryptography or protocol primitives in application code.
- Validate the auth matrix before release: password, private key, agent, keyboard-interactive/2FA, FIDO, ProxyJump, certificates, and known-hosts.

## Rust backend layout

```
src-tauri/src/
├── commands/            # Thin typed IPC entry points
├── services/
│   ├── ssh/             # Profiles, authentication, connection lifecycle
│   ├── terminal/        # PTY channels, resize, scrollback boundaries
│   ├── sftp/            # Listings, reads/writes, transfers
│   ├── forwarding/      # Local listeners and direct-tcpip channels
│   ├── database/        # Driver connections over SSH tunnels
│   ├── monitoring/      # Batched /proc sampling
│   ├── docker/          # On-demand Docker operations
│   └── kubernetes/      # On-demand cluster operations
├── transport/           # SSH/SFTP/forwarding abstractions
├── security/            # Known hosts, keychain, zeroize, validation
├── state/               # Connection and session managers
├── events/              # Streamed channels and event contracts
└── lib.rs
```

Command handlers stay thin. They validate input, delegate to a service, and return typed responses or open a stream. Business logic lives in services, not in Tauri commands or React components.

## Remote-light contract

The remote server must only see standard SSH usage: `sshd`, the user's shell, and short-lived commands.

- No installed agent, daemon, helper service, database, or persistent script.
- No remote commands while the app is idle or the feature panel is hidden.
- Monitoring samples `/proc/stat`, `/proc/meminfo`, `/proc/net/dev`, and `df -P` in one short command no more than every 5 seconds while visible.
- `ps` runs on demand, not on every monitoring tick.
- Docker and Kubernetes use on-demand refresh or a slow interval. Avoid frequent `docker ps` and `kubectl get` spawns.
- Prefer local `kubectl` with a copied kubeconfig when network reachability permits.
- Database clients run locally and connect through an SSH tunnel. Do not run a database client on the remote host.
- Structured commands use non-login shells or direct executables where possible. Avoid `bash -lc` unless login environment loading is required.
- No full-file buffering for SFTP. Use chunked reads/writes with backpressure.
- Terminal streams are binary and bounded. Trim scrollback and log buffers.
- Keep-alive intervals stay in the 30–60 second range. Do not reconnect aggressively.

## Data Flow

1. A UI action calls a frontend service.
2. The frontend service invokes a typed Tauri command.
3. Rust validates all input and delegates to a feature service.
4. The service reuses an existing SSH connection or opens one connection for the host.
5. The service opens the required channel: PTY, exec, SFTP, or `direct-tcpip`.
6. Streaming data (terminal bytes, logs, metrics, transfer progress) arrives through Tauri channels with backpressure.
7. The frontend renders bounded state and releases channels when the view closes.

## Performance and resource rules

- Use binary terminal channels, not JSON or base64.
- Apply backpressure. A slow consumer must not cause unbounded buffering in Rust.
- Virtualize large logs, tables, and file lists.
- Cache static metadata; refresh remote data on demand.
- Pause monitoring and background refreshes when the window or panel is hidden.
- Keep local history in SQLite, not in unbounded in-memory arrays.
- Benchmark on a 1 vCPU / 512 MB remote target and measure:
  - remote `sshd` process count
  - remote CPU and memory while idle and during monitoring
  - local RSS with one, five, and ten terminal tabs
  - SFTP throughput and memory for large files

## Related

- [Tech Stack](tech-stack.md)
- [Project Structure](project-structure.md)
- [Security](security.md)
