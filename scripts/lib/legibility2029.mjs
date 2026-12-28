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

// THE WHOLE SCREEN AS IT IS SEEN (ZURIEL 28.12.2026): what a list of styles cannot say. The same measurement as above, for every word of a page, wherever it stands: on a picture, on moving
// scenery, inside a field. Beside it the colours that are not of the palace, the light of the screen, and the edges of the fields. It is evidence for the eye and no verdict on beauty.
//   const { look, sheet } = await measureLook(page, { palettes });   // sheet = one picture with the weakest words, cut from the screen itself

export function oklch([r, g, b]) {
  const [x, y, z] = [r, g, b].map(channel);
  const l = Math.cbrt(.4122214708 * x + .5363325363 * y + .0514459929 * z), m = Math.cbrt(.2119034982 * x + .6806995451 * y + .1073969566 * z), s = Math.cbrt(.0883024619 * x + .2817188376 * y + .6299787005 * z);
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, c = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return { l: .2104542553 * l + .793617785 * m - .0040720468 * s, c: Math.hypot(a, c), h: (Math.atan2(c, a) * 180 / Math.PI + 360) % 360 };
}
const HUES = [["red", 45], ["amber", 75], ["gold", 110], ["green", 170], ["turquoise", 220], ["blue", 285], ["purple", 330], ["pink", 360]];
export const hueName = h => HUES.find(([, end]) => (h < 10 ? h + 350 : h) < end)?.[0] ?? "pink";
const hueGap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const hex = rgb => "#" + rgb.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join("");

/** A colour that stands far from every colour of the palace: another hue, or a brown surface. Greys and soft mixtures of canonical colours are not foreign. */
export function foreignColour(rgb, canonical, role) {
  const at = oklch(rgb);
  if (role === "surface" && at.l > .22 && at.l < .6 && at.c > .045 && at.h > 35 && at.h < 85) return "brown surface";
  if (at.c < .06) return null;
  const near = canonical.map(oklch).filter(one => one.c >= .04);
  return near.length && Math.min(...near.map(one => hueGap(one.h, at.h))) > 22 ? `foreign ${hueName(at.h)}` : null;
}

