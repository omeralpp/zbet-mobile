"""Fit each BTB mark to the geometry of its application surface.

The illustrated crest fills the in-app launch frame. The compact SVG exports
a tight crop for navigation and favicons, plus colour and monochrome launcher
foregrounds. Export the SVG to a transparent 1024px PNG before running this
script in compact mode.

The colour exports only crop, scale and centre the visible artwork. The
monochrome export turns the crest's bright shapes into a launcher tint mask.
The script never scales an undersized source up.

    python scripts/derive-brand-exports.py <illustrated-master.png>
    python scripts/derive-brand-exports.py --compact <rendered-svg.png>

Requires Pillow, for its resampling quality. This is a one-shot tool run when a
new master arrives, not part of the test gate; `npm run check:brand` is what
verifies the result.
"""

import hashlib
import sys
from pathlib import Path

from PIL import Image, ImageChops

CANVAS = 1024

# Alpha at or below this is glow falloff the eye cannot find, so it does not
# count as artwork when the bounds are measured. Same threshold the validator
# uses, deliberately: the two must agree on what "content" means.
VISIBLE_ALPHA = 12

ILLUSTRATED_EXPORTS = [("assets/brand/btb-mark.png", 0.92, False)]
COMPACT_EXPORTS = [
    ("assets/brand/btb-compact-mark.png", 0.92, False),
    ("assets/brand/btb-adaptive-foreground.png", 0.62, False),
    ("assets/brand/btb-adaptive-monochrome.png", 0.62, True),
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def visible_bounds(image: Image.Image) -> tuple[int, int, int, int]:
    alpha = image.getchannel("A")
    mask = alpha.point(lambda value: 255 if value > VISIBLE_ALPHA else 0)
    box = mask.getbbox()
    if box is None:
        raise SystemExit("master has no visible artwork")
    return box


def compact_tint_mask(artwork: Image.Image) -> Image.Image:
    # The dark inset is #0B2034. Each rim, arrow and ball highlight has a
    # channel above 200. Preserve the antialiased transitions between them.
    red, green, blue, alpha = artwork.split()
    peak = ImageChops.lighter(ImageChops.lighter(red, green), blue)
    mask = peak.point(lambda value: max(0, min(255, round(255 * (value - 80) / 120))))
    monochrome = Image.new("RGBA", artwork.size, "white")
    monochrome.putalpha(ImageChops.multiply(mask, alpha))
    return monochrome


def main() -> None:
    args = sys.argv[1:]
    if len(args) == 1:
        exports = ILLUSTRATED_EXPORTS
    elif len(args) == 2 and args[0] == "--compact":
        exports = COMPACT_EXPORTS
    else:
        raise SystemExit(__doc__)

    root = Path(__file__).resolve().parent.parent
    source = Path(args[-1])
    master = Image.open(source).convert("RGBA")

    print(f"master  {source}")
    print(f"        {master.size[0]}x{master.size[1]}  sha256 {sha256(source)}")

    box = visible_bounds(master)
    artwork = master.crop(box)
    print(f"artwork {artwork.size[0]}x{artwork.size[1]} at {box}")

    for relative, span, monochrome in exports:
        target = round(CANVAS * span)
        longest = max(artwork.size)
        if longest < target:
            raise SystemExit(
                f"{relative}: artwork is {longest}px and the target span is "
                f"{target}px — this tool does not scale artwork up"
            )
        scale = target / longest
        size = (round(artwork.size[0] * scale), round(artwork.size[1] * scale))
        source_artwork = compact_tint_mask(artwork) if monochrome else artwork
        resized = source_artwork.resize(size, Image.LANCZOS)

        canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
        canvas.paste(
            resized,
            ((CANVAS - size[0]) // 2, (CANVAS - size[1]) // 2),
        )

        destination = root / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(destination, format="PNG", optimize=True)
        print(
            f"wrote   {relative}  {CANVAS}x{CANVAS}  artwork {size[0]}x{size[1]} "
            f"({span:.0%})  sha256 {sha256(destination)}"
        )


if __name__ == "__main__":
    main()
