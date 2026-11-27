# Git Integration

Manage remote repositories from the same workspace.

## Capabilities

- Remote repository management.
- Branch and commit operations.
- Git status and history.
- Diff viewer.
- Change inspection.

## Rules

- Run Git through structured arguments, never shell string concatenation.
- Confirm destructive operations such as reset, force push, or discard.
- Handle dirty worktrees and merge conflicts explicitly.
- Report stderr clearly without leaking credentials.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [File Explorer](file-explorer.md)
- [SSH Connections](ssh-connections.md)