// Runs in the page: every word on the screen now, with its ink; every field; every painted colour.
function readScreen(first) {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = value => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = "#000"; probe.fillStyle = value; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data]; };
  const ids = window.__lookIds ??= new WeakMap(), id = node => { if (!ids.has(node)) ids.set(node, window.__lookNext = (window.__lookNext || 0) + 1); return ids.get(node); };
  const name = node => { const own = node.nodeType === 1 ? node : node.parentElement, tag = one => [one.localName, ...[...one.classList].slice(0, 2)].join("."); return own.classList.length ? tag(own) : `${own.parentElement ? tag(own.parentElement) + ">" : ""}${own.localName}`; };
  const faint = node => { let all = 1; for (let at = node; at; at = at.parentElement) all *= Number(getComputedStyle(at).opacity); return all; };
  const inView = box => box.width > 3 && box.height > 3 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
  const cut = box => ({ x: Math.max(0, box.left), y: Math.max(0, box.top), w: Math.min(box.right, innerWidth) - Math.max(0, box.left), h: Math.min(box.bottom, innerHeight) - Math.max(0, box.top) });
  const onTop = (own, box) => { const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, box.left + box.width / 2)), Math.min(innerHeight - 1, Math.max(0, box.top + box.height / 2))); return getComputedStyle(own).pointerEvents === "none" || hit && (hit === own || own.contains(hit) || hit.contains(own) && !hit.matches("html,body")); };
  const off = own => own.closest("[aria-hidden=true],:disabled,[aria-disabled=true]") || !own.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const lines = [], fields = [], colours = [], held = node => { for (let at = node; at; at = at.parentElement) if (/fixed|sticky/.test(getComputedStyle(at).position)) return true; return false; };
  const line = (own, style, box, kind, text) => {
    const size = parseFloat(style.fontSize), clip = kind === "text" && style.webkitBackgroundClip === "text", fill = own.namespaceURI.endsWith("svg") ? style.fill : style.webkitTextFillColor || style.color;
    if (clip) own.setAttribute("data-look-clip", "");
    const stops = clip ? (style.backgroundImage.match(/(?:rgba?|color|oklab|oklch|hsla?)\([^()]*\)|#[0-9a-f]{3,8}/gi) || []).map(rgb).filter(one => one[3] > 200) : [];
    const inks = stops.length ? stops : [rgb(fill)], alpha = faint(own);
    if (inks[0][3] * alpha < 20) return;   // drawn by something else, or on its way in
    lines.push({ id: id(own), of: name(own), kind, text: text.trim().replace(/\s+/g, " ").slice(0, 32), inks: inks.map(one => [one[0], one[1], one[2], one[3] / 255 * alpha]), size: Math.round(size), large: size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700), top: Math.round(box.top + scrollY), ...cut(box) });
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!/[\p{L}\p{N}]/u.test(node.data)) continue;
    const own = node.parentElement; if (off(own) || own.closest("script,style,noscript,template")) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    // The last strip above the lower bar stands in the shade of the bar: a reader scrolls past it, and the next stop measures those words.
    for (const box of range.getClientRects()) if (inView(box) && onTop(own, box) && (box.bottom < innerHeight - 110 || held(own))) line(own, getComputedStyle(own), box, "text", node.data);
  }
  for (const own of document.querySelectorAll("input:not([type=hidden],[type=range],[type=checkbox],[type=radio],[type=file],[type=color]),textarea,select")) {
    const box = own.getBoundingClientRect(); if (off(own) || !inView(box) || !onTop(own, box)) continue;
    const style = getComputedStyle(own), inner = { left: box.left + parseFloat(style.paddingLeft), right: box.right - parseFloat(style.paddingRight), top: box.top + box.height * .3, bottom: box.top + box.height * .7 }; inner.width = inner.right - inner.left; inner.height = inner.bottom - inner.top;
    if (own.value) line(own, style, inner, "value", own.localName); else if (own.placeholder) line(own, getComputedStyle(own, "::placeholder"), inner, "placeholder", own.placeholder);
    let edge = own; const bare = node => { const at = getComputedStyle(node); return !(parseFloat(at.borderBlockEndWidth) > 0 && rgb(at.borderBlockEndColor)[3] > 20) && rgb(at.backgroundColor)[3] < 20 && at.backgroundImage === "none"; };
    while (edge.parentElement && bare(edge) && edge.parentElement.getBoundingClientRect().height <= box.height * 1.9) edge = edge.parentElement;
    fields.push({ id: id(own), of: name(own), bare: bare(edge), ...cut(edge.getBoundingClientRect()) });
  }
  if (first) for (const own of document.body.querySelectorAll("*")) {
    const box = own.getBoundingClientRect(); if (!box.width || !box.height || off(own) || own.closest("[data-art],.r29-scenery,svg,canvas")) continue;
    const style = getComputedStyle(own), area = Math.min(box.width, innerWidth) * box.height / (innerWidth * innerHeight), say = (role, value) => { const at = rgb(value); if (at[3] > 150) colours.push([role, at.slice(0, 3).join(), area, name(own)]); };
    if ([...own.childNodes].some(node => node.nodeType === 3 && node.data.trim())) say("text", style.color);
    say("surface", style.backgroundColor); if (parseFloat(style.borderBlockEndWidth) > 0 && style.borderBlockEndStyle !== "none") say("line", style.borderBlockEndColor);
  }
  const room = []; if (first) for (const own of document.querySelectorAll("html,.sod29-root,.sod29-content,.sod29-content>*")) for (const [key, [value]] of own.computedStyleMap()) if (/^--(?:room|art)-/.test(key)) { const at = String(value).trim(); if (CSS.supports("color", at)) room.push(rgb(at).slice(0, 3)); }
  return { lines, fields, colours, room, height: document.documentElement.scrollHeight, view: innerHeight };
}
const HIDE = "*,*::before,*::after,*::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;transition:none!important}svg text,svg tspan{fill:transparent!important}[data-look-clip]{background:none!important}";
const RESTLESS = 1.6;   // the ground behind one line runs from dark to light by this much: a word on a busy picture is hard to read also when its contrast is lawful

