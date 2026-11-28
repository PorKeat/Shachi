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

## Current State

- The database view is present but not connected to a transport.
- No fixture connections, tables, or query rows are loaded.
- Creating connections and running queries will be enabled when the database transport lands.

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
