# Shachi brand assets

The primary mark is the supplied soft-embossed orca on deep ink navy. The master
is `source/shachi-icon.png`; `source/shachi-icon-rounded.png` is the rounded tile
used for app icons and web surfaces.

| File | Purpose |
| ---- | ------- |
| `shachi-icon.png` | 1024px app icon |
| `shachi-icon-{512,256,128,64,32}.png` | App icon sizes |
| `shachi-icon-rounded.png` | 1024px rounded web/UI tile |
| `shachi-icon-rounded-{512,256,128,64,32}.png` | Rounded sizes |
| `shachi-mark.png` | 512px icon mark |
| `shachi.icns` | macOS icon |
| `favicon.ico` | Browser favicon |
| `favicon-32.png`, `favicon-16.png` | Favicon PNGs |
| `apple-touch-icon.png` | iOS home screen icon |
| `source/shachi-icon.png` | Supplied 1024px master |
| `source/shachi-icon-rounded.png` | Generated rounded tile |

## Regenerate

```bash
# Round the supplied PNG master:
cd apps/desktop
node scripts/render-shachi-icon.mjs
cd ../..

# Export all icon sizes and Tauri assets:
python3 scripts/prepare-shachi-assets.py
```

See [docs/brand.md](../docs/brand.md) for usage rules, colors, typography, and SEO.
