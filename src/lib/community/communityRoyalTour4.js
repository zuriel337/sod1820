// Royal Community tour v4 — shared model (337, 24.12.2026). PREVIEW ONLY. Pure functions over the SAME tour entries: no fetch, no write, no clock of its own (`now` is passed in).
// Three alternatives for the community front and the researchers' square, each in a different visual language:
//   hall   (היכל הכתרים)   architecture and light: an oculus over a floor of inlaid findings; an arcade of researchers.
//   atlas  (אטלס הרקיע)    cartography: every finding is a point (hour of day × recency); researchers are joined by the numbers they share.
//   codex  (הקודקס)        the illuminated page: the numeral is the initial of every finding; the researchers are a registry with leader dots.

export const ALTS = Object.freeze([
  Object.freeze({ id: "hall", label: "היכל הכתרים", ask: "אור נופל מכיפה על רצפת גילויים; החוקרים בקשתות." }),
  Object.freeze({ id: "atlas", label: "אטלס הרקיע", ask: "כל גילוי נקודה במפה לפי שעה וזמן; החוקרים מחוברים במספרים שהם חולקים." }),
  Object.freeze({ id: "codex", label: "הקודקס", ask: "דף מאויר: המספר הוא האות הראשונה; החוקרים ברשימה." }),
]);
export const isAlt4 = id => ALTS.some(a => a.id === id);
export const DEFAULT_ALT4 = "hall";
export const ROOMS4 = Object.freeze([["front", "חזית הקהילה"], ["square", "כיכר החוקרים"], ["researcher", "חוקר"]]);
export const isRoom4 = id => ROOMS4.some(r => r[0] === id);
// The researcher page keeps the figures of the three earlier looks; each alternative borrows the look that fits it.
export const LOOK_OF_ALT = Object.freeze({ hall: "hall", atlas: "dome", codex: "scroll" });

const HOUR = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hourCycle: "h23" });
const MIN = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", minute: "2-digit" });
export const hourOf = iso => (Number.isFinite(Date.parse(iso)) ? Number(HOUR.format(new Date(iso))) + Number(MIN.format(new Date(iso))) / 60 : null);
export const ageDays = (iso, now) => Math.max(0, (now - Date.parse(iso)) / 864e5);

// ── the front ────────────────────────────────────────────────────────────────────────────────────
// The lead is the newest entry that carries a number (the numeral is the face of every alternative). Nothing is invented: no entry, no lead.
export function frontView(entries) {
  const sorted = [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const lead = sorted.find(e => e.numbers.length) || sorted[0] || null;
  return Object.freeze({ lead, rest: sorted.filter(e => e !== lead) });
}
export const numeralOf = e => (e && e.numbers.length ? e.numbers[0] : null);

// ── atlas: polar position of a finding. Angle = hour of day (midnight at the top, clockwise in the page's direction); radius = how long ago, on a root scale. ─────
export const ATLAS_DAYS = 30;
export function atlasPoints(entries, now, { cx = 50, cy = 50, r0 = 9, r1 = 46 } = {}) {
  const out = [];
  for (const e of entries) {
    const h = hourOf(e.at), d = ageDays(e.at, now);
    if (h == null || d > ATLAS_DAYS) continue;
    const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
    const r = r0 + (r1 - r0) * Math.sqrt(d / ATLAS_DAYS);
    out.push(Object.freeze({ id: e.id, entry: e, x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), hour: h, days: d }));
  }
  return out;
}
export const ATLAS_RINGS = Object.freeze([1, 7, 30].map(d => ({ d, r: 9 + (46 - 9) * Math.sqrt(d / ATLAS_DAYS), label: d === 1 ? "יום" : d === 7 ? "שבוע" : "חודש" })));
export const ATLAS_HOURS = Object.freeze([0, 6, 12, 18].map(h => ({ h, a: (h / 24) * Math.PI * 2 - Math.PI / 2 })));

// ── atlas square: researchers on one ring. A bridge joins two of them when they spoke in the same voice (a group, a channel, the mail) or hold the same number.
// In the frozen photograph no number is shared between two researchers, so the bridges are the shared voices; a shared number would draw its own bridge, with the number on it.
export function chordView(rs, { cx = 50, cy = 50, r = 37 } = {}) {
  const nodes = rs.map((p, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, rs.length);
    return Object.freeze({ p, x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), a, voices: [...new Set(p.entries.map(e => e.source))] });
  });
  const chords = [];
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const A = nodes[i], B = nodes[j];
    const n = A.p.numbers.find(x => B.p.numbers.includes(x));
    if (n != null) chords.push({ kind: "number", value: n, from: A, to: B });
    for (const v of A.voices) if (B.voices.includes(v)) chords.push({ kind: "voice", value: v, from: A, to: B });
  }
  return Object.freeze({ nodes, chords });
}

// ── codex: findings grouped by day, newest first ─────────────────────────────────────────────────────────────────────────
export function byDay(entries, keyOf) {
  const m = new Map();
  for (const e of entries) { const k = keyOf(e.at); if (!m.has(k)) m.set(k, []); m.get(k).push(e); }
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([key, list]) => ({ key, list }));
}
