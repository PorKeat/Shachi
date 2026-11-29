# Security

Security is implemented from the beginning, not added later. The rules below apply to every feature and every layer.

## SSH Security

- Use a maintained SSH transport (`russh` primary; `ssh2`/libssh2 or system OpenSSH fallback). Never implement SSH cryptography or protocol primitives in application code.
- Verify SSH host keys against known-hosts.
- Never automatically trust unknown hosts.
- Support encrypted private keys.
- Prefer SSH agent integration and keep private keys in secure storage.
- Never store plaintext credentials.
- SSH key credentials store only the key path and display name. Private key contents are never copied into the app database or local storage.
- Key discovery reads only the first 2 KB of files in `~/.ssh` to identify private-key headers and returns names, paths, and types, never key material.
- Pasted private keys are written only to the chosen path with `0600` permissions on Unix, are never overwritten, and are never persisted in app storage or logs.
- Enforce connection, authentication, and command timeouts.
- Limit reconnect attempts and apply backoff.
- Reuse one SSH TCP connection per host and multiplex channels over it.
- Close PTY, SFTP, and forwarding channels on disconnect, tab close, and app exit.
- SSH config import is read-only and bounded. Shachi parses concrete `Host` blocks, ignores wildcard and `Match` blocks, never evaluates `Match exec`, follows `Include` files only inside `~/.ssh`, and never reads private key contents.
- Current implementation: non-interactive verification and capability probes use system OpenSSH with `BatchMode=yes`, `StrictHostKeyChecking=yes`, a clamped timeout, and bounded output. Interactive terminals use a local PTY and `-tt`. If key access fails and the host allows password authentication, Shachi shows a password page and validates it first; the session receives the password through a temporary 0700 `SSH_ASKPASS` script and environment variable, never through command arguments. Passwords are not persisted or logged and are dropped when the terminal unmounts. Unknown or changed host keys show a confirmation page instead of opening the terminal. Host keys must already be present in `known_hosts`, and sessions are killed on pane close and app exit. The `russh` transport remains the target and must preserve the same guarantees.

## Credential Management

- Use operating-system secure credential storage.
- Use Tauri Stronghold or OS keychain integration.
- Separate SSH and database credentials.
- Never store secrets in application configuration files.
- Never expose credentials in logs or error messages.
- Clear sensitive in-memory data when sessions end.

## Remote Execution

- Separate interactive terminals from structured command execution.
- Never expose arbitrary command execution to the frontend.
- Use fixed command templates and validated structured arguments.
- Do not concatenate untrusted input into shell strings.
- Validate operation parameters in Rust before building a command.
- Docker actions validate container names, image references, and port mappings, then shell-quote each argument before passing it to OpenSSH.
- Require confirmation for destructive operations.
- Use least-privilege permissions.
- Do not install agents, daemons, helper services, or persistent scripts on remote hosts.
- Do not run remote commands while the related panel is hidden or idle.
- Batch status reads and enforce timeouts on every structured command.

## Database Security

- Connect local database drivers through SSH `direct-tcpip` tunnels; do not run a database client on the remote host.
- Require confirmation for destructive queries and row deletions.
- Provide query cancellation and execution timeouts.
- Support an explicit read-only mode where the engine allows it; treat read-write as the confirmed, auditable mode.
- Protect sensitive query results and avoid retaining them longer than needed.
- Never log database passwords or full result sets.

## Network Security

- Use encrypted SSH connections.
- Restrict port forwarding to explicitly configured destinations.
- Prevent unauthorized forwarding to arbitrary hosts.
- Detect local port conflicts.
- Close tunnels when their associated sessions terminate.

## Desktop Application Security

- Apply a strict Tauri capability and permission model.
- Use a restrictive Content Security Policy.
- Minimize frontend-to-backend IPC exposure.
- Validate all IPC inputs in Rust.
- Use typed Tauri commands and channels; do not expose a local HTTP or WebSocket server to the webview.
- Sanitize remote content such as file names, logs, and previews before rendering.
- Avoid unnecessary filesystem, shell, and network permissions.
- Clear secrets from memory with `zeroize` when sessions end.
- Keep dependencies updated and audit for vulnerabilities.

## Resource Safety

- One SSH TCP connection per host; do not open a connection per panel.
- No remote agent, daemon, or persistent helper.
- No polling while the app or feature panel is hidden.
- Monitoring uses batched `/proc` reads at a visible-only interval of 5 seconds or slower.
- Docker and Kubernetes refresh on demand or on a slow interval.
- Bound terminal scrollback, log buffers, and file-transfer memory.
- Use backpressure on Tauri channels and reject unbounded buffering.
- Measure remote `sshd` count and CPU, plus local RSS, before claiming a performance target.

## Checklist for New Features

- [ ] Secrets never touch logs, errors, config files, or SQLite.
- [ ] All IPC input is validated in Rust.
- [ ] Destructive actions require explicit confirmation.
- [ ] Sessions and tunnels clean up on disconnect or exit.
- [ ] SSH channels are multiplexed over one connection per host.
- [ ] No remote agent or daemon was introduced.
- [ ] Remote commands are on-demand, batched, timed out, and paused when hidden.
- [ ] Terminal, log, and transfer buffers are bounded.
- [ ] The required SSH auth matrix was tested for this feature.
- [ ] No new permission or dependency without justification.
- [ ] Tests cover the failure and cleanup paths.

## Related

- [Architecture](architecture.md)
- [Guidelines](guidelines.md)
- [Tech Stack](tech-stack.md)
