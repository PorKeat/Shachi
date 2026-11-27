# PenguDeck brand assets

Generated from `source/pengudeck-original.png`.

| File | Purpose |
| ---- | ------- |
| `pengudeck-icon.png` | 1024px square app icon |
| `pengudeck-icon-{512,256,128,64,32}.png` | App icon sizes |
| `pengudeck-icon-rounded.png` | 1024px rounded web/UI tile |
| `pengudeck-icon-rounded-{512,256,128,64,32}.png` | Rounded sizes |
| `pengudeck-mark.png` | 1024px transparent mark (light backgrounds only) |
| `pengudeck-mark-512.png` | 512px transparent mark |
| `pengudeck.icns` | macOS icon |
| `favicon.ico` | Browser favicon (16/32/48) |
| `favicon-32.png`, `favicon-16.png` | Favicon PNGs |
| `apple-touch-icon.png` | iOS home screen icon |
| `source/pengudeck-original.png` | Original source image |

## Regenerate

```bash
python3 -m venv .venv
.venv/bin/pip install Pillow
.venv/bin/python scripts/prepare-brand-assets.py
```

See [docs/brand.md](../docs/brand.md) for usage rules, colors, and typography.
