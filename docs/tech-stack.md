# Tech Stack

The stack favors a small desktop footprint, end-to-end type safety, and a Rust system layer.

## Core

| Category             | Technology                  |
| -------------------- | --------------------------- |
| Web Framework        | Next.js App Router          |
| Desktop Framework    | Tauri 2                     |
| Desktop Backend      | Rust                        |
| UI Library           | React                       |
| Language             | TypeScript                  |
| Styling              | Tailwind CSS v4             |
| Components           | shadcn/ui                   |
| Component Primitives | Base UI                     |
| Animations           | Motion                      |
| UI Effects           | React Bits (selectively)    |
| Advanced Effects     | Aceternity UI (selectively) |
| Icons                | Lucide                      |
| State Management     | Zustand                     |
| Data Fetching        | TanStack Query              |
| Tables               | TanStack Table              |
| Forms                | React Hook Form + Zod       |
| Charts               | Recharts                    |
| Package Manager      | pnpm                        |

## Supporting

| Category                | Technology                     |
| ----------------------- | ------------------------------ |
| Local Database          | SQLite                         |
| Secure Storage          | Tauri Stronghold / OS Keychain |
| API Communication       | Fetch API                      |
| Real-time Communication | WebSocket                      |
| Testing                 | Vitest + Playwright            |
| Rust Testing            | Cargo Test                     |
| Code Quality            | ESLint + Prettier              |
| Build & Packaging       | Tauri Bundler                  |

## Usage Notes

- **TypeScript** runs in strict mode with explicit types; `any` is avoided.
- **Zustand** holds client/UI state; **TanStack Query** owns server and remote data.
- **Zod** schemas validate forms and mirror Rust-side IPC validation.
- **Motion**, **React Bits**, and **Aceternity** are used sparingly; they must not compromise startup time or accessibility.
- **SQLite** stores local metadata such as profiles and history, never secrets.
- **Stronghold / OS keychain** stores credentials and keys outside the app database.

## Related

- [Architecture](architecture.md)
- [Security](security.md)
- [Project Structure](project-structure.md)
