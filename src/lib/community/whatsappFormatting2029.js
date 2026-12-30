// The marks a WhatsApp message carries (*bold*, _italic_, ~strike~), read for display only (ZURIEL 25.12.2026): the reader sees the emphasis, never the asterisks.
// Pure: no store, no network, the stored text is never changed. The composer's own versioned format (messageFormatting.js) is a different thing and stays as it is.
//   - a mark opens after the start, a space or punctuation and before a non-space; it closes after a non-space and before anything that is not a letter or a digit, on the same line
//   - a mark that never closes ("2 * 3", a bullet star) is an ordinary character; nothing inside a web address is a mark
import { splitGroupMessageNumbers } from "../research/groupMessageNumbers2029.js";

const MARKS = { "*": "bold", "_": "italic", "~": "strike" };
const WORD = /[\p{L}\p{N}]/u, SPACE = /\s/;
const ADDRESS = /(?:https?:\/\/|www\.)\S+/giu;

function closing(text, from, to, mark) {
  for (let i = from + 2; i < to; i++) {
    if (text[i] === "\n") return -1;
    if (text[i] === mark && !SPACE.test(text[i - 1]) && text[i - 1] !== mark && !(i + 1 < text.length && WORD.test(text[i + 1]))) return i;
  }
  return -1;
}

// A star the writer forgot to pair, hanging on Hebrew words at the very start or end of a line: not shown either. A list star ("* item") and "50*" stay.
function abandoned(text, i) {
  if (text[i] !== "*") return false;
  const from = text.lastIndexOf("\n", i - 1) + 1, stop = text.indexOf("\n", i), before = text.slice(from, i), after = text.slice(i + 1, stop < 0 ? undefined : stop);
  return !/[\p{L}\p{N}*]/u.test(before) && /^["״“]?[א-ת]/u.test(after) || !/[\p{L}\p{N}*]/u.test(after) && /[א-ת]["״”.,!?]*\s*$/u.test(before);
}

/** Runs of one message: { text, marks }. Joined, they are the message without its marks. */
export function whatsappRuns(input) {
  const text = input == null ? "" : String(input), out = [];
  const addresses = [...text.matchAll(ADDRESS)].map(m => {
    // The star that closes a bold address belongs to the mark, not to the address.
    const raw = m[0].replace(/[*~_]+$/, "");
    return [m.index, m.index + raw.length];
  });
  const push = (value, marks) => {
    if (!value) return;
    const last = out.at(-1);
    if (last && last.marks.join() === marks.join()) last.text += value; else out.push({ text: value, marks });
  };
  const walk = (from, to, marks) => {
    let start = from;
    for (let i = from; i < to; i++) {
      const name = MARKS[text[i]];
      if (!name) continue;
      if (addresses.some(([a, b]) => i >= a && i < b)) continue;
      const end = marks.includes(name) || i > 0 && WORD.test(text[i - 1]) || i + 1 >= to || SPACE.test(text[i + 1]) || text[i + 1] === text[i] ? -1 : closing(text, i, to, text[i]);
      if (end < 0) { if (abandoned(text, i)) { push(text.slice(start, i), marks); start = i + 1; } continue; }
      push(text.slice(start, i), marks);
      walk(i + 1, end, [...marks, name]);
      i = end; start = end + 1;
    }
    push(text.slice(start, to), marks);
  };
  walk(0, text.length, []);
  return out;
}

/** The words alone, for a title, a one-line preview or a share text. */
export const plainWhatsappText = value => whatsappRuns(value).map(run => run.text).join("");

const EDGE = /^[\s"'״׳“”„‘’.,:;!?()\-–—]+|[\s"'״׳“”„‘’.,:;!?()\-–—]+$/gu;
const PHRASE = /^[\u0590-\u05FF\s"'״׳“”„‘’.,:;!?()\-–—]+$/u;

// "expression = number" inside ONE bounded stretch: what the writer put in bold, or a short line that is nothing but the equation. A sentence that merely ends in a
// number is not cut by guesswork: there only the number is a control. Nothing is calculated here and nothing becomes "verified".
function equation(text, from, to, out) {
  const parts = [];
  let at = from;
  for (const piece of text.slice(from, to).split("=")) { parts.push([at, at + piece.length]); at += piece.length + 1; }
  if (parts.length < 2) return;
  const numbers = [], phrases = [];
  for (const [a, b] of parts) {
    const piece = text.slice(a, b), number = /^\s*(\d{1,5})(?=$|[\s.,!?)"״](?!\d))/u.exec(piece);
    if (number && !/^0/.test(number[1])) { const start = a + piece.indexOf(number[1]); numbers.push({ start, end: start + number[1].length, value: Number(number[1]) }); continue; }
    const phrase = piece.replace(EDGE, "").replace(/\s+בגימט\S*$/u, "");
    if (!PHRASE.test(piece) || !/[א-ת]{2}/u.test(phrase) || phrase.length > 120) return;
    const start = a + piece.indexOf(phrase);
    phrases.push({ start, end: start + phrase.length, phrase: phrase.replace(/\s+/g, " ") });
  }
  if (!phrases.length || new Set(numbers.map(n => n.value)).size !== 1) return;
  const value = numbers[0].value, phrase = phrases.length === 1 ? phrases[0].phrase : null;
  for (const n of numbers) out.push({ ...n, phrase, kind: "value" });
  for (const p of phrases) out.push({ ...p, value, kind: "phrase" });
}

/** Pieces of one message for display: { text, marks } and, on a control, { kind: "value" | "phrase", value, phrase }. */
export function whatsappPieces(input) {
  const runs = whatsappRuns(input), text = runs.map(run => run.text).join(""), controls = [];
  let at = 0;
  const spans = runs.map(run => { const span = { start: at, end: at + run.text.length, marks: run.marks }; at = span.end; return span; });
  for (const span of spans) if (span.marks.includes("bold")) equation(text, span.start, span.end, controls);
  at = 0;
  for (const line of text.split("\n")) {
    const inside = controls.some(c => c.start < at + line.length && c.end > at);
    if (!inside && /=/.test(line) && line.trim().split(/\s+/).filter(word => /[א-ת]/u.test(word)).length <= 8) equation(text, at, at + line.length, controls);
    at += line.length + 1;
  }
  at = 0;
  for (const part of splitGroupMessageNumbers(text)) {
    const start = at; at += part.text.length;
    if (part.number != null && !controls.some(c => c.start < at && c.end > start)) controls.push({ start, end: at, value: part.number, phrase: null, kind: "value" });
  }
  const cuts = [...new Set([0, text.length, ...spans.flatMap(s => [s.start, s.end]), ...controls.flatMap(c => [c.start, c.end])])].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((start, i) => {
    const end = cuts[i + 1], control = controls.find(c => c.start <= start && c.end >= end);
    return { text: text.slice(start, end), marks: spans.find(s => s.start <= start && s.end >= end)?.marks || [],
      ...(control ? { kind: control.kind, value: control.value, phrase: control.phrase } : null) };
  });
}
