// The take-apart (exploded view) of one gematria calculation, as a plan of parts and beats.
// PURE: no React, no three, no engine call. Every number in a plan is read from a verified
// `gematria_method_trace` through projectGematriaTrace; nothing is calculated here but positions and heights.
// The plan follows the trace KIND, not the method name, so a method registered later with a known kind
// is drawn without new code. An unknown or unverified trace gives no plan.
import { projectGematriaTrace, traceNumber } from "../research/gematriaTracePresentation.js";
import { buildWordLetterAnatomySpecs } from "./hebrewLetterAnatomy.js";
import { canonicalMethodPublicLabel } from "../presentation/canonicalPresentation.js";

export const TAKE_APART_MAX_PARTS = 24;
const DRAWN = new Set(["LETTER_LEDGER", "SUBSTITUTION_LEDGER", "ADJACENT_DIFFERENCE", "CUMULATIVE_PREFIX", "POSITION_WEIGHTED", "COMPOSITE"]);

const ALEF = "אבגדהוזחטיכלמנסעפצקרשת";
const fmt = n => Number(n).toLocaleString("he-IL");
const ltr = text => `⁦${text}⁩`;
const st = (x, y, z = 0, s = 1, a = 1, ry = 0) => ({ p: [x, y, z], s: Array.isArray(s) ? s : [s, s, s], a, ry });
const spell = token => buildWordLetterAnatomySpecs(token)[0]?.expansions?.[0]?.spelling || "";

/** Keys are [beat, state]; the state at a beat is the last key not after it. */
export function stateAt(keys, beat) {
  let found = keys[0][1];
  for (const [at, state] of keys) { if (at > beat) break; found = state; }
  return found;
}

// The word as it is written: one row per word, right to left, wrapped to the columns the screen holds.
function homes(words, cols, pitch = 1.14) {
  const lines = [];
  for (const word of words) for (let i = 0; i < word.length; i += cols) lines.push(word.slice(i, i + cols));
  const out = [];
  lines.forEach((line, row) => line.forEach((item, col) => out.push({ item, row, rows: lines.length, x: ((line.length - 1) / 2 - col) * pitch })));
  return out;
}

function tower(segments, total, x, y0, beat, look = "gold", height = 5.2) {
  const parts = [], tags = [];
  let y = y0;
  segments.forEach((seg, i) => {
    const h = Math.max(.09, (seg.value / Math.max(total, 1)) * height);
    parts.push({ look: seg.look ?? (i % 2 ? "sapphire" : look), shape: "bar", info: seg.info, from: seg,
      keys: [[0, st(seg.at[0], seg.at[1], seg.at[2], [.6, .05, .5], 0)], [beat - 1, st(seg.at[0], seg.at[1], seg.at[2], [.6, seg.h, .5], 0)], [beat, st(x, y + h / 2, .3, [1.1, h, .75])]] });
    y += h;
  });
  return { parts, tags, top: y };
}

