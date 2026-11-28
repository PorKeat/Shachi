# AGENTS.md — Shachi UI & Design System Rules

This file applies to the whole repository. Also read `apps/desktop/AGENTS.md` for Next.js-specific agent rules.

These rules are mandatory for new work. Existing screens may still contain legacy patterns; do not copy those patterns into new code, and migrate them when touching the affected area.

## 1. Reuse before building

- Always inspect `apps/desktop/src/components/ui/`, the relevant feature view, `apps/desktop/src/app/globals.css`, and `docs/tech-stack.md` before writing UI.
- Do not create a new component library or a parallel primitive. Shared primitives belong in `apps/desktop/src/components/ui/` with typed variants, consistent props, and no one-off duplicates.
- Do not install or vendor another design system to duplicate an existing component. This includes shadcn-vue, Reka UI, VueUse, React Bits, Aceternity, or any similar library.
- The current application is React + Next.js. The relevant library equivalents are **shadcn/ui**, **Radix primitives**, and the existing `components/ui` primitives. Vue/shadcn-vue/Reka/VueUse are only relevant if the project is deliberately migrated to Vue.
- Motion is the approved animation library. Use it for intentional interface motion. React Bits and Aceternity patterns may be adapted selectively with Motion, but never wholesale, and only when the existing primitives cannot achieve the result.
- Prefer an existing primitive or pattern over adding a dependency. Any new dependency requires a clear justification and a check of bundle/startup impact.

## 2. No native browser controls

Never ship default browser controls or native chrome:

- selects, checkboxes, radios, sliders, date pickers, file inputs, validation bubbles, or native scrollbars.

Use accessible styled primitives while preserving native semantics. Hidden native inputs must sit behind styled, keyboard-accessible triggers. Use the current React equivalents (Radix/shadcn-style primitives) or extend `components/ui/`. Replace legacy native controls when touching them.

## 3. No hover scaling or layout-shifting hover effects

- Never apply `hover:scale-*`, `transform: scale(...)`, or any layout-shifting transform on hover to buttons, cards, badges, rows, menus, or tabs.
- Use color, border, background, elevation, or opacity changes instead.
- Press feedback on `:active` is allowed only when it does not move surrounding layout.
- Motion must respect `prefers-reduced-motion`.

## 4. No AI UI slop or decorative effects

- No decorative gradients, gradient text, glassmorphism, blur washes, neon multi-color glows, or generic AI-generated visual effects.
- Use flat, quiet surfaces and a neutral cool-slate palette. Do not use warm default grays.
- Use one restrained technical blue/steel accent for interaction.
- Green, amber, and red are reserved for semantic state and must not become decorative accents.
- Modal scrims may be a single neutral backdrop; panels themselves must remain flat and opaque.
- Data-visualization fills may use gradients only when they encode data, not as decoration.
- The shared `pd-icon-tile` top-highlight is the only approved gradient on an icon container.

## 5. Tokens, live data, and no component-level hardcoding

- Never hardcode hex colors, arbitrary pixel values, font families, or spacing inside feature components.
- Derive colors, radii, type sizes, spacing, and states from shared design tokens/utilities.
- Do not place demo or mock arrays inside feature components. Counts, timestamps, labels, and statuses must come from shared helpers or the existing data layer (`src/lib/`).
- Use stable, deterministic mock data for the UI preview; do not invent per-render values that cause layout shifts.
- When touching a legacy hardcoded value, move it to a shared token or helper.

## 6. Minimal copy and progressive disclosure

- Keep UI copy short and functional: short labels, one-line empty states, no marketing copy, onboarding walls, or redundant inline paragraphs.
- Put necessary explanations behind a small `!` info button with an accessible label and visible keyboard focus.
- Hover/focus shows a 1–2 sentence tooltip. Click/tap opens a popover for longer explanations.
- Never hide critical information behind `!`: security warnings, certificate mismatches, HostCommandService opt-in, destructive confirmations, and error states must remain visible.
- Do not use hover-only row actions. Every action must be reachable by keyboard and visible on focus.

## 7. Layout stability and optimistic UI

- Skeletons must match the final layout dimensions; do not cause CLS when data arrives.
- Optimistic container actions (start, stop, restart) must show a pending state and roll back cleanly on error.
- Preserve panel sizes during loading, tab switches, and collapsed states.
- Do not introduce nested scroll containers unless required; style scrollbars consistently with the app.

## 8. Keyboard and desktop ergonomics

- Every interactive element needs a logical Tab order and a visible focus ring.
- Use roving tabindex for composite widgets such as container lists, sidebars, and detail tabs.
- Use `aria-live` for async connection and action states.
- Icon-only buttons require an explicit accessible label.
- Derive shortcut hints dynamically with a shared `usePlatformShortcuts()` helper (⌘ on macOS, Ctrl elsewhere). Do not hardcode `⌘` in labels.
- Command/search triggers need `aria-keyshortcuts="Meta+K Control+K"`.
- Respect `prefers-reduced-motion` and prevent theme flash on first paint.

## 9. Brand assets and typography

- Use the Shachi brand assets in `brand/` and the runtime copies in `apps/desktop/public/`. Do not introduce dockview or other unrelated brand assets into this repository.
- Typography is token-only. The approved pairing is **Inter for UI text** and **JetBrains Mono for container IDs, ports, logs, metrics, and terminal content**.
- Brand wordmarks use **Outfit** through the global `--font-display` token. It is never used for UI text.
- Font families are loaded through `next/font` and exposed only as the global `--font-sans` / `--font-mono` / `--font-display` tokens. Do not add hardcoded font families. Any future pairing change must update the tokens, app layout, and typography documentation together.
- Keep the 16px minimum UI type scale unless a documented design decision changes it globally.

## 10. Icon tiles

- Name the treatment **soft-embossed squircle icon tile**; use the shared `pd-icon-tile` utility for every icon-only container with a background.
- Use the shared `--icon-tile-*` tokens for the tile surface, border, top highlight, and shadow. Do not hardcode these values in feature components.
- Keep the corner radius around 28–32%: `rounded-[12px]` at 40px, `rounded-[14px]` at 44–48px, and `rounded-[18px]` at 60–64px.
- Keep icon color semantic. Active states may change the border color, but must reuse the same tile recipe.
- Do not create one-off background, border, or shadow icon wrappers. Extend `pd-icon-tile` when a new size is needed.
- Do not use blur, glassmorphism, neon glow, or dual-shadow neumorphism on icon tiles.
- CSS `border-radius` is the implementation. The “squircle” name describes the intended visual shape, not a true superellipse.

## 11. Review checklist

Before submitting UI work:

- [ ] Reused an existing primitive or documented why a new one is required.
- [ ] No native browser control was introduced.
- [ ] No hover scale or layout-shifting hover effect was introduced.
- [ ] No decorative gradient, glassmorphism, blur wash, or AI glow was introduced outside the shared icon-tile treatment.
- [ ] Icon-only background containers use `pd-icon-tile` and the shared `--icon-tile-*` tokens.
- [ ] Cards and panels use the shared `Surface` primitive instead of one-off surface wrappers.
- [ ] Colors, type, spacing, and radii come from tokens.
- [ ] No mock/demo data was added inside a feature component.
- [ ] Critical warnings and errors remain visible.
- [ ] Tab order, focus visibility, labels, and reduced motion were checked.
- [ ] The layout is stable at 1440, 1280, and 1024 widths.
- [ ] From `apps/desktop`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `node scripts/ui-check.mjs` pass.
