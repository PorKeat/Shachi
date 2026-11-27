# Infrastructure Monitoring

See the health of the remote server at a glance.

## Capabilities

- CPU and memory utilization.
- Disk usage.
- Network statistics.
- Process monitoring.
- System health overview.

## Rules

- Sample on a sensible interval and avoid runaway polling.
- Keep history bounded; do not grow memory without limit.
- Stop sampling when the session closes or the panel is hidden.
- Degrade gracefully when a metric is unavailable.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [SSH Connections](ssh-connections.md)
- [Dashboard charts](../tech-stack.md)
