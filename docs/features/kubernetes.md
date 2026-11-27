# Kubernetes Management

Explore and operate clusters without leaving the app.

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
- Validate YAML before apply and show server-side errors verbatim.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [Docker](docker.md)
- [Monitoring](monitoring.md)
