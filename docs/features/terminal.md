# Integrated Terminal

Run an interactive shell on the remote server without leaving the app.

## Capabilities

- Interactive remote shell.
- Multiple terminal sessions.
- Command execution and output streaming.
- Terminal resizing.
- Session lifecycle management.
- xterm.js terminal emulation with bounded scrollback.
- Base64-encoded PTY chunks over Tauri events; binary channels are the next optimization.
- Interactive password and keyboard-interactive prompts through the PTY.
- One PTY per terminal pane; sessions close when the terminal tab closes, the pane unmounts, or the app exits.
- Switching to another workspace tab keeps the terminal mounted and its PTY alive.
- A maximum of 12 concurrent sessions.

## Rules

- Keep interactive terminals separate from structured command execution.
- Move terminal output to Tauri channels with binary payloads; the current bridge base64-encodes chunks inside events.
- Do not buffer entire sessions; apply backpressure and bounded scrollback.
- Use one SSH PTY per open terminal tab.
- Clean up the PTY and shell when a tab closes.
- Surface disconnects and offer reconnection with backoff.

## Connection gate

Before a terminal session opens, Shachi checks key/agent access with a batch-mode preflight.

- If key authentication succeeds, the terminal opens normally.
- If the host allows password authentication, a password page appears before the terminal. The password is validated first, then passed to OpenSSH through a temporary `SSH_ASKPASS` helper; it never appears in SSH arguments or terminal output and is not persisted.
- If the host key is unknown or changed, a host key confirmation page appears instead of dropping into a raw terminal prompt.
- Other authentication failures show an actionable error page with retry.

## Current implementation

The desktop terminal runs xterm.js 6 in the webview. Each pane owns a PTY created by `portable-pty` and runs system OpenSSH with `-tt`, `StrictHostKeyChecking=yes`, a connect timeout, and server-alive probes. Keystrokes, pastes, and resize events are sent to the PTY; output returns as base64-encoded chunks on the `ssh-session-data` event and is written to xterm as raw bytes.

Unknown host keys are rejected; host keys must already exist in OpenSSH `known_hosts`. Password prompts are handled inside the PTY. Closing the terminal tab, closing a terminal pane, or exiting the app kills its PTY. Switching workspace tabs does not. Terminal sessions are not yet multiplexed over a shared SSH connection; output still crosses the event bridge as base64 JSON, and explicit flow control is not implemented yet. Scrollback is capped at 5,000 lines per pane.

## Related

- [Architecture](../architecture.md)
- [Security](../security.md#remote-execution)
- [SSH Connections](ssh-connections.md)
