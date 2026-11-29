# Infrastructure Monitoring

See the health of the remote server at a glance.

## Capabilities

- Live CPU utilization sampled from `/proc/stat` over a one-second window.
- Memory utilization from `/proc/meminfo` using `MemAvailable`.
- Root and mounted disk usage from `df -P -k`.
- Physical network throughput from two `/proc/net/dev` samples.
- Load average, uptime, and CPU core count.
- Top processes by CPU with user, memory, and run state.
- A bounded 48-point live history for the CPU, memory, disk, and network sparklines.
- Polling every five seconds while the Monitoring tab is active.

## Current implementation

The desktop app reads metrics with one fixed, read-only OpenSSH batch command per sample. The command batches `/proc/stat`, `/proc/net/dev`, `/proc/meminfo`, `/proc/loadavg`, `/proc/uptime`, `nproc`, `df`, and one `ps` snapshot, then sleeps for one second before taking the second CPU and network sample. The Rust parser computes CPU and network deltas, formats disk mounts, filters sampler processes, and prefers physical network interfaces so container bridges do not double-count traffic.

The Monitoring view keeps the last 48 samples in memory, polls every five seconds, and supports manual refresh. The browser preview shows an honest desktop-required state instead of fixture metrics.

## Rules

- Batch `/proc/stat`, `/proc/meminfo`, `/proc/net/dev`, and `df -P` into one short command.
- Sample no more than every 5 seconds while the panel is visible and the tab is mounted.
- Do not run `top`, `htop`, or repeated `ps` loops. Run `ps` on demand.
- Stop sampling when the session closes or the Monitoring tab is closed.
- Keep history bounded; do not grow memory without limit.
- Degrade gracefully when a metric is unavailable; disk and process sections show explicit empty states.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [SSH Connections](ssh-connections.md)
- [Dashboard charts](../tech-stack.md)
