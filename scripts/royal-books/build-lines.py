#!/usr/bin/env python3
"""The printed line itself, for every page of the royal library that was looked at by eye (src/data/royalLibrary2029.js, SEEN).
One strip per subject: public/book-data/royal-lines.<subject>.webp, rows of ROW px in the order of royal-library.lines.json.
  python3 -I scripts/royal-books/build-lines.py <folder with <slug>.pdf> <seen.json>
seen.json is `node scripts/royal-books/seen.mjs`. Needs poppler (pdftotext, pdftoppm) and Pillow. No arithmetic, no text is produced here."""
import html, json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

pdfs, seen = Path(sys.argv[1]), json.load(open(sys.argv[2]))
out = Path(__file__).resolve().parents[2] / "public" / "book-data"
KEY = {"yetzirah": "יצירה", "letters": "אותיות", "paths": "נתיבות", "sefirot": "ספירות", "names72": "שמות", "name": "המפורש", "limbs": "רמח", "chariot": "מרכבה", "mitzvot": "תריג"}
BEFORE = {"yetzirah": "ספר", "letters": "כב", "paths": "לב", "names72": "עב", "name": "שם", "sefirot": "עשר"}
DPI, WIDE, ROW = 220, 760, 84
bare = lambda t: re.sub(r"[^א-ת]", "", html.unescape(t))

def line(job):
    subject, slug, page = job
    pdf = pdfs / f"{slug}.pdf"
    box = subprocess.run(["pdftotext", "-bbox", "-f", str(page), "-l", str(page), str(pdf), "-"], capture_output=True, text=True).stdout
    width = float(re.search(r'<page width="([\d.]+)"', box).group(1))
    words = [(*map(float, w[:4]), bare(w[4])) for w in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>', box)]
    words = [w for w in words if w[4]]
    # Every extraction here stores a line right to left, some letter by letter: rebuild the line and find the word in it.
    rows = []
    for w in sorted(words, key=lambda w: (w[1] + w[3]) / 2):
        middle = (w[1] + w[3]) / 2
        if rows and abs(rows[-1][0] - middle) < 4: rows[-1][1].append(w)
        else: rows.append([middle, [w]])
    hits = []
    for _, row in rows:
        row.sort(key=lambda w: -w[2])
        for flip in (False, True):
            chars = [(c, w) for w in row for c in (w[4][::-1] if flip else w[4])]
            text, at = "".join(c for c, _ in chars), -1
            while (at := text.find(KEY[subject], at + 1)) >= 0:
                near = text[max(0, at - 9):at]
                hits.append((0 if BEFORE.get(subject, "") in near else 1, chars[at + len(KEY[subject]) // 2][1]))
    if not hits: return job, None
    word = min(hits, key=lambda h: h[0])[1]
    name = f"/tmp/royal-line-{subject}-{slug}-{page}"
    subprocess.run(["pdftoppm", "-r", str(DPI), "-f", str(page), "-l", str(page), "-gray", "-png", "-singlefile", str(pdf), name], check=True)
    image = Image.open(name + ".png").convert("L"); scale = image.width / width
    Path(name + ".png").unlink()
    x, y = (word[0] + word[2]) / 2 * scale, (word[1] + word[3]) / 2 * scale
    strip = Image.new("L", (WIDE, ROW), 255); left, top = int(x - WIDE / 2), int(y - ROW / 2)
    part = image.crop((max(0, left), max(0, top), min(image.width, left + WIDE), min(image.height, top + ROW)))
    strip.paste(part, (max(0, -left), max(0, -top)))
    # The black edge of a scan is not print: a column that is almost all ink is cleared.
    pixels = strip.load()
    for cx in range(WIDE):
        if sum(pixels[cx, cy] < 140 for cy in range(ROW)) > ROW * .8:
            for cy in range(ROW): pixels[cx, cy] = 255
    return job, strip

jobs = [(s, b, p) for s, books in seen.items() if s in KEY for b, pages in books.items() for p in pages if (pdfs / f"{b}.pdf").exists()]
with ThreadPoolExecutor(6) as pool: done = list(pool.map(line, jobs))
index = {}
for subject in KEY:
    rows = [(j, im) for j, im in done if j[0] == subject and im]
    if not rows: continue
    strip = Image.new("L", (WIDE, ROW * len(rows)), 255)
    for i, (_, im) in enumerate(rows): strip.paste(im, (0, i * ROW))
    file = out / f"royal-lines.{subject}.webp"; ink = strip.point(lambda v: 255 if v < 140 else 0); black = Image.new("L", ink.size, 0)
    Image.merge("RGBA", (black, black, black, ink)).save(file, lossless=True, method=6)  # two levels of ink on nothing: the page colours it
    index[subject] = [[j[1], j[2]] for j, _ in rows]; print(subject, len(rows), file.stat().st_size)
(out / "royal-library.lines.json").write_text(json.dumps({"schema": "royal-library-lines.v1", "width": WIDE, "row": ROW, "rows": index}, separators=(",", ":")) + "\n")
print("no box:", [j for j, im in done if not im])
