# SSH Keys

Manage reusable private key paths once and select them from any host.

## Capabilities

- List saved SSH keys with their path, type, and host usage.
- Add a key path manually.
- Paste a private key and save it to a new path.
- Import private keys discovered in `~/.ssh`.
- Rename a key or move its saved path.
- Delete a saved key and clear it from every host that used it.

## Current State

- The SSH keys page lives under General in the sidebar and is available without a connected host.
- Pasting a key writes a new file at the chosen path with `0600` permissions on Unix. Existing files are never overwritten, and the pasted value is never stored in app storage or logs.
- The host editor reads the same key store, so every saved key appears in its dropdown. Multiple hosts can select the same key.
- Import scans only the top level of `~/.ssh`, reads the first 2 KB of each file to identify a private-key header, and returns the file name, path, and type. Private key contents are never returned.
- Public keys, `config`, `known_hosts`, `authorized_keys`, and other non-key files are skipped.
- Editing a key path updates every host that referenced the old path.
- Deleting a key warns when hosts use it, then clears their selection so they fall back to the SSH agent.
- Hosts affected by a key edit or delete are pinned against later SSH config syncs.
- For an existing key, only the path is stored. Key files stay on disk.
- Imported or pasted keys are shared through the same host dropdown.

## Rules

- Never read, copy, log, or persist private key contents.
- Keep key paths absolute or start them with `~/`.
- Confirm deletion and show which hosts will be affected.
- Keep the host editor dropdown and the keys page on the same persisted store.
- Scan only `~/.ssh`; return metadata, never key material.

## Related

- [SSH Connections](ssh-connections.md)
- [Security](../security.md#credential-management)
