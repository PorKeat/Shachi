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

## Current State

- Containers, images, volumes, and networks are read from the active host over OpenSSH using `docker ... --format json`.
- Container CPU and memory come from `docker stats --no-stream`; ports, state, and running time come from `docker ps`.
- Container logs are fetched with `docker logs --tail 200 --timestamps` for the selected container.
- Start, stop, resume, run container, and pull image call the real Docker CLI. Run and pull validate names, image references, and port mappings before execution.
- Docker errors such as a missing daemon or a permission-denied socket are shown with a retry action instead of seeded data.
- Volume size remains `—` when Docker reports `N/A`. Browser preview shows a desktop-required state.
- Remove, prune, restart, and container terminal access are not connected yet.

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
