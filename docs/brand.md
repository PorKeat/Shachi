# Brand

<p align="center">
  <img src="./assets/shachi-icon.png" alt="Shachi" width="120" />
</p>

## Name

| Item | Value |
| ---- | ----- |
| Product | **Shachi** |
| Japanese | 鯱 / シャチ — orca |
| Styling | One word, capital `S` |
| CLI / package | `shachi` |
| Domain | `shachi.sh` |
| Tagline | **The command deck for remote Linux.** |
| SEO title | **Shachi — SSH Command Deck for Remote Linux** |

The name is the Japanese word for orca. It also connects to the **shachihoko**, the
mythical guardian placed on Japanese castle roofs. The brand idea is a calm,
powerful guardian of the deck — not a cartoon sea animal.

## The mark

The app icon is a soft-embossed **orca** on deep ink navy: a graphite body with a
silver belly, silver eye patch, and a muted steel-blue saddle. The artwork is calm,
premium, and powerful — a guardian of the deck, not a cartoon sea animal.

- The supplied 1024px artwork is the primary mark.
- Do not add faces, smiles, bubbles, or cartoon details.
- Do not crop or recolor the orca. The blue saddle is the brand accent source.
- The wordmark is separate from the icon.

## Asset inventory

| Asset | Path | Use |
| ----- | ---- | --- |
| App icon, 1024 | `brand/shachi-icon.png` | Desktop app icon master |
| App icon sizes | `brand/shachi-icon-{512,256,128,64,32}.png` | Tauri, Windows, Linux |
| Rounded icon | `brand/shachi-icon-rounded.png` | Web/UI tiles, docs |
| Rounded sizes | `brand/shachi-icon-rounded-{512,256,128,64,32}.png` | Web/UI |
| Icon mark | `brand/shachi-mark.png` | Smaller icon use in docs |
| macOS icon | `brand/shachi.icns` | macOS bundle |
| Favicon | `brand/favicon.ico` | Browser tab |
| Favicon PNGs | `brand/favicon-32.png`, `brand/favicon-16.png` | Web |
| Apple touch icon | `brand/apple-touch-icon.png` | iOS home screen |
| Master artwork | `brand/source/shachi-icon.png` | Supplied 1024px orca |
| Rounded master | `brand/source/shachi-icon-rounded.png` | Generated rounded tile |
| Docs icon | `docs/assets/shachi-icon.png` | README and documentation |

### Clear space and minimum size

- Keep clear space of at least **12% of the icon width** on all sides.
- Minimum full-mark size for UI: **24px**.
- Favicon sizes: **16px and 32px**.
- Do not stretch, rotate, recolor, or add effects.

## Colors

| Token | Hex | Use |
| ----- | --- | --- |
| Ink Navy | `#0B1322` | Primary dark app background |
| Deep Navy | `#080F1B` | Terminal and icon depth |
| Icon Navy | `#182133` | Top of the supplied icon tile |
| Sidebar Navy | `#0D1625` | Sidebar surface |
| Surface | `#131D2D` | Cards, fields, elevated panels |
| Raised | `#1A273B` | Menus, popovers, icon tiles |
| Orca Graphite | `#35373C` | Orca body shadow |
| Orca Silver | `#A4A6A8` | Orca belly and eye patch |
| Orca White | `#ECECEB` | Brightest orca highlight |
| Saddle Steel | `#6B8AA0` | Muted blue saddle patch |
| Action Steel | `#A6C8E7` | Dark-mode primary buttons, with ink text |
| Steel Blue | `#A6C9EA` | Accent text, icons, links |
| Ice | `#F3F7FC` | Light theme background |
| Border | `rgba(164, 190, 214, 0.15)` | Cool borders on dark |

Color rules:

- Dark-mode primary actions use the light Action Steel fill with ink text; light-mode
  primary actions use deep steel with white text. Both exceed 4.5:1.
- Interactive blue is the only decorative accent. Green, amber, and red are reserved
  for success, warning, and error states.
- Body, muted, and subtle text meet 4.5:1 on their intended surfaces in both themes.
- Surface elevation uses Ink Navy → Sidebar Navy → Surface → Raised, not shadows alone.

## Typography

- Product UI: **Inter** (SIL Open Font License).
- Terminal and data: **JetBrains Mono** (SIL Open Font License).
- Wordmark: **Outfit** (SIL Open Font License) — display face only.
- Wordmark treatment: `SHACHI` in uppercase with wide tracking; `SSH` beneath it in
  JetBrains Mono. Use the accent color on the `CHI` syllable only.
- The display face is exposed as the `--font-display` token and is used only for
  brand wordmarks. It is not a UI text face. Do not add a fourth font.

## Favicon and app icons

- `brand/favicon.ico` is generated from the 32px icon.
- `brand/favicon-32.png` and `brand/favicon-16.png` are provided for explicit `<link>` tags.
- `brand/apple-touch-icon.png` is 180×180.
- Tauri icons are written directly to `apps/desktop/src-tauri/icons/`.

## Regenerate the assets

The supplied master is `brand/source/shachi-icon.png`; the rounded tile is
`brand/source/shachi-icon-rounded.png`.

```bash
# 1. Round the supplied 1024px master
cd apps/desktop
node scripts/render-shachi-icon.mjs
cd ../..

# 2. Export web, macOS, Windows, and Tauri icons
python3 scripts/prepare-shachi-assets.py
```

`prepare-shachi-assets.py` uses macOS `sips` and `iconutil`. The web and Tauri
icon copies are generated from the same master so they never drift.

## SEO note

- **Shachi** is the Japanese word for orca. Use **“Shachi SSH”** and **“Shachi terminal”** in page titles, docs, and GitHub descriptions to separate the brand from unrelated uses of the word.
- There is an existing software company called Shachi AG, but it is not an SSH or remote-Linux product. Always pair the brand with the category.
- Do not use **Shashi** or **ShaChi** in metadata, URLs, or package names. Use **Shachi**.
- `orca.dev` is a direct SSH/remote-workspace competitor, so do not name the product “Orca” or mimic Orca’s logo. Shachi uses its own supplied orca artwork.

Example meta description:

> **Shachi — SSH Command Deck for Remote Linux.** Terminals, SFTP, databases, Docker, Kubernetes, and monitoring in one lightweight desktop app.

## Related

- [Overview](overview.md)
- [Project Structure](project-structure.md)
- [Tech Stack](tech-stack.md)
