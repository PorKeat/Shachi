# Port Forwarding

Expose remote services locally and local services remotely over SSH.

## Capabilities

- Local-to-remote forwarding.
- Remote-to-local forwarding.
- Multiple forwarding sessions.
- Port conflict detection.
- Forwarding status management.
- SSH `direct-tcpip` channels with local listeners.
- Tunnels start empty; new tunnels are created from configured hosts.

## Rules

- Restrict forwarding to explicitly configured destinations.
- Prevent forwarding to arbitrary hosts.
- Detect local port conflicts before binding.
- Use SSH `direct-tcpip`; do not run a remote forwarding helper.
- Bind listeners only to explicitly configured addresses.
- Close tunnels and listeners when their associated session terminates or the app exits.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#network-security)
- [SSH Connections](ssh-connections.md)
