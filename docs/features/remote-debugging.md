# Remote Debugging

Attach a debugger to an application running on the remote server.

## Capabilities

- Remote application debugging.
- Debug Adapter Protocol integration.
- Port forwarding.
- Application process inspection.
- Debug session management.

## Rules

- Treat debugger input as untrusted and validate it in Rust.
- Bind forwarded ports to localhost unless explicitly configured otherwise.
- Clean up tunnels and debug adapters when a session ends.
- Never expose credentials or environment secrets in debug output.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#network-security)
- [Port Forwarding](port-forwarding.md)
- [Terminal](terminal.md)