function ledger(model, { narrow, methodKey, label }) {
  const rows = model.groups.flatMap(group => group.rows);
  const n = rows.length;
  const miluy = methodKey.startsWith("מילוי"), twice = methodKey.includes("דמילוי"), kadmi = methodKey === "קדמי";
  const names = miluy ? rows.map(row => [...spell(row.token)]) : null;
  const open = miluy && names.every(name => name.length);
  const columns = kadmi ? rows.map(row => ALEF.indexOf(baseLetter(row.token))) : null;
  const longest = columns ? Math.max(0, ...columns) : 0;
  const cols = narrow ? Math.min(n, 4) : Math.min(n, 12);
  const pitchX = open ? 2.15 : kadmi ? 1.2 : 1.65;
  // on a phone the alphabet column of קדמי folds into two, so the letters stay readable
  const folds = kadmi && narrow ? 2 : 1, barH = 2.4;
  const below = open ? (twice ? 3.3 : 1.55) : kadmi ? Math.ceil(longest / folds) * .42 + .3 : .6;
  const pitchY = barH + 1.9 + below;
  const vmax = Math.max(1, ...rows.map(row => row.value));
  const grid = homes(model.groups.map(group => group.rows), cols, pitchX);
  const home = homes(model.groups.map(group => group.rows), cols);
  const rowY = slot => ((slot.rows - 1) / 2 - slot.row) * pitchY;
  const homeY = slot => ((slot.rows - 1) / 2 - slot.row) * 1.2;
  const final = n + 1;
  const parts = [], tags = [], segments = [], beats = [{ phase: "המילה", caption: "הביטוי לפני הפירוק", value: null }];

  rows.forEach((row, i) => {
    const beat = i + 1, gx = grid[i].x, gy = rowY(grid[i]), hx = home[i].x, hy = homeY(home[i]);
    const h = Math.max(.1, (row.value / vmax) * barH), v = fmt(row.value);
    const swapped = row.transformed && row.transformed !== row.token ? row.transformed : null;
    const squared = row.source?.transform === "square" && Number(row.source.base_value) ** 2 === Number(row.value) ? Number(row.source.base_value) : null;
    let caption = `${row.token} נותנת ${v}`;
    const ghostAt = open ? .2 : null;
    // the whole word spreads to its places on the first step, so an unopened letter never stands on an opened one
    const spread = hidden => (beat > 1 ? [[beat - 1, hidden]] : []);
    const moved = [[0, st(hx, hy)], ...(beat > 1 ? [[1, st(gx, gy)]] : []), [beat, st(gx, gy, 0, squared != null ? [1.35, 1.35, .7] : 1, ghostAt ?? 1, swapped ? Math.PI : 0)]];
    if (swapped) {
      moved[moved.length - 1] = [beat, st(gx, gy, -.2, .8, 0, Math.PI)];
      parts.push({ look: "gold", glyph: swapped, info: `${row.token} מתחלפת ל־${swapped}, ו־${swapped} נותנת ${v}.`,
        keys: [[0, st(hx, hy, -.2, .8, 0, -Math.PI)], ...spread(st(gx, gy, -.2, .8, 0, -Math.PI)), [beat, st(gx, gy)]] });
      caption = `${row.token} מתחלפת ל־${swapped}, ונותנת ${v}`;
    }
    parts.push({ look: "letter", glyph: row.token, info: caption, keys: moved });
    if (squared != null) caption = `${row.token} שווה ${fmt(squared)}, ו־${ltr(`${squared}²`)} נותן ${v}`;

    if (open) {
      const name = names[i];
      name.forEach((ch, k) => {
        const x = gx + ((name.length - 1) / 2 - k) * .5, y = gy - .98;
        parts.push({ look: k ? "gold" : "sapphire", glyph: ch, info: `${row.token} במילוי: ${name.join("")}.`,
          keys: [[0, st(hx, hy, -.3, .2, 0)], ...spread(st(gx, gy, -.3, .2, 0)), [beat, st(x, y, .1, .46)]] });
        if (twice) [...spell(ch)].forEach((deep, j) => parts.push({ look: "teal", glyph: deep, info: `${ch} בתוך ${name.join("")} נפתחת ל־${spell(ch)}.`,
          keys: [[0, st(hx, hy, -.3, .15, 0)], [beat - .5, st(x, y, 0, .2, 0)], [beat, st(x, y - .6 - j * .46, .15, .42)]] }));
      });
      caption = `${row.token} נפתחת לשם שלה, ${name.join("")}, ונותנת ${v}`;
    }
    if (kadmi && columns[i] > 0) {
      const last = columns[i];
      for (let m = last - 1; m >= 0; m--) parts.push({ look: m > 17 ? "gold" : m > 8 ? "teal" : "sapphire", glyph: ALEF[m], order: (last - m) / 22,
        info: `${ALEF[m]} היא אחת מהאותיות שקדמו ל־${row.token}.`,
        keys: [[0, st(hx, hy, -.3, .2, 0)], ...spread(st(gx, gy, -.3, .2, 0)), [beat, st(gx + (folds === 2 ? (m % 2 ? -.23 : .23) : 0), gy - .8 - Math.floor((last - 1 - m) / folds) * .42, 0, .4)]] });
      caption = `כל האותיות מ־א עד ${row.token} יחד: ${v}`;
    }

    const barY = gy + (squared != null ? .85 : .68);
    segments.push({ value: row.value, h, at: [gx, barY + h / 2, -.1], info: caption });
    parts.push({ look: "value", shape: "bar", info: caption,
      keys: [[0, st(gx, barY, -.1, [.7, .03, .4], 0)], [beat, st(gx, barY + h / 2, -.1, [.7, h, .4])], [final, st(gx, barY + h / 2, -.1, [.7, h, .4], .16)]] });
    const text = squared != null ? ltr(`${squared}² = ${v}`) : v;
    tags.push({ at: k => (k < beat || k >= final ? null : { p: [gx, barY + h + .42, .2], text }) });
    beats.push({ phase: "אות אחר אות", caption, value: row.subtotal, label: "סכום עד כאן" });
  });

  beats.push({ phase: "יחד", caption: `כל הערכים נערמים לתוצאה`, value: model.result, label, final: true });
  const minX = Math.min(...grid.map(slot => slot.x)), lowest = -((Math.max(...grid.map(s => s.rows)) - 1) / 2) * pitchY + .68;
  const stack = tower(segments, model.result, minX - 2, lowest, final, "gold");
  parts.push(...stack.parts);
  tags.push({ cls: "total", at: k => (k < final ? null : { p: [minX - 2, stack.top + .55, .4], text: fmt(model.result) }) });
  return { parts, tags, beats };
}

