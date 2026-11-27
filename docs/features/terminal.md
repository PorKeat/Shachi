# Integrated Terminal

Run an interactive shell on the remote server without leaving the app.

## Capabilities

- Interactive remote shell.
- Multiple terminal sessions.
- Command execution and output streaming.
- Terminal resizing.
- Session lifecycle management.

## Rules

- Keep interactive terminals separate from structured command execution.
- Stream output as events; do not buffer entire sessions.
- Clean up processes and channels when a tab closes.
- Surface disconnects and offer reconnection.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [SSH Connections](ssh-connections.md)
- [Remote Debugging](remote-debugging.md)
