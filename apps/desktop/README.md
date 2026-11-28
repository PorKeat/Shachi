# Shachi — Desktop UI

The first working UI milestone for Shachi: a clean, Termius-inspired command deck for remote Linux.

![Shachi UI](../../docs/assets/shachi-ui.png)

![Shachi dual-pane SFTP](../../docs/assets/shachi-sftp.png)

![Shachi database workspace](../../docs/assets/shachi-database.png)

![Shachi focus-mode workspace](../../docs/assets/shachi-workspace.png)

## Run

Browser preview:

```bash
cd apps/desktop
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Native desktop shell:

```bash
pnpm tauri:dev
```

Native bundle:

```bash
pnpm tauri:build
```

`tauri:build` runs the static Next.js export through `pnpm build:tauri` and bundles the native app.

## What is implemented

- App shell: project switcher, SFTP-first tabs, a Project tab that appears after connection, closable SFTP and terminal tabs, a New tab menu, single navigation sidebar, command palette, and focus mode
- Tauri 2 desktop shell with a typed Rust command layer
- Real SSH terminal sessions through xterm.js and a PTY-backed system OpenSSH process, with resize, copy/clear, split panes, reconnect, and strict host-key checking.
- Native SSH authentication verification and fixed Docker/kubectl capability probes through system OpenSSH, with batch mode, strict host-key checking, and bounded output.
- Host profiles and terminal snippets persist locally; the app starts with no seeded hosts, snippets, or session output.
- Command palette (`⌘K` / `Ctrl+K`) with keyboard navigation
- Projects with team members, create-project flow, and member invitations
- Hosts workspace with a quick-connect bar, folders, search, grid/list views, host actions, and a connection details inspector
- Dual-pane SFTP explorer with resizable local and remote panes, host selection, and drag-and-drop uploads/downloads
- Folder management: create, rename, and delete folders, then move hosts between them from the host actions menu
- Focus mode hides global navigation and the inspector for Project, SFTP, and terminal views
- Animated connection dialog with SSH; Mosh and Telnet are shown as unsupported
- Project workspace with a resizable file tree, code editor, terminal, and logs
- Terminal view with a user-managed snippet library and themes tool panel
- Six clean app/terminal themes; changing the app theme updates the entire terminal
- Right tool panel: Details, Snippets (copyable commands), and Themes
- Unified navy design system with Inter, a 16px minimum type scale, and JetBrains Mono for terminals and data
- Multi-connection database workspace with a collapsible connections rail, collapsible SQL editor and results panes, per-connection tables, a resizable editor/results split, messages, history, and CSV export
- Docker containers, images, volumes, and networks, shown when detected on the active host
- Kubernetes pods, workloads, services, events, logs, and YAML, shown when a context is available
- Monitoring with CPU, memory, disk, network, and process tables
- Port forwarding with an interactive tunnel form
- Settings: appearance, terminal, security, keybindings, updates, about
- Dark/light themes persisted locally

Host profiles and snippets are no longer seeded. The app starts empty and persists user-created profiles and snippets locally. Interactive SSH terminals, authentication verification, and capability probes are real. Other remote datasets (SFTP, databases, Docker, Kubernetes, monitoring, forwarding) remain fixture-backed while features migrate one at a time. The next backend milestone is multiplexed sessions with SFTP and forwarding channels.

Current SSH limitations:

- Host keys must already be present in OpenSSH `known_hosts`; there is no first-use approval UI.
- Capability probes use batch mode, so they require key or agent authentication. Password-only hosts can still open a terminal but cannot be probed yet.
- Terminal output currently crosses the Tauri bridge as base64-encoded event chunks with no explicit backpressure. Binary channels and bounded streaming are the next optimization.
- Each terminal pane opens its own OpenSSH process; sessions are not multiplexed yet.

## Scripts

| Command | Purpose |
| ------- | ------- |
| `pnpm dev` | Start the Next.js dev server |
| `pnpm build` | Production browser build |
| `pnpm build:tauri` | Static Next.js export for the desktop app |
| `pnpm tauri:dev` | Run the Tauri desktop shell |
| `pnpm tauri:build` | Build the native bundle |
| `pnpm rust:check` | Cargo check the native shell |
| `pnpm rust:test` | Run Rust tests |
| `pnpm rust:lint` | Clippy with warnings denied |
| `pnpm typecheck` | TypeScript strict check |
| `pnpm lint` | ESLint |
| `pnpm ui:check` | Playwright screenshot smoke test |
| `pnpm e2e:rust` | Native command/PTY end-to-end suite |
| `pnpm e2e:ui` | Production UI end-to-end suite (builds first) |
| `pnpm e2e` | Run both end-to-end suites |

`ui:check` uses system Chrome by default. On another machine, install a Playwright browser and remove `channel: "chrome"` from `scripts/ui-check.mjs` if needed.

`e2e:ui` runs 32 Playwright scenarios against the production export with a controllable Tauri bridge. `e2e:rust` drives the real Tauri command layer, PTY, events, resizing, capability probes, and failure paths with a temporary local `ssh` executable. See [`e2e/README.md`](e2e/README.md) for the scope and known boundaries.

## Structure

```
src/
├── app/                 # Next.js App Router
├── components/
│   ├── shell/           # Title bar, nav, sidebar, palette, inspector
│   └── ui/              # shadcn/Radix primitives and Shachi composites
├── features/            # One view per product area
├── lib/                 # Mock data, utilities, and toast helper
├── services/            # Typed Tauri command wrappers
├── stores/              # Zustand shell and project state
src-tauri/
├── src/commands/        # Thin IPC entry points
├── src/services/        # SSH verification and future session services
├── src/transport/       # OpenSSH fallback and future russh transport
├── src/security/        # SSH target validation
└── tauri.conf.json
└── styles               # Global tokens live in app/globals.css
```

## Design tokens

Brand colors, radii, typography, dark/light variables, and terminal palette tokens are in `src/app/globals.css`. shadcn components in `src/components/ui/` use these tokens instead of a separate palette.

## Next

- Replace `src/lib/mock-data.ts` with typed Tauri command services.
- Add multiplexed SSH sessions, then SFTP and forwarding channels over one connection per host.
- Move SSH processes from the OpenSSH fallback to `russh`/`russh-sftp` behind the existing transport boundary.
- Add `CodeMirror 6` for the editor.

See the project docs:

- [Documentation index](../../docs/README.md)
- [Brand guide](../../docs/brand.md)
- [Architecture](../../docs/architecture.md)
