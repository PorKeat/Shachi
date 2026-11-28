# Remote File Explorer

Work with remote files as if they were local.

## Capabilities

- Browse remote directories and files.
- Create, edit, rename, move, and delete files.
- Upload and download files.
- Remote file search.
- File watching and synchronization.
- Open remote folders as workspaces.
- Chunked SFTP transfers over the shared SSH connection.

## Rules

- Validate paths in Rust; never pass raw user input to a shell.
- Confirm destructive operations such as delete or overwrite.
- Reuse the SFTP subsystem for the host; do not open a new SSH connection or subsystem per file operation.
- Stream large transfers in chunks with backpressure; never load a whole file into memory.
- Bound directory and search caches.
- Handle permission errors and broken connections explicitly.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [SSH Connections](ssh-connections.md)
