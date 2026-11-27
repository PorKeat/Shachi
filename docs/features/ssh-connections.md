# SSH Connection Management

Securely connect to remote Linux servers and keep sessions healthy.

## Capabilities

- Password, private key, and SSH agent authentication.
- Multiple server connection profiles.
- SSH host-key verification.
- Connection status and automatic reconnection.
- Connection timeout and session management.

## Rules

- Verify host keys and never auto-trust unknown hosts.
- Support encrypted private keys and prefer agent integration.
- Store credentials only in secure storage, never in config or SQLite.
- Enforce connection and command timeouts.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#ssh-security)
- [Terminal](terminal.md)
- [File Explorer](file-explorer.md)
- [Port Forwarding](port-forwarding.md)
