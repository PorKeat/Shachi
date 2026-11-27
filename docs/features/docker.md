# Docker Management

Inspect and operate containers on the remote host.

## Capabilities

- Container management.
- Image management.
- Volume and network inspection.
- Container logs.
- Start, stop, restart, and remove operations.
- Container terminal access.

## Rules

- Confirm remove and prune operations.
- Stream logs instead of loading them all at once.
- Reuse the terminal infrastructure for container shells.
- Handle a missing or unreachable Docker daemon gracefully.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [Terminal](terminal.md)
- [Kubernetes](kubernetes.md)
