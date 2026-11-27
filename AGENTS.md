# AGENTS.md — PenguDeck UI & Design System Rules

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

- Use the PenguDeck brand assets in `brand/` and the runtime copies in `apps/desktop/public/`. Do not introduce dockview or other unrelated brand assets into this repository.
- Typography is token-only. The approved pairing is **Inter for UI text** and **JetBrains Mono for container IDs, ports, logs, metrics, and terminal content**.
- Font families are loaded through `next/font` and exposed only as the global `--font-sans` / `--font-mono` tokens. Do not add hardcoded font families. Any future pairing change must update the tokens, app layout, and typography documentation together.
- Keep the 16px minimum UI type scale unless a documented design decision changes it globally.

## 10. Review checklist

Before submitting UI work:

- [ ] Reused an existing primitive or documented why a new one is required.
- [ ] No native browser control was introduced.
- [ ] No hover scale or layout-shifting hover effect was introduced.
- [ ] No decorative gradient, glassmorphism, blur wash, or AI glow was introduced.
- [ ] Colors, type, spacing, and radii come from tokens.
- [ ] No mock/demo data was added inside a feature component.
- [ ] Critical warnings and errors remain visible.
- [ ] Tab order, focus visibility, labels, and reduced motion were checked.
- [ ] The layout is stable at 1440, 1280, and 1024 widths.
- [ ] From `apps/desktop`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `node scripts/ui-check.mjs` pass.
