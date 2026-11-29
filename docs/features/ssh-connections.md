# SSH Connection Management

Securely connect to remote Linux servers and keep sessions healthy.

## Capabilities

- Password, private key, and SSH agent authentication.
- Multiple server connection profiles.
- SSH host-key verification.
- Connection status and automatic reconnection with backoff.
- Connecting opens Project, Terminal, and SFTP workspace tabs in that order.
- Connecting keeps the sidebar open and pins the host in a compact card with its OS mark, address, latency, and disconnect action.
- Host features open in a dedicated workspace tab bar below the top bar: Project, Terminal, SFTP, Monitoring, Databases, Docker, Kubernetes, and Port forwarding. Each tab can be closed independently.
- The sidebar stays stable while switching features. It groups every host feature under **This host** and app-level pages under **General**.
- The sidebar can be collapsed independently of the workspace tabs.
- Docker and Kubernetes only appear when the connected host supports them.
- Databases is available only while connected and scans the host for PostgreSQL, MySQL/MariaDB, Redis, and MongoDB.
- Terminal sessions stay mounted while another workspace tab is active, and close when the terminal tab closes.
- Disconnect closes every host tab, clears the workspace host, and returns to Hosts.
- Host-scoped tabs, sidebar entries, and command-palette entries are hidden when no host is connected.
- A host shows online only while an SSH session or SFTP workspace is active. Closing the workspace or restarting the app returns it to offline, while the last successful connection time is kept and shown on host cards and the inspector.
- Capability probes update the remote OS and distribution, but never change the host's online status.
- Settings opens inside the main area with its own secondary navigation instead of replacing the sidebar.
- Connection timeout and session management.
- Host profiles start empty; no seeded fixture hosts are loaded.
- Profiles created in the app persist locally and are rehydrated on launch.
- Hosts can be imported from pasted `user@host` lines or selected from `~/.ssh/config`.
- Imported and alias-named profiles sync their alias, user, port, and key from `~/.ssh/config` on launch. This keeps `IdentityFile` and `IdentitiesOnly` effective and avoids overriding the config user with the local account name.
- Duplicate `Host` blocks for the same alias merge like OpenSSH: a shared block such as `Host mail drive` followed by `Host drive` still contributes the later user and key.
- Saving a host in the editor pins its values. Later SSH config syncs skip pinned profiles, so manual edits survive relaunches.
- SSH key credentials are reusable path-based entries with a display name. The host editor lists them in a dropdown, and the dedicated [SSH Keys](ssh-keys.md) page supports adding paths, importing private keys from `~/.ssh`, renaming, and deleting them. Multiple hosts can select the same key.
- Selecting a key passes `-i <path>` and `-o IdentitiesOnly=yes` to OpenSSH, SFTP, monitoring, and database probes. Only the path is stored; private key contents remain on disk. Key paths beginning with `~/` are expanded at connection time.
- SSH config import is read-only: concrete `Host` entries are previewed, selected explicitly, and imported as local profiles. Wildcard and `Match` blocks are skipped.
- One multiplexed SSH connection per host (planned; the current build opens a PTY-backed OpenSSH process per terminal pane).
- Interactive authentication is preflighted before the terminal opens. Password-required hosts get a dedicated password page, and host-key issues get a confirmation page instead of a raw terminal prompt.
- Session passwords are validated, passed to OpenSSH through a temporary askpass helper, and never written to logs, arguments, or persistent storage.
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
