// Palace pulse (337): what a public message says about numbers, with no AI and no calculation.
// The claims are read by the canonical extractor (analysisFlow.extractCandidates, the one gematriaIntake uses); the database engine
// decides what is true. Four things stay apart: a number that is only written, a claim «phrase = number» the engine has not
// confirmed, a claim it has (a verified number novelty, not a research approval), and an approved finding. A written number never
// becomes a finding, a convergence or a reality event. A verified claim from a source cleared for publication is eligible whatever
// its subject; its source and writer stay with it.
import { detectDateClaims, detectSources, extractCandidates } from "../analysisFlow.js";

export const PULSE_LAYERS = Object.freeze({ group: "קבוצות הרמז", mail: "מיילים של הכותבים", community: "קהילת הרמז", finding: "ממצאים בעולם", post: "פוסטים", event: "זרם המציאות" });
export const DEFAULT_METHOD = "רגיל";

// The same rule as numbersInText (communityRoyalTour6Findings.js), without its snapshot of findings.
const MENTION = /(?<![\d\p{L}.,/:])(\d{2,5})(?![\d\p{L}:/])/gu;
const HEBREW = /[א-ת]/;
export const cleanPulseText = text => String(text || "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/[*_~]/g, " ");

// Years are dates, not numbers that were raised (the same ranges as the reality pulse of the statistics board).
const isYear = n => (n >= 1990 && n <= 2040) || (n >= 5770 && n <= 5800);

export function readPulseMessage(text) {
  const clean = cleanPulseText(text), claims = [], seen = new Set();
  for (const candidate of extractCandidates(clean)) {
    if (candidate.type !== "explicit-claim" || !Number.isInteger(candidate.value) || candidate.value < 2) continue;
    const phrase = String(candidate.norm || candidate.text || "").replace(/["'“”«»]/g, "").replace(/\s+/g, " ").trim();
    // Letter sums («ה+ה», «מ+ל+ו») and one or two letters teach nothing on their own (the gate's spaced_or_drawn_letters, kept here).
    const words = phrase.split(/[ +]+/).filter(Boolean);
    if (!HEBREW.test(phrase) || phrase.length > 60 || words.join("").length < 3 || words.filter(word => word.length === 1).length > 1) continue;
    const method = candidate.method || DEFAULT_METHOD, key = phrase + "|" + candidate.value + "|" + method;
    if (seen.has(key)) continue;
    seen.add(key);
    claims.push({ phrase, value: candidate.value, method, stated: Boolean(candidate.method), key });
  }
  const claimed = new Set(claims.map(claim => claim.value));
  const mentions = [...new Set([...clean.matchAll(MENTION)].map(match => Number(match[1])))].filter(n => n >= 10 && !claimed.has(n) && !isYear(n));
  const date = detectDateClaims(clean)[0];
  return { claims, mentions, sources: detectSources(clean).filter(s => s.type === "tanach").map(s => s.name + " " + s.citation), date: date?.gregDate || date?.hebDate || null };
}

// messages: [{key, layer, text, at, writer, label, href}] — one entry per source message; the same key is read once.
// A claim written again (another group, another day) is one claim with more occurrences, never a second count.
// approved: the claim also reached us as an approved public finding.
export function buildPulse(messages) {
  const claims = new Map(), mentions = new Map(), seen = new Set();
  const ordered = [...messages].filter(m => m && m.key && PULSE_LAYERS[m.layer] && Number.isFinite(Date.parse(m.at)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  for (const message of ordered) {
    if (seen.has(message.key)) continue;
    seen.add(message.key);
    const read = readPulseMessage(message.text);
    const from = { key: message.key, layer: message.layer, at: message.at, writer: message.writer || null, label: message.label || PULSE_LAYERS[message.layer], href: message.href || null, verses: read.sources, date: read.date };
    for (const claim of read.claims) {
      const entry = claims.get(claim.key) || { ...claim, approved: false, occurrences: [] };
      entry.approved ||= message.layer === "finding";
      entry.occurrences.push(from);
      claims.set(claim.key, entry);
    }
    for (const n of read.mentions) {
      const entry = mentions.get(n) || { number: n, messages: 0, latest: from };
      entry.messages += 1;
      mentions.set(n, entry);
    }
  }
  return { claims: [...claims.values()], mentions: [...mentions.values()], messages: seen.size };
}

// Numbers carried by more than one writer or source. It orders what to look at; it is not a convergence and gives no weight.
export function numbersFromSeveral(verified) {
  const byNumber = new Map();
  for (const claim of verified) {
    const entry = byNumber.get(claim.value) || { number: claim.value, phrases: new Set(), voices: new Set(), latest: claim.occurrences[0] };
    entry.phrases.add(claim.phrase);
    for (const from of claim.occurrences) entry.voices.add(from.writer || from.label);
    if (Date.parse(claim.occurrences[0].at) > Date.parse(entry.latest.at)) entry.latest = claim.occurrences[0];
    byNumber.set(claim.value, entry);
  }
  return [...byNumber.values()].filter(e => e.phrases.size > 1 && e.voices.size > 1)
    .sort((a, b) => b.voices.size - a.voices.size || b.phrases.size - a.phrases.size || Date.parse(b.latest.at) - Date.parse(a.latest.at))
    .map(e => ({ number: e.number, phrases: [...e.phrases], voices: e.voices.size }));
}

// The same answer shape as the reality pulse of the statistics board (REALITY_ANSWER: a mark is MMDD, a kind, how many different
// sources that day). «g» is a phrase the engine confirmed in a public message that is not yet a research finding; «m» is a number
// only written. A message that is already a public finding on that number (known) is left to the board's «f», so nothing counts twice.
// A mention never wakes a number on its own: it is returned apart.
const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", month: "2-digit", day: "2-digit" });
const mmdd = at => DAY.format(new Date(at)).replace(/\D/g, "");
const marks = (days, kind) => [...days].sort((a, b) => Date.parse(b[1].at) - Date.parse(a[1].at)).map(([day, value]) => day + kind + value.keys.size).join(" ");

export function realityMarks(verified, known = new Set()) {
  const numbers = new Map();
  for (const claim of verified) for (const from of claim.occurrences) {
    if (known.has(from.key + "|" + claim.value)) continue;
    const days = numbers.get(claim.value) || new Map(), day = mmdd(from.at), entry = days.get(day) || { at: from.at, keys: new Set() };
    entry.keys.add(from.key); days.set(day, entry); numbers.set(claim.value, days);
  }
  return [...numbers].map(([n, days]) => ({ n, marks: marks(days, "g") })).sort((a, b) => a.n - b.n);
}

// A verified claim is shown as a finding only when it was approved: it came from the approved findings, or one of its sources is
// already an approved public finding on that number. Everything else verified is a novelty.
export function splitVerified(verified, known = new Set()) {
  const approved = [], novel = [];
  for (const claim of verified) (claim.approved || claim.occurrences.some(o => known.has(o.key + "|" + claim.value)) ? approved : novel).push(claim);
  return { approved, novel };
}
