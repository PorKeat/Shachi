# Known Hosts

Inspect the host keys that OpenSSH trusts on this machine.

## Capabilities

- Reads `~/.ssh/known_hosts`, falling back to `known_hosts2` when present.
- Groups entries by host so one server with ed25519, ECDSA, and RSA keys appears once.
- Shows the preferred key first (`ed25519` → `ecdsa` → `rsa`) and expands to inspect every key.
- Marks hashed entries and `@cert-authority` / `@revoked` markers.
- Filters by host, key type, or fingerprint and refreshes on demand.
- Paginates grouped hosts ten at a time with a visible result range.
- Copies the preferred fingerprint, or any individual fingerprint, to the clipboard.
- Caps reads at 4 MB and 5,000 entries so a large file cannot stall the UI.

## Rules

- The view is read-only. Shachi never adds, edits, or removes trusted keys here.
- Unknown host keys are still rejected by the SSH transport; this page does not approve them.
- Fingerprints are computed from the key blob with SHA-256, matching OpenSSH's `SHA256:` format.
- Hashed host patterns stay hashed; Shachi does not attempt to reverse them.
- Reads happen in the Rust backend, not the webview, and the file path is never accepted from the UI.

## Related

- [SSH Connections](ssh-connections.md)
- [Security](../security.md#ssh-security)
