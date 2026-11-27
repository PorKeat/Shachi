# Brand

<p align="center">
  <img src="./assets/pengudeck-icon.png" alt="PenguDeck" width="120" />
</p>

## Name

| Item | Value |
| ---- | ----- |
| Product | **PenguDeck** |
| Styling | One word, capital `P` and `D` |
| CLI / package | `pengudeck` |
| Subdomain | `pengudeck.sengporkeat.com` |
| Tagline | **The command deck for remote Linux.** |
| Defensive domain | `penguindeck.com` → redirect to `pengudeck.com` (recommended) |

The mark combines a penguin (Linux) with a terminal prompt (`>_`).

## Asset inventory

| Asset | Path | Use |
| ----- | ---- | --- |
| App icon, 1024 | `brand/pengudeck-icon.png` | Desktop app icon master |
| App icon sizes | `brand/pengudeck-icon-{512,256,128,64,32}.png` | Tauri, Windows, Linux |
| Rounded icon | `brand/pengudeck-icon-rounded.png` | Web/UI tiles, docs |
| Rounded sizes | `brand/pengudeck-icon-rounded-{512,256,128,64,32}.png` | Web/UI |
| Transparent mark | `brand/pengudeck-mark.png` | Light backgrounds, overlays |
| Transparent mark, 512 | `brand/pengudeck-mark-512.png` | Smaller light-background use |
| macOS icon | `brand/pengudeck.icns` | macOS bundle |
| Favicon | `brand/favicon.ico` | Browser tab (16/32/48) |
| Favicon PNGs | `brand/favicon-32.png`, `brand/favicon-16.png` | Web |
| Apple touch icon | `brand/apple-touch-icon.png` | iOS home screen |
| Source | `brand/source/pengudeck-original.png` | Original studio image |
| Docs icon | `docs/assets/pengudeck-icon.png` | README and documentation |
| Docs mark | `docs/assets/pengudeck-mark.png` | Documentation overlays |

### App icon vs. transparent mark

- Use the **square icon** for app icons. It has an opaque ice-blue background, so it works on every desktop theme.
- Use the **rounded icon** for web/UI tiles where a squircle looks better.
- Use the **transparent mark only on light backgrounds**. The penguin's dark back disappears on navy or black. For dark UI, use the icon tile instead.

### Clear space and minimum size

- Keep clear space of at least **12% of the icon width** on all sides.
- Minimum full-mark size for UI: **24px**.
- Favicon sizes: **16px and 32px**. The small favicon uses a tighter mark scale so it stays legible in a browser tab.
- Do not stretch, rotate, recolor, or add effects.

## Colors

| Token | Hex | Use |
| ----- | --- | --- |
| Navy | `#1B1E28` | Primary dark app background |
| Sidebar Navy | `#191C25` | Navigation and tool panels |
| Surface | `#21242F` | Cards, fields, elevated panels |
| Command Blue | `#4A8CFF` | Primary accent, links, CTAs |
| Signal Blue | `#59B6FF` | Highlights and secondary data accents |
| Ice | `#E8F2FC` | Icon background, soft light surfaces |
| White | `#FFFFFF` | Contrast, text on navy |

## Typography

- Product UI: **Google Sans** (SIL Open Font License).
- Terminal and data: **Google Sans Code** (SIL Open Font License).
- Wordmark: “PenguDeck” in semibold, one word.
- Suggested treatment: “Pengu” in Navy, “Deck” in Command Blue; or all Navy with a Signal Blue prompt accent.
- Do not replace letters with the penguin mark.

## Favicon and app icons

- `brand/favicon.ico` contains 16×16, 32×32, and 48×48.
- `brand/favicon-32.png` and `brand/favicon-16.png` are provided for explicit `<link>` tags.
- `brand/apple-touch-icon.png` is 180×180 and opaque for iOS.
- Tauri: once the desktop app exists, run:

  ```bash
  pnpm tauri icon brand/pengudeck-icon.png
  ```

  Use `brand/pengudeck.icns` directly for macOS if the generated set needs replacing.

## Regenerate the assets

The source image is `brand/source/pengudeck-original.png`. The script removes the studio backdrop, decontaminates the edges, and exports the full icon set.

```bash
python3 -m venv .venv
.venv/bin/pip install Pillow
.venv/bin/python scripts/prepare-brand-assets.py
```

On macOS the script also builds `brand/pengudeck.icns` with `iconutil`. On other platforms that step is skipped.

## SEO note

The product is **PenguDeck**, but some people will search **PenguinDeck**. Keep the spelling consistent everywhere, use “penguin” naturally in the tagline or meta description, and optionally register `penguindeck.com` as a redirect.

Example meta description:

> **PenguDeck — the penguin-powered command deck for remote Linux.** SSH, files, databases, Docker, Kubernetes, and monitoring in one desktop app.

## Related

- [Overview](overview.md)
- [Project Structure](project-structure.md)
- [Tech Stack](tech-stack.md)
