# Tech Stack

The stack favors local-first operation, memory safety, a small desktop footprint, and minimal impact on remote servers.

## Core

| Category             | Technology                          |
| -------------------- | ----------------------------------- |
| Web Framework        | Next.js App Router                  |
| Desktop Framework    | Tauri 2                             |
| Desktop Backend      | Rust (stable)                       |
| Async Runtime        | Tokio                               |
| SSH Transport        | `russh` + `russh-sftp` (primary)    |
| SSH Fallback         | `ssh2` / libssh2 or system OpenSSH  |
| UI Library           | React                               |
| Language             | TypeScript                          |
| Styling              | Tailwind CSS v4                     |
| Components           | shadcn/ui (local)                   |
| Component Primitives | Radix UI                            |
| Animations           | Motion                              |
| UI Effects           | Motion-based only                   |
| Advanced Effects     | Not currently used                  |
| Icons                | Phosphor Icons                      |
| State Management     | Zustand                             |
| Data Fetching        | Tauri commands + local data layer   |
| Tables               | shadcn Table                        |
| Forms                | Controlled React forms              |
| Charts               | Custom SVG charts                   |
| Package Manager      | pnpm                                |

## Supporting

| Category                | Technology                              |
| ----------------------- | --------------------------------------- |
| IPC                     | Tauri commands + channels/events        |
| Terminal Renderer       | xterm.js                                |
| Local Terminal          | `portable-pty`                          |
| Code Editor             | CodeMirror 6                            |
| Remote Databases        | `sqlx`, `redis`, `mongodb`              |
| Local Database          | SQLite via `rusqlite` or `sqlx`         |
| Secure Storage          | Tauri Stronghold / OS keychain          |
| Secret Hygiene          | `zeroize`                               |
| Known Hosts             | OpenSSH known-hosts verification        |
| External HTTP           | Fetch API                               |
| Real-time Communication | Tauri channels/events                   |
| Testing                 | Playwright e2e, Cargo test              |
| Code Quality            | ESLint, `cargo clippy`, `cargo fmt`     |
| Build & Packaging       | Tauri Bundler                           |

## Testing layers

- **UI e2e:** Playwright runs the production export against a controllable bridge that mirrors the Tauri invoke/event surface. It covers hosts, terminal I/O, resize, split panes, capability gating, snippets, persistence, and error states, and fails on browser console errors.
- **Native e2e:** `src-tauri/tests/session_e2e.rs` builds a mock Tauri app with the real command handlers, session manager, event emitters, and PTY code. A temporary `ssh` executable provides deterministic shell and failure behavior.
- **Real transport checks:** the OpenSSH argument and host-key path is validated against a temporary sshd container; this is not part of the default CI because it requires Docker.

Run `pnpm e2e` from `apps/desktop` for both suites. See `apps/desktop/e2e/README.md` for coverage and boundaries.

## SSH library policy

`russh` is the primary transport because it is pure Rust, async-friendly, memory-safe, and fits Tauri without a C dependency.

Current implementation: the native backend uses the **system OpenSSH fallback**. Authentication verification and capability probes run with `BatchMode=yes`, `StrictHostKeyChecking=yes`, bounded output, and a timeout. Interactive terminals run OpenSSH under a local PTY with `-tt`, so password and keyboard-interactive prompts work. Unknown host keys are rejected. Terminal output currently crosses the Tauri bridge as base64-encoded event chunks; binary channels are the next optimization. The transport trait is in place for the `russh` replacement.

Before release, validate the full authentication matrix:

- Private key authentication
- OpenSSH agent authentication
- Password authentication
- Keyboard-interactive / 2FA
- Encrypted private keys
- FIDO/security keys
- ProxyJump
- SSH certificates
- Known-hosts verification

If `russh` does not cover a required flow, keep the transport layer behind a Rust trait and switch to `ssh2`/libssh2 or system OpenSSH rather than compromising the auth flow.

Do not implement SSH cryptography or protocol primitives in application code. Use a maintained SSH library and Rust TLS/crypto libraries.

## Remote-light contract

Shachi must not install an agent, daemon, database, or helper service on the remote server.

- Use **one SSH TCP connection per host** and multiplex terminal, SFTP, exec, and forwarding channels over it.
- Run **one PTY per open terminal tab** and close the shell when the tab closes.
- Use the **SFTP subsystem** over the same connection; do not open a separate SSH connection per file operation.
- Use **`direct-tcpip`** for port forwarding and database tunnels.
- No remote commands while a panel is hidden, minimized, or disconnected.
- Monitoring is batched and sampled at most every 5 seconds while visible.
- Read `/proc` directly for CPU, memory, and network metrics; do not run `top` in a loop.
- Run `ps` on demand, not on every monitoring tick.
- Docker and Kubernetes refresh on demand or on a slow interval, never on a tight poll.
- Prefer local `kubectl` with a copied kubeconfig and SSH/API reachability when practical. Remote `kubectl` is allowed only on demand because it is relatively heavy.
- Use local database drivers through an SSH tunnel. Do not run a database client on the remote server.
- Batch shell reads into one short command. Avoid `bash -lc` for structured operations when a non-login shell or direct executable is enough.
- Bound terminal scrollback, log buffers, and table rows. Stream and virtualize rather than retaining everything.

## Resource expectations

Tauri is lighter than Electron, but it is not a zero-cost native terminal. The system webview, React, xterm.js, CodeMirror, charts, and file transfers still consume local memory.

Targets:

- One persistent SSH connection per host, not one per panel.
- No remote process caused by Shachi while the app is idle.
- No full-file buffering for SFTP; use chunked transfers with backpressure.
- Binary terminal streaming through Tauri channels, not JSON/base64 payloads.
- Virtualized logs and tables.
- Bounded terminal scrollback and log history.
- Monitoring paused when not visible.

Benchmark on a constrained target such as **1 vCPU / 512 MB** and verify remote `sshd` process count, remote CPU, and local memory with one, five, and ten terminal tabs open.

## Usage Notes

- **TypeScript** runs in strict mode with explicit types; `any` is avoided.
- **Zustand** holds client/UI state; TanStack Query is planned for remote collections.
- **Zod** schemas are planned for forms and to mirror Rust-side IPC validation.
- **Motion** is the approved animation library. shadcn/Radix primitives use CSS transitions that respect reduced-motion preferences.
- **SQLite** is the target store for local metadata such as history and future profiles. Host profiles currently persist through the webview local-storage adapter and will move behind the same repository boundary when the SQLite layer lands. Never store secrets there.
- **Stronghold / OS keychain** stores credentials and keys outside the app database.
- **Tauri channels/events** are the local streaming boundary. WebSocket is not used for local IPC.

## Related

- [Architecture](architecture.md)
- [Security](security.md)
- [Project Structure](project-structure.md)
