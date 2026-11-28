#!/usr/bin/env python3
"""Generate legacy PenguDeck penguin brand assets from the original source.

Usage:
    python3 scripts/prepare-brand-assets.py

Requires Pillow. On macOS, `iconutil` is used to build the .icns file.
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "brand" / "legacy" / "source" / "pengudeck-original.png"
BRAND = ROOT / "brand" / "legacy"
DOCS_ASSETS = ROOT / "docs" / "assets" / "legacy"
ICONSET = BRAND / "pengudeck.iconset"

SIZE = 1024
TOP = (247, 251, 255)
BOTTOM = (214, 232, 250)
NAVY = (11, 27, 51)


def remove_background(image: Image.Image) -> Image.Image:
    """Remove the warm/grey studio backdrop while keeping the mark intact."""
    image = image.convert("RGBA")
    hsv = image.convert("HSV")
    pixels = image.load()
    hsv_pixels = hsv.load()
    width, height = image.size

    for y in range(height):
        for x in range(width):
            hue, saturation, value = hsv_pixels[x, y]
            is_background = (60 <= value <= 235) and (
                saturation <= 55 or (hue <= 60 and saturation <= 150)
            )
            if is_background:
                red, green, blue, _ = pixels[x, y]
                pixels[x, y] = (red, green, blue, 0)

    alpha = image.getchannel("A")
    alpha = alpha.filter(ImageFilter.MinFilter(3))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.4))
    image.putalpha(alpha)
    return image


def decontaminate_edges(image: Image.Image, radius: int = 3) -> Image.Image:
    """Replace semi-transparent edge RGB with the nearest solid logo colour."""
    image = image.copy()
    source = image.load()
    output = image.copy()
    target = output.load()
    width, height = image.size

    for y in range(height):
        for x in range(width):
            red, green, blue, alpha = source[x, y]
            if not 0 < alpha < 250:
                continue

            best_alpha = -1
            best_pixel = None
            for dy in range(-radius, radius + 1):
                for dx in range(-radius, radius + 1):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < width and 0 <= ny < height:
                        neighbour_alpha = source[nx, ny][3]
                        if neighbour_alpha > best_alpha:
                            best_alpha = neighbour_alpha
                            best_pixel = (nx, ny)

            if best_pixel is not None and best_alpha >= 200:
                nr, ng, nb, _ = source[best_pixel[0], best_pixel[1]]
                target[x, y] = (nr, ng, nb, alpha)

    return output


def crop_and_pad(image: Image.Image, padding_ratio: float = 0.08) -> Image.Image:
    """Crop to visible pixels, then centre on a square transparent canvas."""
    bbox = image.getbbox()
    if bbox is None:
        raise ValueError("The source logo is empty after background removal.")

    content = image.crop(bbox)
    width, height = content.size
    longest = max(width, height)
    padding = int(longest * padding_ratio)
    canvas_size = longest + padding * 2
    canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    canvas.alpha_composite(content, ((canvas_size - width) // 2, (canvas_size - height) // 2))
    return canvas.resize((SIZE, SIZE), Image.Resampling.LANCZOS)


def gradient_background(size: int = SIZE) -> Image.Image:
    """Soft ice-blue vertical gradient."""
    image = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(image)
    for y in range(size):
        t = y / (size - 1)
        colour = tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM))
        draw.line((0, y, size, y), fill=(*colour, 255))
    return image


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size - 1, size - 1), radius=radius, fill=255
    )
    return mask


def compose_icon(
    mark: Image.Image,
    rounded: bool,
    scale: float = 0.78,
    shadow: bool = True,
) -> Image.Image:
    """Compose the mark on the ice-blue tile."""
    icon = gradient_background()

    mark_size = int(SIZE * scale)
    mark = mark.resize((mark_size, mark_size), Image.Resampling.LANCZOS)
    offset = ((SIZE - mark_size) // 2, (SIZE - mark_size) // 2)

    if shadow:
        shadow_alpha = mark.getchannel("A").filter(ImageFilter.GaussianBlur(22))
        shadow_alpha = shadow_alpha.point(lambda value: int(value * 0.18))
        shadow_layer = Image.new("RGBA", (mark_size, mark_size), (0, 0, 0, 0))
        shadow_layer.putalpha(shadow_alpha)
        icon.alpha_composite(shadow_layer, (offset[0], offset[1] + 14))

    icon.alpha_composite(mark, offset)

    if rounded:
        icon.putalpha(ImageChops.multiply(icon.getchannel("A"), rounded_mask(SIZE, 224)))

    return icon


def save_sizes(image: Image.Image, prefix: Path, sizes: list[int]) -> None:
    for size in sizes:
        resized = image.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(prefix.with_name(f"{prefix.name}-{size}.png"))


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Missing source logo: {SOURCE}")

    BRAND.mkdir(parents=True, exist_ok=True)
    DOCS_ASSETS.mkdir(parents=True, exist_ok=True)

    source = Image.open(SOURCE).convert("RGBA")
    mark = crop_and_pad(decontaminate_edges(remove_background(source)))

    mark.save(BRAND / "pengudeck-mark.png")
    mark.resize((512, 512), Image.Resampling.LANCZOS).save(
        BRAND / "pengudeck-mark-512.png"
    )
    mark.resize((512, 512), Image.Resampling.LANCZOS).save(
        DOCS_ASSETS / "pengudeck-mark.png"
    )

    square = compose_icon(mark, rounded=False)
    rounded = compose_icon(mark, rounded=True)
    small_square = compose_icon(mark, rounded=False, scale=0.94, shadow=False)
    small_rounded = compose_icon(mark, rounded=True, scale=0.94, shadow=False)
    apple = compose_icon(mark, rounded=False, scale=0.86)

    square.save(BRAND / "pengudeck-icon.png")
    rounded.save(BRAND / "pengudeck-icon-rounded.png")
    rounded.resize((512, 512), Image.Resampling.LANCZOS).save(
        DOCS_ASSETS / "pengudeck-icon.png"
    )

    save_sizes(square, BRAND / "pengudeck-icon", [512, 256, 128, 64])
    save_sizes(rounded, BRAND / "pengudeck-icon-rounded", [512, 256, 128, 64])
    small_square.resize((32, 32), Image.Resampling.LANCZOS).save(
        BRAND / "pengudeck-icon-32.png"
    )
    small_rounded.resize((32, 32), Image.Resampling.LANCZOS).save(
        BRAND / "pengudeck-icon-rounded-32.png"
    )

    # Browser and mobile icons.
    small_square.resize((32, 32), Image.Resampling.LANCZOS).save(
        BRAND / "favicon-32.png"
    )
    small_square.resize((16, 16), Image.Resampling.LANCZOS).save(
        BRAND / "favicon-16.png"
    )
    apple.resize((180, 180), Image.Resampling.LANCZOS).convert("RGB").save(
        BRAND / "apple-touch-icon.png"
    )
    small_square.save(
        BRAND / "favicon.ico",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )

    # macOS .icns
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
        source = small_square if size <= 32 else square
        source.resize((size, size), Image.Resampling.LANCZOS).save(ICONSET / name)

    try:
        subprocess.run(
            ["iconutil", "-c", "icns", str(ICONSET), "-o", str(BRAND / "pengudeck.icns")],
            check=True,
        )
    except (FileNotFoundError, subprocess.CalledProcessError) as error:
        print(f"icns generation skipped: {error}")

    print("Brand assets generated:")
    for path in sorted(BRAND.iterdir()):
        if path.is_file() and path.suffix.lower() in {".png", ".ico", ".icns"}:
            print(f"  {path.relative_to(ROOT)}")
    for path in sorted(DOCS_ASSETS.glob("pengudeck*")):
        print(f"  {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