function baseLetter(ch) {
  return ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" })[ch] || ch;
}

function adjacent(model, { narrow, label }) {
  const words = model.groups.map(group => {
    const letters = [...String(group.label)];
    const single = letters.length === 1;
    return letters.map((ch, i) => ({ ch, value: single ? null : (i ? group.rows[i - 1].right : group.rows[0].left) }));
  });
  const letters = words.flat();
  const pairs = model.groups.flatMap((group, w) => (words[w].length > 1 ? group.rows.map((row, i) => ({ ...row, w, i })) : []));
  const cols = narrow ? Math.min(letters.length, 5) : Math.min(letters.length, 12), pitchX = 1.8, barH = 4.6;
  const vmax = Math.max(1, ...letters.map(l => l.value ?? 0));
  const grid = homes(words, cols, pitchX), home = homes(words, cols);
  const pitchY = barH + 3.2;
  const rowY = slot => ((slot.rows - 1) / 2 - slot.row) * pitchY;
  const homeY = slot => ((slot.rows - 1) / 2 - slot.row) * 1.2;
  const rise = 1, final = pairs.length + 2;
  const parts = [], tags = [];
  const beats = [{ phase: "המילה", caption: "הביטוי לפני הפירוק", value: null },
    { phase: "לגובה", caption: "כל אות גדלה לעמוד בגובה הערך שלה", value: null, label: "ערכי האותיות" }];
  const at = [];
  grid.forEach((slot, i) => {
    const { ch, value } = slot.item, gx = slot.x, base = rowY(slot), h = value == null ? 0 : Math.max(.08, (value / vmax) * barH);
    at.push({ x: gx, base, value, row: slot.row, ch });
    parts.push({ look: "letter", glyph: ch, info: value == null ? `${ch}: אות יחידה, אין לה שכנה.` : `${ch} שווה ${fmt(value)}.`,
      keys: [[0, st(home[i].x, homeY(home[i]))], [rise, st(gx, base - .7, 0, .82)], [final, st(gx, base - .7, 0, .82, .45)]] });
    if (value == null) return;
    parts.push({ look: "sapphire", shape: "bar", info: `${ch} שווה ${fmt(value)}.`,
      keys: [[0, st(gx, base, -.2, [.85, .03, .45], 0)], [rise, st(gx, base + h / 2, -.2, [.85, h, .45])], [2, st(gx, base + h / 2, -.2, [.85, h, .45], .28)], [final, st(gx, base + h / 2, -.2, [.85, h, .45], .12)]] });
    tags.push({ at: k => (k < rise ? null : { p: [gx, base - 1.38, .2], text: fmt(value) }) });
  });
  const segments = [];
  let first = 0;
  words.forEach((word, w) => {
    pairs.filter(pair => pair.w === w).forEach(pair => {
      const a = at[first + pair.i], b = at[first + pair.i + 1], beat = 2 + segments.length;
      const up = pair.right >= pair.left, sameRow = a.row === b.row;
      // Two neighbours split by a wrapped row keep their difference beside the first of them.
      const x = sameRow ? (a.x + b.x) / 2 : a.x - pitchX / 2;
      const h = Math.max(.1, (pair.value / vmax) * barH), low = a.base + (Math.min(pair.left, pair.right) / vmax) * barH;
      const caption = `בין ${a.ch} (${fmt(pair.left)}) ל־${b.ch} (${fmt(pair.right)}): הפרש ${fmt(pair.value)}`;
      segments.push({ value: pair.value, h, at: [x, low + h / 2, .5], look: up ? "gold" : "teal", info: caption });
      parts.push({ look: up ? "gold" : "teal", shape: "bar", info: caption,
        keys: [[0, st(x, low, .5, [.55, .05, .55], 0)], [beat - 1, st(x, low, .5, [.55, .05, .55], 0)], [beat, st(x, low + h / 2, .5, [.55, h, .55])], [final, st(x, low + h / 2, .5, [.55, h, .55], 0)]] });
      tags.push({ cls: up ? "up" : "down", at: k => (k < beat || k >= final ? null : { p: [x, low + h + .42, .6], text: fmt(pair.value) }) });
      beats.push({ phase: "ההפרשים", caption, value: pair.value, label: "ההפרש בין השתיים" });
    });
    first += word.length;
  });
  beats.push({ phase: "יחד", caption: "כל ההפרשים נערמים לתוצאה", value: model.result, label, final: true });
  const minX = Math.min(...at.map(a => a.x)), y0 = Math.min(...at.map(a => a.base));
  const stack = tower(segments, model.result, minX - 2.2, y0, final);
  parts.push(...stack.parts);
  tags.push({ cls: "total", at: k => (k < final ? null : { p: [minX - 2.2, stack.top + .55, .4], text: fmt(model.result) }) });
  return { parts, tags, beats };
}

