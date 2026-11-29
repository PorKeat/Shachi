# SSH Connection Management

Securely connect to remote Linux servers and keep sessions healthy.

## Capabilities

- Password, private key, and SSH agent authentication.
- Multiple server connection profiles.
- SSH host-key verification.
- Connection status and automatic reconnection with backoff.
- Connecting opens Project, Terminal, and SFTP workspace tabs in that order.
- Disconnect closes all remote workspace tabs and returns to Hosts.
- Infrastructure navigation is hidden until a workspace is open and disappears when every workspace tab is closed.
- Connection timeout and session management.
- Host profiles start empty; no seeded fixture hosts are loaded.
- Profiles created in the app persist locally and are rehydrated on launch.
- Hosts can be imported from pasted `user@host` lines or selected from `~/.ssh/config`.
- SSH config import is read-only: concrete `Host` entries are previewed, selected explicitly, and imported as local profiles. Wildcard and `Match` blocks are skipped.
- One multiplexed SSH connection per host (planned; the current build opens a PTY-backed OpenSSH process per terminal pane).
- Interactive authentication, including password prompts, works through the terminal PTY.
- Capability detection runs a fixed read-only probe over OpenSSH batch mode for Docker, kubectl, and the remote OS/distribution; results are cached per app session.
- First-use host-key approval UI is not implemented yet; unknown host keys are rejected.
- `Include` files are followed only when they resolve inside `~/.ssh`; private key contents are never read.

## Rules

- Verify host keys against known-hosts and never auto-trust unknown hosts.
- Support encrypted private keys and prefer agent integration.
- Store credentials only in secure storage, never in config or SQLite.
- Enforce connection, authentication, and command timeouts.
- Reuse one SSH TCP connection per host and multiplex terminal, SFTP, exec, and forwarding channels over it.
- Use `russh` + `russh-sftp` as the primary transport, with `ssh2`/libssh2 or system OpenSSH as a fallback behind the transport trait.
- Do not install an agent or helper service on the remote server.
- Close PTY, SFTP, and forwarding channels on disconnect, tab close, and app exit.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#ssh-security)
- [Terminal](terminal.md)
- [File Explorer](file-explorer.md)
- [Known Hosts](known-hosts.md)
- [Activity Logs](logs.md)
- [Port Forwarding](port-forwarding.md)
