<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## shadcn/ui

- Shared primitives live in `src/components/ui/` and are locally owned. `components.json` uses the `new-york` registry style.
- The CLI may emit `import { cn } from "cn"`, shadcn's default palette classes, and Lucide imports. Rewrite imports to `@/lib/utils`, map classes to Shachi tokens (`bg-surface`, `text-text`, `border-border`, `bg-accent`, etc.), and replace icons with `@/components/ui/icons`.
- Do not import shadcn's default CSS variable palette. Shachi's tokens in `src/app/globals.css` are the single source of truth.
- Keep the 16px minimum type scale and the Inter/JetBrains Mono pairing. Outfit is reserved for the Shachi wordmark via `--font-display`.

## Motion

- Shell transitions (sidebar, inspector, page/tab changes, active indicators) use `motion/react` with `useReducedMotion`.
- Menus, selects, popovers, tooltips, and dialogs use the Radix/shadcn CSS transitions from `tw-animate-css`.
- Keep durations in the 150–220ms range with ease-out curves. Do not add hover scaling or decorative effects.
- All transitions must collapse to an instant state under `prefers-reduced-motion`.

## Status indicators

- Use `Status` from `src/components/ui/status.tsx` for semantic state (`success`, `warning`, `danger`, `info`, `neutral`, `accent`). It renders the shared shadcn `Badge` with a consistent tone.
- Always pass a visible `label`; do not render status dots.
- Use `Badge` directly only for non-state metadata such as tags, counts, languages, and modes.

## Surfaces

- Large create/edit forms use the right-side `Sheet` with a fixed header, scrollable body, and sticky footer.
- Small forms and quick actions use `Popover` or `DropdownMenu` instead of a full modal.
- Focused confirmations, connection choosers, and terminal-style interactions may stay as `Dialog` or `AlertDialog`.
- Cards and panels use the shared `Surface` primitive (`src/components/ui/surface.tsx`): 12px radius, 1px border, and `bg-surface`. Floating overlays keep `bg-surface-raised` and the shared shadow.

## Native window chrome

- The macOS traffic lights are native controls positioned by `trafficLightPosition` in `src-tauri/tauri.conf.json`.
- The top bar is 56px tall (`h-14`); keep the traffic-light center at 28px from the top. Tauri derives the title-bar height from `button height + y`, so update `y` whenever the bar height changes.
- Keep `pd-window-inset` wide enough to clear the controls; do not place interactive controls under the traffic lights.
- The top bar is the drag region. Keep `data-tauri-drag-region` on the bar itself, not on its buttons.

## Icons

- Use the shared adapter in `src/components/ui/icons.tsx`; do not import from `@phosphor-icons/react` directly in features.
- Keep one weight (`regular`) and consistent optical sizes: 16px inline, 18px navigation, 20–24px feature anchors.
- Do not use duotone, filled, or multicolor icons in the product UI.
- Icon-only controls need an accessible label. Use `pd-icon-tile` only for feature anchors, not command-palette rows.

## Section separation

- Separate page regions with spacing and the surface ladder, not full-width rules.
- Do not add a border under the top bar, beside the sidebar, under page headers, or between toolbar rows.
- Keep borders for inputs, interactive controls, table row separation, and elevation-critical surfaces.
- Prefer pill tabs over full-width tab underlines.
