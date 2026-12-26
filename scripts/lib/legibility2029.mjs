// LEGIBILITY OVER LIVING SCENERY (ZURIEL 26.12.2026). One measurement for every room: are the words readable at EVERY moment of the motion, on the pixels the visitor really sees?
//   const { measureLegibility } = await import("../scripts/lib/legibility2029.mjs");
//   const out = await measureLegibility(page, "[data-veil]", { frames: 12, every: 250 });   // out.worst.ratio ≥ 4.5 (3 for large text)
// How: the ink of each line is read from the page, the ink is made invisible, and the pixels behind the line are photographed again and again while the scenery moves.
// `floor` is the contrast of the least readable 1% of those pixels, in the worst frame. Nothing is stopped, dimmed or frozen for the photograph.

const channel = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export const luminance = ([r, g, b]) => .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
export const contrast = (a, b) => { const [x, y] = [a, b].sort((m, n) => n - m); return (x + .05) / (y + .05); };
export const hexToRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const over = (ground, strength, pixel) => ground.map((v, i) => v * strength + pixel[i] * (1 - strength));

// The least veil that keeps `ink` at `target` over any pixel at all: the worst scenery is pure white behind light ink and pure black behind dark ink.
export function veilNeeded(ink, ground, target = 4.5) {
  const text = luminance(ink), worst = text > luminance(ground) ? [255, 255, 255] : [0, 0, 0];
  for (let step = 100; step >= 0; step -= 1) if (contrast(text, luminance(over(ground, step / 100, worst))) < target) return (step + 1) / 100;
  return 0;
}

async function readLines(page, selector) {
  return page.evaluate(sel => {
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = value => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = value; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data]; };
    const lines = [];
    for (const root of document.querySelectorAll(sel)) {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (!node.data.trim()) continue;
        const own = node.parentElement, style = getComputedStyle(own), size = parseFloat(style.fontSize), range = document.createRange();
        if (own.closest("[aria-hidden=true]") || !own.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        range.selectNodeContents(node);
        // A line counts only where it is really on top: not clipped for screen readers, not under a sheet or a bar.
        const onTop = box => { const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, box.left + box.width / 2)), Math.min(innerHeight - 1, Math.max(0, box.top + box.height / 2))); return style.pointerEvents === "none" || hit && (hit === own || own.contains(hit) || hit.contains(own) && !hit.matches("html,body")); };
        for (const box of range.getClientRects()) if (box.width > 3 && box.height > 3 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth && onTop(box))
          lines.push({ text: node.data.trim().slice(0, 40), ink: rgb(style.color), large: size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700),
            x: Math.max(0, box.left), y: Math.max(0, box.top), w: Math.min(box.right, innerWidth) - Math.max(0, box.left), h: Math.min(box.bottom, innerHeight) - Math.max(0, box.top) });
      }
    }
    return lines;
  }, selector);
}

export async function measureLegibility(page, selector, { frames = 8, every = 200, bad = .01 } = {}) {
  const { default: sharp } = await import("sharp");
  const lines = await readLines(page, selector);
  if (!lines.length) return { lines: [], worst: null, passes: false, frames: 0 };
  const hide = await page.addStyleTag({ content: `${selector},${selector.split(",").map(s => `${s.trim()} *`).join(",")}{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;transition:none!important}` });
  for (const line of lines) line.floor = Infinity;
  try {
    for (let frame = 0; frame < frames; frame += 1) {
      if (frame) await page.waitForTimeout(every);
      const { data, info } = await sharp(await page.screenshot({ scale: "css" })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      for (const line of lines) {
        const ratios = [], ink = line.ink.slice(0, 3), alpha = line.ink[3] / 255;
        const x1 = Math.min(info.width, Math.ceil(line.x + line.w)), y1 = Math.min(info.height, Math.ceil(line.y + line.h));
        for (let y = Math.floor(line.y); y < y1; y += 2) for (let x = Math.floor(line.x); x < x1; x += 2) {
          const at = (y * info.width + x) * 3, pixel = [data[at], data[at + 1], data[at + 2]];
          ratios.push(contrast(luminance(alpha < 1 ? over(ink, alpha, pixel) : ink), luminance(pixel)));
        }
        if (!ratios.length) continue;
        ratios.sort((a, b) => a - b);
        const floor = ratios[Math.floor(ratios.length * bad)];
        if (floor < line.floor) { line.floor = floor; line.frame = frame; }
      }
    }
  } finally { await hide.evaluate(node => node.remove()); }
  const seen = lines.filter(line => Number.isFinite(line.floor)).map(({ text, large, floor, frame }) => ({ text, large, frame, ratio: Math.round(floor * 100) / 100, needs: large ? 3 : 4.5 }));
  const worst = seen.reduce((a, b) => !a || b.ratio / b.needs < a.ratio / a.needs ? b : a, null);
  return { lines: seen, worst, passes: seen.every(line => line.ratio >= line.needs), frames };
}
