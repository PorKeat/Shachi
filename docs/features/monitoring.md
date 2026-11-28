# Infrastructure Monitoring

See the health of the remote server at a glance.

## Capabilities

- CPU and memory utilization.
- Disk usage.
- Network statistics.
- Process monitoring.
- System health overview.

## Rules

- Batch `/proc/stat`, `/proc/meminfo`, `/proc/net/dev`, and `df -P` into one short command.
- Sample no more than every 5 seconds while the panel is visible.
- Do not run `top`, `htop`, or repeated `ps` loops. Run `ps` on demand.
- Stop sampling when the session closes, the window is minimized, or the panel is hidden.
- Keep history bounded; do not grow memory without limit.
- Degrade gracefully when a metric is unavailable.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [SSH Connections](ssh-connections.md)
- [Dashboard charts](../tech-stack.md)