function prefix(model, { narrow, label }) {
  const groups = model.groups;
  const widest = Math.max(...groups.map(group => group.rows.length));
  const stacked = narrow || groups.length === 1;
  const final = groups.reduce((n, g) => n + g.rows.length, 0) + 1;
  const parts = [], tags = [], segments = [], beats = [{ phase: "המילה", caption: "הביטוי לפני הפירוק", value: null }];
  const home = homes(groups.map(group => [...group.rows].sort((a, b) => a.position - b.position)), narrow ? 6 : 12);
  const homeY = slot => ((slot.rows - 1) / 2 - slot.row) * 1.2;
  home.forEach(slot => parts.push({ look: "letter", glyph: slot.item.token, info: `${slot.item.token}: אות מהביטוי.`,
    keys: [[0, st(slot.x, homeY(slot))], [1, st(slot.x, homeY(slot), -1.5, .5, 0)]] }));
  let top = 0, left = 0, beat = 0, offset = 0;
  const total = stacked ? groups.reduce((h, g) => h + g.rows.length * 1.12 + .9, 0) : widest * 1.12;
  const widths = groups.map(g => g.rows.length * 1.08 + 2.2), span = widths.reduce((a, b) => a + b, 0);
  let right = span / 2;
  groups.forEach((group, w) => {
    // the engine's positions tell from which end the word is read, and so which letter each row adds
    const reversed = group.rows.length > 1 && group.rows[0].position > group.rows.at(-1).position;
    const cx = stacked ? 0 : right - widths[w] / 2 + .6, cy = stacked ? total / 2 - top : total / 2;
    right -= widths[w];
    group.rows.forEach((row, k) => {
      beat += 1;
      const y = cy - k * 1.12, letters = [...row.prefix], v = fmt(row.value);
      const caption = `${group.rows.length > 1 || groups.length > 1 ? "שורה" : "מקטע"} ${k + 1}: ${row.prefix} שווה ${v}`;
      const at = beat, origin = home[offset + Math.min(row.position, group.rows.length) - 1] ?? home[offset];
      letters.forEach((ch, j) => {
        const x = cx + ((letters.length - 1) / 2 - j) * 1.08;
        parts.push({ look: j === (reversed ? 0 : letters.length - 1) ? "gold" : "sapphire", glyph: ch, order: j / 12, info: caption,
          keys: [[0, st(origin.x, homeY(origin), -.4, .3, 0)], [at, st(x, y, 0, .96)]] });
      });
      const tagX = cx - ((letters.length - 1) / 2) * 1.08 - 1.2;
      segments.push({ value: row.value, h: .5, at: [tagX, y, 0], info: caption });
      tags.push({ at: b => (b < at ? null : { p: [tagX, y, .2], text: v }) });
      beats.push({ phase: group.rows.length > 1 ? "שורה אחר שורה" : "המקטע", caption, value: row.value, label: `המקטע ${row.prefix}` });
    });
    left = Math.min(left, cx - ((group.rows.length - 1) / 2) * 1.08 - 1.2);
    top += group.rows.length * 1.12 + .9;
    offset += group.rows.length;
  });
  beats.push({ phase: "יחד", caption: "כל המקטעים נערמים לתוצאה", value: model.result, label, final: true });
  const x = left - 1.7, y0 = total / 2 - (stacked ? total - 1 : (widest - 1) * 1.12);
  const stack = tower(segments, model.result, x, y0, final);
  parts.push(...stack.parts);
  tags.push({ cls: "total", at: b => (b < final ? null : { p: [x, stack.top + .55, .4], text: fmt(model.result) }) });
  return { parts, tags, beats };
}

