# Roadmap

Six phases take the project from an empty shell to a distributable desktop app. Finish each phase before expanding scope.

> **Status:** The UI milestone, Tauri 2 shell, typed IPC foundation, and native SSH authentication verification are implemented. `russh` transport, terminal/SFTP/forwarding channels, and session reuse are next.

| Phase | Focus                 | Outcome                                      |
| ----- | --------------------- | -------------------------------------------- |
| 1     | Foundation            | Secure app shell with working SSH sessions   |
| 2     | Remote Development    | Files, terminal, forwarding, workspaces      |
| 3     | Database Management   | Tunnels, explorers, SQL editor, history      |
| 4     | Infrastructure        | Docker, Kubernetes, monitoring               |
| 5     | Advanced Experience   | Sync, recovery, performance                  |
| 6     | Production Readiness  | Security, testing, benchmarks, packaging     |

## Phase 1 — Foundation

- Tauri 2 application initialization.
- Next.js and React frontend setup.
- Rust backend setup.
- Application architecture.
- Secure IPC communication.
- SSH connection management with a transport trait.
- Authentication and host verification against known-hosts.
- Connection profiles.
- Remote session lifecycle with one multiplexed connection per host.
- Remote-light contract: no agents, bounded buffers, timeouts, and no idle polling.

## Phase 2 — Remote Development

- Remote filesystem.
- Integrated terminal.
- File operations.
- Port forwarding.
- Multiple remote sessions.
- Remote workspace integration.

## Phase 3 — Database Management

- Database connection management.
- SSH tunnel integration.
- Database explorers.
- SQL query editor.
- Query results and history.

## Phase 4 — Infrastructure Management

- Docker management.
- Kubernetes management.
- Infrastructure monitoring.

## Phase 5 — Advanced Developer Experience

- Advanced file synchronization.
- Connection recovery.
- Performance optimization.
- Improved user experience.

## Phase 6 — Production Readiness

- Security testing.
- Cross-platform testing.
- Automated integration tests.
- Performance benchmarking.
- Documentation.
- Desktop application packaging and distribution.

## Related

- [Features](README.md#features)
- [Guidelines](guidelines.md)
- [Security](security.md)