export async function measureLook(page, { stops = 4, frames = 2, every = 250, canonical = [], words = true } = {}) {
  const { default: sharp } = await import("sharp");
  const shot = async () => sharp(await page.screenshot({ scale: "css" })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const all = new Map(), fields = new Map(), cuts = new Map(); let painted = [], light = null, room = [];
  for (let stop = 0; stop < stops; stop += 1) {
    const place = await page.evaluate(at => { scrollTo({ top: at * innerHeight * .85, behavior: "instant" }); return [scrollY, at * innerHeight * .85]; }, stop);
    if (stop && place[1] - place[0] > 200) break;   // the foot of the page was already seen
    await page.waitForTimeout(stop ? 350 : 100);
    const seen = await page.evaluate(readScreen, !stop), whole = await shot();
    if (!stop) { painted = seen.colours; room = seen.room; light = readLight(whole); }
    for (const field of seen.fields) if (!field.bare && !fields.has(field.id)) fields.set(field.id, { ...field, ratio: fieldEdge(whole, field) });
    const hide = await page.addStyleTag({ content: HIDE });
    for (const line of seen.lines) line.floor = Infinity;
    try {
      for (let frame = 0; frame < frames; frame += 1) {
        await page.waitForTimeout(frame ? every : 60);
        const ground = await shot();
        for (const line of seen.lines) readGround(ground, line);
      }
    } finally { await hide.evaluate(node => node.remove()); }
    for (const line of seen.lines) {
      const had = all.get(line.id); if (!Number.isFinite(line.floor) || had && had.floor / had.needs <= line.floor / line.needs) continue;
      all.set(line.id, line); cuts.set(line.id, whole);
    }
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  const list = [...all.values()], say = ({ of, kind, text, floor, needs, ink, ground, size, top, rough }) => ({ of, ...(kind === "text" ? {} : { kind }), ...(words ? { text } : {}), ratio: +floor.toFixed(2), needs, ink, ground, size, top, rough: +rough.toFixed(2) });
  const weak = list.filter(line => line.floor < line.needs - .05).sort((a, b) => a.floor / a.needs - b.floor / b.needs), restless = list.filter(line => line.rough >= RESTLESS && !weak.includes(line)).sort((a, b) => b.rough - a.rough);
  const foreign = new Map(), known = [...canonical, ...room];
  for (const [role, colour, area, of] of painted) { const rgb = colour.split(",").map(Number), why = foreignColour(rgb, known, role); if (!why) continue; const key = `${why} ${role} ${hex(rgb)}`, had = foreign.get(key) || { why, role, colour: hex(rgb), area: 0, times: 0, of }; had.area += area; had.times += 1; foreign.set(key, had); }
  const picks = [...weak.slice(0, 6), ...restless.slice(0, 2)];
  return {
    look: {
      words: list.length, onPicture: list.filter(line => line.rough >= 1.25).length, weak: weak.length, weakest: weak.slice(0, 8).map(say), restless: restless.length, busiest: restless.slice(0, 4).map(say),
      faintFields: [...fields.values()].filter(field => field.ratio < 3).slice(0, 4).map(({ of, ratio }) => ({ of, ratio: +ratio.toFixed(2) })),
      foreign: [...foreign.values()].sort((a, b) => b.area - a.area).slice(0, 6).map(one => ({ ...one, area: +one.area.toFixed(3) })), light,
    },
    sheet: picks.length ? await cutSheet(sharp, picks.map(line => ({ line, shot: cuts.get(line.id) }))) : null,
  };
}
function readGround({ data, info }, line) {
  const ratios = [], lights = [], sum = [0, 0, 0], x1 = Math.min(info.width, Math.ceil(line.x + line.w)), y1 = Math.min(info.height, Math.ceil(line.y + line.h)), step = line.w * line.h > 40000 ? 4 : 2;
  const inks = line.inks.map(ink => ({ ink, own: luminance(ink) }));
  for (let y = Math.floor(line.y); y < y1; y += step) for (let x = Math.floor(line.x); x < x1; x += step) {
    const at = (y * info.width + x) * 3, pixel = [data[at], data[at + 1], data[at + 2]], under = luminance(pixel);
    ratios.push(Math.min(...inks.map(({ ink, own }) => contrast(ink[3] < 1 ? luminance(over(ink, ink[3], pixel)) : own, under)))); lights.push(under); for (let i = 0; i < 3; i += 1) sum[i] += pixel[i];
  }
  if (!ratios.length) return;
  ratios.sort((a, b) => a - b); lights.sort((a, b) => a - b);
  const floor = ratios[Math.floor(ratios.length * .02)], rough = contrast(lights[Math.floor(lights.length * .97)], lights[Math.floor(lights.length * .05)]);
  line.needs = line.large ? 3 : 4.5; line.rough = Math.max(line.rough || 1, rough);
  if (floor < line.floor) { line.floor = floor; line.ink = hex(line.inks[0]); line.ground = hex(sum.map(v => v / ratios.length)); }
}
function fieldEdge({ data, info }, box) {   // the strongest step between the ground outside a field and its line or its fill, at the middle of its foot
  const at = (x, y) => { const i = (Math.max(0, Math.min(info.height - 1, Math.round(y))) * info.width + Math.max(0, Math.min(info.width - 1, Math.round(x)))) * 3; return luminance([data[i], data[i + 1], data[i + 2]]); };
  const steps = []; for (let i = 3; i <= 7; i += 1) { const x = box.x + box.w * i / 10, out = at(x, box.y + box.h + 3); steps.push(Math.max(...[0, 1, 2, 4].map(d => contrast(out, at(x, box.y + box.h - 1 - d))))); }
  return steps.sort((a, b) => a - b)[2];
}
export function readLight({ data, info }) {
  const lights = [], hues = {}; let chroma = 0, n = 0;
  for (let y = 4; y < info.height; y += 9) for (let x = 4; x < info.width; x += 9) { const at = (y * info.width + x) * 3, one = oklch([data[at], data[at + 1], data[at + 2]]); lights.push(one.l); chroma += one.c; n += 1; if (one.c > .04) hues[hueName(one.h)] = (hues[hueName(one.h)] || 0) + 1; }
  lights.sort((a, b) => a - b); const at = share => +lights[Math.floor(lights.length * share)].toFixed(2);
  return { mean: +(lights.reduce((a, b) => a + b, 0) / n).toFixed(2), low: at(.05), high: at(.95), colour: +(chroma / n).toFixed(3), hues: Object.fromEntries(Object.entries(hues).map(([key, count]) => [key, +(count / n).toFixed(2)]).filter(([, share]) => share >= .03).sort((a, b) => b[1] - a[1])) };
}
async function cutSheet(sharp, picks) {
  const wide = 760, parts = []; let y = 0;
  for (const { line, shot: { data, info } } of picks) {
    const left = Math.max(0, Math.floor(line.x - 14)), top = Math.max(0, Math.floor(line.y - 14)), width = Math.min(info.width - left, Math.ceil(line.w + 28)), height = Math.min(info.height - top, Math.ceil(line.h + 28));
    const cut = await sharp(data, { raw: info }).extract({ left, top, width, height }).resize({ width: Math.min(wide, width * 2), height: 260, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
    const label = `${line.floor.toFixed(2)} of ${line.needs} · ground ${line.rough.toFixed(2)} · ${line.of}`.replace(/[<&>]/g, c => ({ "<": "&lt;", "&": "&amp;", ">": "&gt;" })[c]);
    parts.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="24"><text x="4" y="17" font-size="14" font-family="sans-serif" fill="#fff">${label}</text></svg>`), left: 0, top: y }, { input: cut.data, left: 0, top: y + 24 }); y += 24 + cut.info.height + 10;
  }
  return sharp({ create: { width: wide, height: y, channels: 3, background: "#333" } }).composite(parts).jpeg({ quality: 82 }).toBuffer();
}

/** All rooms of one theme beside each other: harmony is seen only this way. files: [{ label, file }] */
export async function contactSheet(files, { columns, width, height }) {
  const { default: sharp } = await import("sharp"), gap = 10, head = 26, rows = Math.ceil(files.length / columns);
  const parts = (await Promise.all(files.map(async ({ label, file }, i) => { const left = gap + (i % columns) * (width + gap), top = gap + Math.floor(i / columns) * (height + head + gap);
    return [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${head}"><text x="2" y="18" font-size="15" font-family="sans-serif" fill="#fff">${label.replace(/[<&>]/g, "")}</text></svg>`), left, top }, { input: await sharp(file).resize({ width, height, fit: "cover", position: "top" }).toBuffer(), left, top: top + head }]; }))).flat();
  return sharp({ create: { width: gap + columns * (width + gap), height: gap + rows * (height + head + gap), channels: 3, background: "#333" } }).composite(parts).jpeg({ quality: 74 }).toBuffer();
}

/** Rooms whose light or strength of colour stands far from the other rooms of the same theme. A room may be so on purpose: the eye decides. */
export function apart(rooms) {
  const out = [], middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  for (const [key, least] of [["mean", .12], ["colour", .035]]) {
    const values = rooms.map(room => room.light[key]), centre = middle(values), spread = middle(values.map(value => Math.abs(value - centre)));
    for (const room of rooms) { const gap = room.light[key] - centre; if (Math.abs(gap) > Math.max(least, 3 * spread)) out.push({ path: room.path, what: key === "mean" ? gap > 0 ? "lighter" : "darker" : gap > 0 ? "more colour" : "less colour", value: room.light[key], others: centre }); }
  }
  return out;
}
