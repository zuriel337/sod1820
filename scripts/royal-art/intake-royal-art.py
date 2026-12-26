"""Bring finished pictures into the art kit of the palace: intake-royal-art.py <folder of pictures> <kit name> [--write]

The folder holds PNG or WebP pictures named by their slot:
  ring-<stone>.png · active.png · rule-<stone>.png · face-<primary|glass|sheet|bar>.png · scene-<name>-<wide|tall>[-day|-parchment].png
  stones: azure teal ruby amethyst steel · scenes: gate hall waves horizon chat (or a new name)

Without --write it only checks and reports. With --write it cuts every picture to its size, writes it to public/royal337/art/<kit>/ and prints the lines for
src/lib/royalArtKit2029.js. It draws nothing and changes no colour. The rules are in slots.json, beside this file."""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SLOTS = json.loads((HERE / "slots.json").read_text(encoding="utf8"))
NAME = re.compile(r"^(?:ring-(?P<ring>[a-z]+)|(?P<active>active)|rule-(?P<rule>[a-z]+)|face-(?P<face>primary|glass|sheet|bar)|scene-(?P<scene>[a-z]+)-(?P<shape>wide|tall)(?:-(?P<light>day|parchment))?)$")


def save(im, path, limit):
    """The best quality that fits the weight of the slot, never under 62."""
    for quality in (90, 86, 82, 78, 74, 70, 66, 62):
        im.save(path, "WEBP", quality=quality, alpha_quality=92, method=6)
        if path.stat().st_size <= limit * 1024:
            return quality
    return None


def look(im, spec, problems, name):
    alpha = np.asarray(im.convert("RGBA"))[..., 3]
    if spec.get("alpha") and alpha.min() > 8:
        problems.append(f"{name}: the background is not transparent")
    if "clear" in spec:
        h, w = alpha.shape
        y, x = np.ogrid[:h, :w]
        middle = (x - w / 2) ** 2 + (y - h / 2) ** 2 < (spec["clear"] * min(w, h) / 2) ** 2
        if (alpha[middle] > 24).mean() > 0.01:
            problems.append(f"{name}: the middle {round(spec['clear'] * 100)}% must stay empty")
        if abs(w / h - 1) > 0.01:
            problems.append(f"{name}: must be a square, it is {w}x{h}")
    if "ratio" in spec and abs(im.width / im.height / spec["ratio"] - 1) > 0.12:
        problems.append(f"{name}: must be {spec['ratio']} times as wide as it is high, it is {im.width}x{im.height}")
    if "source" in spec and im.width < spec["source"] * 0.7:
        problems.append(f"{name}: too small ({im.width} wide), {spec['source']} is wanted")


def fit(im, size):
    """Cover the wanted frame from the middle; never stretch."""
    w, h = size
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def main(folder, kit, write):
    if not re.fullmatch(r"[a-z][a-z0-9-]{1,30}", kit):
        sys.exit("kit name: small latin letters, digits and hyphens")
    out = HERE.parents[1] / "public/royal337/art" / kit
    problems, lines, found = [], {}, 0
    if write:
        out.mkdir(parents=True, exist_ok=True)
    for file in sorted(Path(folder).iterdir()):
        if file.suffix.lower() not in (".png", ".webp"):
            continue
        at = NAME.match(file.stem)
        if not at:
            problems.append(f"{file.name}: not the name of a slot")
            continue
        found += 1
        im = Image.open(file)
        im.load()
        jobs = []
        if at["scene"]:
            shape, light = at["shape"], (at["light"] or "")
            spec = SLOTS["scene"][shape]
            if im.width < spec["size"][0] * 0.7 or im.height < spec["size"][1] * 0.7:
                problems.append(f"{file.name}: too small ({im.width}x{im.height}), {spec['size'][0]}x{spec['size'][1]} is wanted")
            key = shape + light.capitalize()
            jobs.append((fit(im.convert("RGB"), spec["size"]), f"scene-{at['scene']}-{shape}{'-' + light if light else ''}.webp", spec["kb"], f"scenes.{at['scene']}.{key}"))
        else:
            spec = SLOTS["medal"]["ring"] if at["ring"] else SLOTS["medal"]["active"] if at["active"] else SLOTS["rule"] if at["rule"] else SLOTS["face"]
            look(im, spec, problems, file.name)
            for slot, width in spec["sizes"].items():
                size = (width, round(im.height * width / im.width))
                small = im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")
                where = f"stones.{at['ring']}.{slot}" if at["ring"] else "medal.active" if at["active"] else f"stones.{at['rule']}.rule" if at["rule"] else f"faces.{at['face']}"
                jobs.append((small, f"{file.stem}-{width}.webp", spec["kb"][slot], where))
        for small, name, limit, where in jobs:
            if write:
                quality = save(small, out / name, limit)
                if quality is None:
                    problems.append(f"{name}: heavier than {limit} KB even at quality 62")
                print(f"{name}: {small.width}x{small.height}, {(out / name).stat().st_size / 1024:.1f} KB of {limit}")
            lines[where] = f"art/{kit}/{name}"
    print(f"\n{found} pictures, {len(problems)} problems")
    for problem in problems:
        print(" -", problem)
    print("\nFor the kit in src/lib/royalArtKit2029.js:")
    for where, name in lines.items():
        print(f"  {where}: \"{name}\"")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--write"]
    if len(args) != 2:
        sys.exit(__doc__)
    main(args[0], args[1], "--write" in sys.argv)
