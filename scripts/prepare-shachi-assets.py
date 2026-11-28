#!/usr/bin/env python3
"""Generate Shachi icon assets from the 1024px source render.

Usage:
    python3 scripts/prepare-shachi-assets.py

Requires macOS `sips` and `iconutil` (already present on macOS).
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "brand" / "source" / "shachi-icon.png"
ROUNDED_SOURCE = ROOT / "brand" / "source" / "shachi-icon-rounded.png"
BRAND = ROOT / "brand"
PUBLIC = ROOT / "apps" / "desktop" / "public"
TAURI_ICONS = ROOT / "apps" / "desktop" / "src-tauri" / "icons"
DOCS_ASSETS = ROOT / "docs" / "assets"
ICONSET = BRAND / "shachi.iconset"


def run(*args: str) -> None:
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def resize(size: int, destination: Path, source: Path = SOURCE) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    run("sips", "-z", str(size), str(size), str(source), "--out", str(destination))


def copy(source: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, destination)


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Missing source icon: {SOURCE}")

    for directory in (BRAND, PUBLIC, TAURI_ICONS, DOCS_ASSETS):
        directory.mkdir(parents=True, exist_ok=True)

    if not ROUNDED_SOURCE.exists():
        raise SystemExit(
            "Missing rounded master. Run `node scripts/render-shachi-icon.mjs` first."
        )

    # Master and runtime icon.
    copy(SOURCE, BRAND / "shachi-icon.png")
    copy(ROUNDED_SOURCE, BRAND / "shachi-icon-rounded.png")
    resize(512, PUBLIC / "shachi-icon.png", ROUNDED_SOURCE)
    resize(512, DOCS_ASSETS / "shachi-icon.png", ROUNDED_SOURCE)

    # Scaled brand exports.
    for size in (512, 256, 128, 64, 32):
        resize(size, BRAND / f"shachi-icon-{size}.png", SOURCE)
        resize(size, BRAND / f"shachi-icon-rounded-{size}.png", ROUNDED_SOURCE)

    # Browser icons.
    resize(32, PUBLIC / "favicon-32.png", ROUNDED_SOURCE)
    resize(16, PUBLIC / "favicon-16.png", ROUNDED_SOURCE)
    resize(180, PUBLIC / "apple-touch-icon.png", SOURCE)
    copy(PUBLIC / "favicon-32.png", BRAND / "favicon-32.png")
    copy(PUBLIC / "favicon-16.png", BRAND / "favicon-16.png")
    copy(PUBLIC / "apple-touch-icon.png", BRAND / "apple-touch-icon.png")

    # ICO (Windows + favicon).
    run(
        "sips",
        "-s",
        "format",
        "ico",
        str(PUBLIC / "favicon-32.png"),
        "--out",
        str(PUBLIC / "favicon.ico"),
    )
    copy(PUBLIC / "favicon.ico", BRAND / "favicon.ico")

    # macOS .icns.
    if ICONSET.exists():
        shutil.rmtree(ICONSET)
    ICONSET.mkdir(parents=True)
    for size, name in [
        (16, "icon_16x16.png"),
        (32, "icon_16x16@2x.png"),
        (32, "icon_32x32.png"),
        (64, "icon_32x32@2x.png"),
        (128, "icon_128x128.png"),
        (256, "icon_128x128@2x.png"),
        (256, "icon_256x256.png"),
        (512, "icon_256x256@2x.png"),
        (512, "icon_512x512.png"),
        (1024, "icon_512x512@2x.png"),
    ]:
        resize(size, ICONSET / name, ROUNDED_SOURCE)

    run("iconutil", "-c", "icns", str(ICONSET), "-o", str(BRAND / "shachi.icns"))
    copy(BRAND / "shachi.icns", TAURI_ICONS / "icon.icns")

    # Tauri raster icons.
    resize(32, TAURI_ICONS / "32x32.png", ROUNDED_SOURCE)
    resize(128, TAURI_ICONS / "128x128.png", ROUNDED_SOURCE)
    resize(256, TAURI_ICONS / "128x128@2x.png", ROUNDED_SOURCE)
    resize(1024, TAURI_ICONS / "icon.png", ROUNDED_SOURCE)

    # Windows ICO for Tauri.
    resize(256, BRAND / "shachi-icon-256-tmp.png", ROUNDED_SOURCE)
    run(
        "sips",
        "-s",
        "format",
        "ico",
        str(BRAND / "shachi-icon-256-tmp.png"),
        "--out",
        str(TAURI_ICONS / "icon.ico"),
    )
    (BRAND / "shachi-icon-256-tmp.png").unlink(missing_ok=True)

    # Icon mark exports for docs.
    resize(512, BRAND / "shachi-mark.png", SOURCE)
    resize(512, BRAND / "shachi-mark-512.png", SOURCE)
    resize(512, DOCS_ASSETS / "shachi-mark.png", SOURCE)

    print("Shachi icon assets generated.")


if __name__ == "__main__":
    main()
