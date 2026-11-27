# Remote File Explorer

Work with remote files as if they were local.

## Capabilities

- Browse remote directories and files.
- Create, edit, rename, move, and delete files.
- Upload and download files.
- Remote file search.
- File watching and synchronization.
- Open remote folders as workspaces.

## Rules

- Validate paths in Rust; never pass raw user input to a shell.
- Confirm destructive operations such as delete or overwrite.
- Stream large transfers and report progress.
- Handle permission errors and broken connections explicitly.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [SSH Connections](ssh-connections.md)
