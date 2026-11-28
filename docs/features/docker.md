# Docker Management

Inspect and operate containers on the remote host.

## Availability

- The Docker workspace appears only when Docker is detected on the active host.
- Docker and Kubernetes availability are independent; a host can expose one, both, or neither.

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
- Refresh on demand or on a slow interval; do not poll `docker ps` continuously.
- Use fixed, validated commands with JSON output where possible.
- Stream logs instead of loading them into memory.
- Handle a missing or unreachable Docker daemon gracefully.
- Do not install a Docker helper or agent on the host.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [Terminal](terminal.md)
- [Kubernetes](kubernetes.md)
