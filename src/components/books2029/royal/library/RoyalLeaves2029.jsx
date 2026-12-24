import React, { useMemo } from "react";
// The fore-edge of a book: one line for each page, a breath between chapters, light where the subject is.
const H = 60, STEP = 4;
export default function RoyalLeaves2029({ manifest, seen, maybe, longest, label, onPage }) {
  const { place, width, plain, chapters } = useMemo(() => {
    const at = new Map(), cuts = new Set(manifest.chapters.map(c => c.from)); let x = 2, d = "";
    for (let page = 1; page <= manifest.pdfPages; page++) { if (page > 1 && cuts.has(page)) x += STEP * 1.6; at.set(page, x); x += STEP; }
    const total = x; for (const [page, px] of at) { const lift = (page * 7919 % 5) * 1.1; at.set(page, total - px); d += `M${(total - px).toFixed(1)} ${H - 4}V${(24 + lift).toFixed(1)}`; }
    return { place: at, width: total, plain: d, chapters: cuts.size };
  }, [manifest]);
  const strokes = pages => pages.map(page => `M${place.get(page).toFixed(1)} ${H - 4}V4`).join("");
  const click = event => {
    const box = event.currentTarget.getBoundingClientRect(), x = (event.clientX - box.left) / box.width * width, lit = [...seen, ...maybe];
    const near = (pages, reach) => pages.map(p => [Math.abs(place.get(p) - x), p]).filter(([far]) => far <= reach).sort((a, b) => a[0] - b[0])[0]?.[1];
    const page = near(lit, 14 * width / box.width) ?? near([...place.keys()], 1e9); if (page) onPage(page);
  };
  return <svg className="arh29-leaves" viewBox={`0 0 ${width} ${H}`} preserveAspectRatio="none" style={{ "--share": manifest.pdfPages / longest }} role="img" aria-label={label} data-chapters={chapters} data-shut={!onPage || undefined} onClick={onPage ? click : undefined}>
    <rect width={width} height={H} fill="transparent" /><path className="leaf" d={plain} />{maybe.length > 0 && <path className="maybe" d={strokes(maybe)} />}{seen.length > 0 && <path className="seen" d={strokes(seen)} />}
  </svg>;
}