function weighted(model, { narrow, label }) {
  const rows = model.groups.flatMap(group => group.rows);
  const cols = narrow ? Math.min(rows.length, 4) : Math.min(rows.length, 12), pitchX = 1.7;
  const tallest = Math.min(14, Math.max(...rows.map(row => row.position)));
  const pitchY = tallest * 1.02 + 2;
  const grid = homes(model.groups.map(group => group.rows), cols, pitchX), home = homes(model.groups.map(group => group.rows), cols);
  const rowY = slot => ((slot.rows - 1) / 2 - slot.row) * pitchY, homeY = slot => ((slot.rows - 1) / 2 - slot.row) * 1.2;
  const final = rows.length + 1;
  const parts = [], tags = [], segments = [], beats = [{ phase: "המילה", caption: "הביטוי לפני הפירוק", value: null }];
  grid.forEach((slot, i) => {
    const row = slot.item, beat = i + 1, gx = slot.x, gy = rowY(slot), hx = home[i].x, hy = homeY(home[i]);
    const copies = Math.min(14, row.position), v = fmt(row.value);
    const caption = `${row.token} במקום ה־${row.position} בתוך המילה: ${ltr(`${fmt(row.baseValue)} × ${row.position} = ${v}`)}`;
    for (let c = 0; c < copies; c++) parts.push({ look: c ? (c % 2 ? "gold" : "sapphire") : "letter", glyph: row.token, order: c / copies, info: caption,
      keys: [[0, c ? st(hx, hy, -.3, .3, 0) : st(hx, hy)], [beat, st(gx, gy + c * 1.02, 0, .94)]] });
    segments.push({ value: row.value, h: .6, at: [gx, gy, -.2], info: caption });
    tags.push({ at: k => (k < beat ? null : { p: [gx, gy - .9, .2], text: ltr(`${fmt(row.baseValue)}×${row.position}`) }) });
    beats.push({ phase: "אות אחר אות", caption, value: row.value, label: `התרומה של ${row.token}` });
  });
  beats.push({ phase: "יחד", caption: "כל התרומות נערמות לתוצאה", value: model.result, label, final: true });
  const minX = Math.min(...grid.map(s => s.x)), y0 = -((Math.max(...grid.map(s => s.rows)) - 1) / 2) * pitchY - .5;
  const stack = tower(segments, model.result, minX - 2.2, y0, final);
  parts.push(...stack.parts);
  tags.push({ cls: "total", at: k => (k < final ? null : { p: [minX - 2.2, stack.top + .55, .4], text: fmt(model.result) }) });
  return { parts, tags, beats };
}

