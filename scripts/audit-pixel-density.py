"""Inventory artwork and find exact baked-in pixel enlargement for visual review.

Run from any checkout with Python, Pillow and NumPy. The report contains source
measurements. Intended on-screen size, art direction and single-pixel details
still have to be checked in the game.
"""
import json
import re
import subprocess
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "test-output/pixel-density"


def source_files():
    raw = subprocess.check_output(
        ["git", "ls-files", "-co", "--exclude-standard", "-z"], cwd=ROOT
    )
    return sorted({ROOT / p.decode("utf8") for p in raw.split(b"\0") if p})


def edge_grid(image):
    """Return integer replication shared by all visible contours in both axes."""
    # Three samples keep source atlases and large reference sheets inexpensive.
    w, h = image.size
    if min(w, h) < 4:
        return 1
    grid = 0
    for fraction in (0.2, 0.5, 0.8):
        x, y = (int(max(0, n - 256) * fraction) for n in (w, h))
        data = np.asarray(image.crop((x, y, min(w, x+256), min(h, y+256))).convert("RGBA")).copy()
        data[data[:, :, 3] == 0] = 0
        for axis, start in ((0, y), (1, x)):
            adjacent = np.any(np.diff(data, axis=axis) != 0, axis=2)
            edges = np.flatnonzero(adjacent.any(axis=1-axis)) + start + 1
            if len(edges) >= 2:
                grid = int(np.gcd(grid, np.gcd.reduce(np.diff(edges))))
            if grid == 1:
                return 1
    return grid or None


def pixel_records(value):
    if isinstance(value, dict):
        if "width" in value and "height" in value and isinstance(value.get("pixels"), list):
            yield [value["width"], value["height"]]
        else:
            for child in value.values():
                yield from pixel_records(child)
    elif isinstance(value, list) and value and isinstance(value[0], (list, dict)):
        for child in value:
            yield from pixel_records(child)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    files = source_files()
    images, recipes, drawing = [], {}, {}
    for path in files:
        if not path.is_file():
            continue
        name = path.relative_to(ROOT).as_posix()
        folder = name.split("/")[0]
        if path.suffix.lower() in {".png",".jpg",".jpeg",".webp",".gif",".ico"}:
            with Image.open(path) as image:
                grid = edge_grid(image)
                images.append({"file":name, "width":image.width, "height":image.height, "sampledPixelStep":grid})
        elif folder in {"assets","authored","worlds"} and path.suffix == ".json":
            sizes = Counter(tuple(size) for size in pixel_records(json.loads(path.read_text(encoding="utf-8-sig"))))
            if sizes:
                recipes[name] = {f"{w}x{h}":count for (w,h),count in sizes.items()}
        elif folder == "src" and path.suffix in {".mjs",".js"}:
            calls = [i for i,line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(),1)
                     if re.search(r"\.\s*drawImage\s*\(",line)]
            if calls:
                drawing[name] = calls
    totals = {"rasterFiles":len(images), "byDirectory":dict(Counter(r["file"].split("/")[0] for r in images)),
              "indexedSpriteRecords":sum(sum(c.values()) for c in recipes.values()), "drawImageModules":len(drawing)}
    (OUTPUT/"inventory.json").write_text(json.dumps({"totals":totals,"images":images,"indexedSprites":recipes,"drawCalls":drawing},indent=2),encoding="utf8")
    print(json.dumps(totals))


if __name__ == "__main__":
    main()

