# Kubernetes Management

Explore and operate clusters without leaving the app.

## Availability

- The Kubernetes workspace appears only when a Kubernetes context is available on the active host.
- Docker and Kubernetes availability are independent; a host can expose one, both, or neither.

## Capabilities

- Cluster and namespace explorer.
- Pod and deployment management.
- Resource inspection.
- Live pod logs.
- Resource monitoring.
- YAML editor.
- Kubernetes events.

## Rules

- Use the user's existing kubeconfig and context; do not copy secrets.
- Confirm delete, scale, and rollout operations.
- Stream logs and events rather than polling large payloads.
- Refresh on demand or on a slow interval; avoid continuous `kubectl get` polling.
- Prefer local `kubectl` with a copied kubeconfig and SSH/API reachability when practical.
- Stream logs and events; bound buffers.
- Validate YAML before apply and show server-side errors verbatim.
- Do not install a Kubernetes helper or agent on the host.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [Docker](docker.md)
- [Monitoring](monitoring.md)
