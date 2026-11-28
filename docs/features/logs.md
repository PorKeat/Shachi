# Activity Logs

Review SSH and host activity recorded in the current Shachi profile.

## Capabilities

- Records session opens, closes, exits, and connection-check results.
- Records host profile creation, updates, imports, and quick-connect profiles.
- Records capability-probe failures for Docker and Kubernetes.
- Filters by all, warnings, or errors, and searches source, host, level, or message.
- Keeps the newest 1,000 entries locally and clears them with confirmation.

## Rules

- Logs are local to the desktop profile and persist across launches.
- Logs never include passwords, private keys, or terminal output.
- A failed SSH check is logged with its OpenSSH error so the cause stays visible.
- Clearing logs cannot be undone.
- These are application activity logs, not remote server logs. Container and
  Kubernetes log streaming remain separate features.

## Related

- [SSH Connections](ssh-connections.md)
- [Terminal](terminal.md)
- [Known Hosts](known-hosts.md)
