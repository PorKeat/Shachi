# Security

Security is implemented from the beginning, not added later. The rules below apply to every feature and every layer.

## SSH Security

- Verify SSH host keys.
- Never automatically trust unknown hosts.
- Support encrypted private keys.
- Prefer SSH agent integration.
- Never store plaintext credentials.
- Enforce connection and command timeouts.

## Credential Management

- Use operating-system secure credential storage.
- Use Tauri Stronghold or OS keychain integration.
- Separate SSH and database credentials.
- Never store secrets in application configuration files.
- Never expose credentials in logs or error messages.
- Clear sensitive in-memory data when sessions end.

## Remote Execution

- Separate interactive terminals from structured command execution.
- Avoid constructing shell commands from untrusted input.
- Validate structured operation parameters.
- Require confirmation for destructive operations.
- Use least-privilege permissions.

## Database Security

- Support read-only connections.
- Require confirmation for destructive queries.
- Provide query cancellation and execution timeouts.
- Protect sensitive query results.
- Never log database passwords.

## Network Security

- Use encrypted SSH connections.
- Restrict port forwarding to explicitly configured destinations.
- Prevent unauthorized forwarding to arbitrary hosts.
- Detect local port conflicts.
- Close tunnels when their associated sessions terminate.

## Desktop Application Security

- Apply a strict Tauri capability and permission model.
- Use a restrictive Content Security Policy.
- Minimize frontend-to-backend IPC exposure.
- Validate all IPC inputs in Rust.
- Avoid unnecessary filesystem and shell permissions.
- Keep dependencies updated and audit for vulnerabilities.

## Checklist for New Features

- [ ] Secrets never touch logs, errors, config files, or SQLite.
- [ ] All IPC input is validated in Rust.
- [ ] Destructive actions require explicit confirmation.
- [ ] Sessions and tunnels clean up on disconnect or exit.
- [ ] No new permission or dependency without justification.
- [ ] Tests cover the failure and cleanup paths.

## Related

- [Architecture](architecture.md)
- [Guidelines](guidelines.md)
- [Tech Stack](tech-stack.md)
