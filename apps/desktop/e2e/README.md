# End-to-end tests

Shachi has two complementary e2e layers.

## UI e2e

`pnpm e2e:ui` builds the production export and runs Playwright against it on
`http://127.0.0.1:3100`.

The suite installs a controllable native bridge in the page. It implements the
same invoke/event surface as Tauri, while letting each test define the host
profiles, SSH session behavior, capability responses, verification outcome, and
clipboard writes. This tests the real React UI, persisted Zustand stores, and
xterm.js integration without pretending a browser can open a real SSH PTY.

Coverage:

- Empty host state, create/edit validation, persistence across reloads
- Quick connect, imports, folders, search, grid/list layouts
- SSH config alias/user/port/key repair for passwordless auth, including split alias blocks
- Manual host edits pinned against later config sync
- Reusable SSH key credentials, host selection, persistence, and identity-file forwarding
- SSH keys page add/edit/delete, host usage counts, and key-path propagation to hosts
- Private-key discovery from `~/.ssh` and bulk import
- Pasting a private key, path validation, write conflicts, and permission-safe save flow
- Offline hosts, last-connected timestamps, verification success/failure, unsupported protocols
- Capability probes never mark an idle host online
- Terminal output, input, resize, split panes, maximize, copy, clear, reconnect
- Password-gated terminal authentication and host-key confirmation before the terminal
- Immediate-exit and authentication-failure paths, host status integrity
- PTY cleanup when navigating away or closing a split
- Docker/Kubernetes capability loading, success, failure, caching, nav gating
- Connected-host sidebar focus, host-scoped page pinning, and disconnect teardown
- SFTP dotfile visibility, name search, type filters, and hidden-file filtering
- Real Docker snapshots, container actions, logs, run/pull flows, daemon errors, and empty state
- Live monitoring values, manual refresh, error handling, and honest browser-preview state
- Host-scoped database detection, connection handoff, empty/error states, and browser-preview gating
- Stable workspace tabs, background terminal sessions, sidebar toggling, and settings navigation
- Snippet add/copy/search/persistence/delete and empty states
- Empty notifications, command-palette host search and infrastructure filtering
- Browser-preview honesty: no fake terminal when the native backend is absent

Every test fails on browser console errors or uncaught page errors.

## Rust e2e

`pnpm e2e:rust` runs `src-tauri/tests/session_e2e.rs`.

That suite builds a mock Tauri app with the real command handlers, session
manager, event emitters, and PTY code. A temporary `ssh` executable on `PATH`
emulates a remote shell, so the test can drive the actual command surface:

- `ssh_session_open`, `ssh_session_write`, `ssh_session_resize`, `ssh_session_close`
- Real PTY allocation, shell I/O, terminal sizing, and process cleanup
- Session isolation, close-one-at-a-time behavior, and the 12-session limit
- Immediate exit and authentication-failure reporting
- `ssh_test_connection` and `ssh_probe_capabilities` through IPC
- Invalid session IDs, hosts, users, ports, and unknown-session writes

The fake `ssh` still runs a real local shell, so PTY behavior is real; only the
network/auth hop is replaced.

## Commands

```bash
pnpm e2e:rust          # native command/PTY suite
pnpm e2e:ui            # Playwright UI suite (builds first)
pnpm e2e               # both
pnpm e2e:ui:headed     # debug the UI suite with a visible browser
```

Artifacts are written to `test-results/` and `playwright-report/`. Both are
ignored by Git.

## What this does not cover

- Automating the macOS WKWebView itself. Playwright cannot attach to it; the UI
  suite uses the production web bundle with a bridge that mirrors Tauri IPC.
- Password prompts against a real remote server. The Rust suite exercises the
  PTY path, and the real OpenSSH transport was validated separately against a
  temporary sshd container with strict known-hosts checking.
- OS clipboard ownership. The bridge records clipboard writes so the suite
  verifies the exact buffer text without depending on headless clipboard state.

The Playwright project uses system Chrome (`channel: "chrome"`). On a machine
without Chrome, remove that line from `playwright.config.ts` and run
`pnpm exec playwright install chromium` once.