function composite(model, { narrow, label }) {
  const list = model.components, n = list.length, minus = model.operator === "diff";
  const final = n + 1, parts = [], tags = [], beats = [{ phase: "המילה", caption: "הביטוי לפני הפירוק", value: null }];
  const word = homes(model.expression.split(/\s+/).filter(Boolean).map(w => [...w]), narrow ? 6 : 14, .96);
  // the slabs start under the last row of the word, however many rows it wraps to
  const depth = (word[0].rows - 1) * 1.1, wordY = narrow ? (n * 1.8) / 2 + 1.4 : 2.6 + depth / 2, under = wordY - depth / 2;
  word.forEach(slot => parts.push({ look: "letter", glyph: slot.item, info: `${model.expression}: הביטוי.`,
    keys: [[0, st(slot.x, ((slot.rows - 1) / 2 - slot.row) * 1.1, 0, .86)], [1, st(slot.x, wordY + ((slot.rows - 1) / 2 - slot.row) * 1.1, 0, .86)]] }));
  list.forEach((component, i) => {
    const beat = i + 1, x = narrow ? 0 : ((n - 1) / 2 - i) * 3.6, y = narrow ? under - 1.8 - i * 1.8 : 0;
    const sign = minus && i ? "−" : i ? "+" : "";
    const caption = `${component.label}: ${fmt(component.value)}`;
    parts.push({ look: i % 2 ? "teal" : "sapphire", shape: "slab", info: `${caption}. נוגעים בשם כדי לפרק אותה.`, component: i,
      keys: [[0, st(0, 0, -1, .2, 0)], [beat, st(x, y)], [final, st(x, y, 0, 1, .4)]] });
    tags.push({ cls: "slab", component: i, at: k => (k < beat ? null : { p: [x, y, .4], name: `${sign} ${component.label}`.trim(), text: fmt(component.value) }) });
    beats.push({ phase: "רכיב אחר רכיב", caption, value: component.value, label: component.label });
  });
  const totalY = narrow ? under - 1.8 - n * 1.8 - .3 : -2.6;
  parts.push({ look: "gold", shape: "slab", info: `${label}: ${fmt(model.result)}.`, keys: [[0, st(0, totalY, -1, .2, 0)], [final, st(0, totalY, 0, 1.25)]] });
  tags.push({ cls: "slab total", at: k => (k < final ? null : { p: [0, totalY, .5], name: label, text: fmt(model.result) }) });
  beats.push({ phase: "יחד", caption: minus ? "מחסרים את השנייה מהראשונה" : "מחברים את הרכיבים", value: model.result, label, final: true });
  return { parts, tags, beats };
}

export function buildTakeApartPlan({ trace, expression, methodKey, narrow = false }) {
  const model = projectGematriaTrace(trace, { expression, methodKey });
  if (model.state !== "ready" || !DRAWN.has(model.kind)) return { state: "unavailable" };
  if (traceNumber(model.result) == null) return { state: "unavailable" };
  const size = model.kind === "COMPOSITE" ? [...expression.replace(/\s+/g, "")].length
    : model.kind === "ADJACENT_DIFFERENCE" ? model.groups.reduce((n, g) => n + [...g.label].length, 0)
      : model.groups.reduce((n, g) => n + g.rows.length, 0);
  if (size > TAKE_APART_MAX_PARTS) return { state: "too_long" };
  const label = canonicalMethodPublicLabel(methodKey);
  const options = { narrow, methodKey, label };
  const build = model.kind === "COMPOSITE" ? composite : model.kind === "ADJACENT_DIFFERENCE" ? adjacent
    : model.kind === "CUMULATIVE_PREFIX" ? prefix : model.kind === "POSITION_WEIGHTED" ? weighted : ledger;
  const plan = build(model, options);
  return { state: "ready", kind: model.kind, label, result: model.result, ...plan,
    components: model.components.map((c, i) => ({ methodKey: c.methodKey, label: c.label, trace: trace.steps?.components?.[i]?.component_trace ?? null })) };
}
