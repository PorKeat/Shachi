# Database Management

Connect to remote databases through SSH tunnels and work with them in place.

## Supported Engines

- PostgreSQL.
- MySQL and MariaDB.
- MongoDB.
- Redis.

## Capabilities

- SSH tunnel-based connectivity.
- Database and schema explorer.
- SQL query editor.
- Query history and results viewer.
- Read-write query and row editing with confirmation for destructive actions.
- Optional read-only mode where the engine and connection allow it.

## Current state

- Databases is a host-scoped workspace tab and is hidden until an SSH host is connected.
- The app scans PostgreSQL, MySQL, MariaDB, Redis, and MongoDB with one read-only OpenSSH batch command.
- The scan starts in the background when the SSH workspace connects and is cached per host, so opening the Databases tab is immediate after the first scan.
- A manual Refresh rescans the host. A ten-second watchdog surfaces a clear error instead of an indefinite loading state.
- Detection reports the server version, running or installed state, default/custom listening port, socket, client availability, and a ready-to-run client command.
- The connection sheet copies the detected client command and opens the host terminal. This is a temporary manual connection path; it does not store credentials or run database clients in the background.
- Local database drivers, direct-tcpip tunnels, schema browsing, and the SQL query workspace are still planned.
- No fixture connections, tables, or query rows are loaded.

## Rules

- Keep SSH and database credentials separate.
- Run database drivers locally and connect through the SSH tunnel; do not install or run a database client on the remote host.
- Confirm destructive queries and row deletions.
- Provide query cancellation and execution timeouts.
- Never log passwords or expose full result sets in errors.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#database-security)
- [SSH Connections](ssh-connections.md)
- [Port Forwarding](port-forwarding.md)
