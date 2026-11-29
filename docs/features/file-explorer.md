# Remote File Explorer

Work with remote files as if they were local.

## Capabilities

- Browse remote directories and files.
- Create, edit, rename, move, and delete files.
- Upload and download files.
- Per-folder name search.
- File watching and synchronization.
- Open remote folders as workspaces.
- Chunked SFTP transfers over the shared SSH connection.

## Current State

- The SFTP tab lists the real local home directory and the real remote home directory.
- Dotfiles are hidden by default. Each pane has a search field and a filter menu for all items, folders, files, and hidden files; filtering applies to the loaded folder.
- Local modified dates use the file's real timestamp. Remote dates come from the SFTP listing.
- The Project tab loads the remote home directory through OpenSSH SFTP, expands folders on demand, and opens text files read-only in the editor.
- Writes, uploads, downloads, rename, delete, recursive remote search, and file watching are not connected yet.
- Listings are capped and file reads are limited to 1 MB.
- Each file operation uses a bounded batch SFTP session; connection multiplexing is still planned.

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
