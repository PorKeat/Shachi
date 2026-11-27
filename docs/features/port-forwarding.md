# Port Forwarding

Expose remote services locally and local services remotely over SSH.

## Capabilities

- Local-to-remote forwarding.
- Remote-to-local forwarding.
- Multiple forwarding sessions.
- Port conflict detection.
- Forwarding status management.

## Rules

- Restrict forwarding to explicitly configured destinations.
- Prevent forwarding to arbitrary hosts.
- Detect local port conflicts before binding.
- Close tunnels when their associated session terminates.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#network-security)
- [SSH Connections](ssh-connections.md)
- [Remote Debugging](remote-debugging.md)
