# PenguDeck — Desktop UI

The first working UI milestone for PenguDeck: a clean, Termius-inspired command deck for remote Linux.

![PenguDeck UI](../../docs/assets/pengudeck-ui.png)

![PenguDeck dual-pane SFTP](../../docs/assets/pengudeck-sftp.png)

![PenguDeck folder management](../../docs/assets/pengudeck-folders.png)

![PenguDeck database workspace](../../docs/assets/pengudeck-database.png)

![PenguDeck focus-mode workspace](../../docs/assets/pengudeck-workspace.png)

## Run

```bash
cd apps/desktop
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## What is implemented

- App shell: project switcher, SFTP-first tabs, a Project tab that appears after connection, closable SFTP and terminal tabs, a New tab menu, single navigation sidebar, command palette, and focus mode
- Command palette (`⌘K` / `Ctrl+K`) with keyboard navigation
- Projects with team members, create-project flow, and member invitations
- Hosts workspace with a quick-connect bar, folders, search, grid/list views, host actions, and a connection details inspector
- Dual-pane SFTP explorer with resizable local and remote panes, host selection, and drag-and-drop uploads/downloads
- Folder management: create, rename, and delete folders, then move hosts between them from the host actions menu
- Focus mode hides global navigation and the inspector for Project, SFTP, and terminal views
- Animated connection dialog with SSH, Mosh, and Telnet options
- Project workspace with a resizable file tree, code editor, terminal, and logs
- Terminal view with a Termius-style snippets and themes tool panel
- Six clean app/terminal themes; changing the app theme updates the entire terminal
- Right tool panel: Details, Snippets (copyable commands), and Themes
- Unified navy design system with Inter, a 16px minimum type scale, and JetBrains Mono for terminals and data
- Multi-connection database workspace with a collapsible connections rail, collapsible SQL editor and results panes, per-connection tables, a resizable editor/results split, messages, history, and CSV export
- Docker containers, images, volumes, and networks
- Kubernetes pods, workloads, services, events, logs, and YAML
- Monitoring with CPU, memory, disk, network, and process tables
- Git diff viewer with unified/split modes
- Port forwarding with an interactive tunnel form
- Settings: appearance, terminal, security, keybindings, updates, about
- Dark/light themes persisted locally
- Debugging preview state for the Phase 5 DAP work

All remote data is mocked in `src/lib/mock-data.ts` and `src/lib/database-accounts.ts`. The UI is intentionally backend-free so the design and interactions can be reviewed first.

## Scripts

| Command | Purpose |
| ------- | ------- |
| `pnpm dev` | Start the Next.js dev server |
| `pnpm build` | Production build |
| `pnpm typecheck` | TypeScript strict check |
| `pnpm lint` | ESLint |
| `pnpm ui:check` | Playwright smoke test and screenshots |

`ui:check` uses system Chrome by default. On another machine, install a Playwright browser and remove `channel: "chrome"` from `scripts/ui-check.mjs` if needed.

## Structure

```
src/
├── app/                 # Next.js App Router
├── components/
│   ├── shell/           # Title bar, nav, sidebar, palette, inspector
│   └── ui/              # Design-system primitives
├── features/            # One view per product area
├── lib/                 # Mock data and utilities
├── stores/              # Zustand shell/toast state
└── styles               # Global tokens live in app/globals.css
```

## Design tokens

Brand colors, radii, typography, dark/light variables, and terminal palette tokens are in `src/app/globals.css`.

## Next

- Wire the Tauri 2 shell around the Next.js frontend.
- Replace `src/lib/mock-data.ts` with typed Tauri command services.
- Add real terminal (`xterm.js`) and editor (`CodeMirror 6`) integrations.
- Add the Rust SSH/session backend behind the UI.

See the project docs:

- [Documentation index](../../docs/README.md)
- [Brand guide](../../docs/brand.md)
- [Architecture](../../docs/architecture.md)
