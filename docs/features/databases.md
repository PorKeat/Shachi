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
- Read-only connection mode.

## Rules

- Keep SSH and database credentials separate.
- Support read-only connections and confirm destructive queries.
- Provide query cancellation and execution timeouts.
- Never log passwords or expose them in errors.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#database-security)
- [SSH Connections](ssh-connections.md)
- [Port Forwarding](port-forwarding.md)
