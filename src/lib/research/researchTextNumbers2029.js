// 337 · רציפות מחקרית: מה בתוך טקסט של רשומה הוא גימטריה או מספר מחקרי, ולכן פותח את חלונית המספר הקנונית.
// הטקסט אינו משתנה באות אחת: הוא מוחזר בחלקים, ורק חלק שיש לו קשר מחקרי מוגדר נושא ערך.
// קשר מוגדר הוא אחד משלושה: (1) המספר רשום על הרשומה עצמה (numbers: מספרי התיעוד או הטופיק), (2) הכותב כתב שוויון או "בגימטריה" עם ביטוי עברי,
// (3) הכותב קרא לו בשם מחקרי: "המספר 14", "רמזי 36", "משפחת 16".
// תאריך, שעה, טלפון, כמות או מספר סתמי נשארים טקסט. הביטוי מזוהה במנוע הקיים (METHODS); כשגבולותיו אינם ידועים רק המספר נלחץ, ושום שיטה אינה מנוחשת.
import { METHODS, methodLabel } from "../gematria.js";
import { splitMessageNumbers } from "../community/messageNumbers.js";
import { resolveStatedExpression } from "./postStatedMethodExpression2029.js";

// "4 תמונות", "מס' 6468", "אשכול 846359": כמות או מזהה, לא מספר שהכותב הדגיש.
export const TEXT_QUANTITY_2029 = /(?<!\d)\d[\d,]*\s*(?:תמונות|תמונה|מסרים|מסר|רמזים|סרטונים|הודעות|תגובות|דקות|שעות|ימים)|(?:אשכול(?: מספר)?|עמוד|טלפון)\s*:?\s*\d[\d,]*/gu;
export const TEXT_SHORT_DATE_2029 = /(?:עדכון|עודכן|תאריך)[^\d\n]{0,14}\d{1,2}\s*[./-]\s*\d{1,2}(?![\d./-])/gu;
const MONTH_DATE = /(?<!\d)\d{1,2}\s+(?:ל|ב)?(?:ינואר|פברואר|מרץ|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר)(?:\s+\d{4})?/gu;

const MONEY = /(?<!\d)\d[\d,]*\s*(?:שקל|שקלים|ש["״]ח|₪|דולר|אחוז|אחוזים)/gu;

const byName = new Map(METHODS.flatMap((method) => [[method.key, method], [methodLabel(method.key), method]]));
const NAMES = [...byName.keys()].sort((a, b) => b.length - a.length).join("|");
const methodOf = (name) => byName.get(name) || byName.get(name?.replace(/[הת]$/u, "")) || null;
const REGULAR = byName.get("רגיל");
// אחרי המספר: "(רגיל)", "· אתבש", "במילוי". מילה רגילה כמו "גדול" באמצע משפט אינה שם של שיטה.
const STATED_AFTER = new RegExp(`^\\s*(?:[(·,–—-]\\s*)?(?:ב(?:שיטת\\s+)?|שיטת\\s+)?(${NAMES}|רגילה|קדמית|מסתתרת)(?=\\s*(?:[).,·|;–—=-]|$))`, "u");
// בסוף הביטוי: "קורונה במילוי = 336", "קורונה (מילוי) = 336"
const STATED_IN = new RegExp(`\\s+(?:\\(\\s*ב?|ב)(${NAMES}|רגילה|קדמית)\\)?\\s*$`, "u");
const BGIM = new RegExp(`בגימטריה(?:\\s+(?:ב?שיטת\\s+|ב)?(${NAMES}|רגילה|קדמית|מסתתרת))?\\s*(?:=|של|היא|הוא|-|:)?\\s*$`, "u");
const NAMED = /(?<![א-ת])(?:[ובלכמש]?המספר|[ובלכמש]?ה?מספרים|[ובלכמש]?רמזי|[ובלכמש]?משפחת)\s+$/u;
const SEPARATOR = /=|[·|;,:()[\]!?•\n]|[–—]|\s-\s|\.(?=\s|$)/gu;
const WORD = /[א-ת][א-ת֑-ׇ״׳"'־-]*/gu;
const PHRASE = "[א-ת][א-ת '׳]{1,46}[א-ת]", CLOSED = /["״]$/u;
const DASH_AFTER = new RegExp(`^\\s*[–—]\\s*["״]?(${PHRASE})["״]?(?=\\s*(?:[.,;:!?)\\n]|$))`, "u");
const DASH_BEFORE = [`(?:^|[.,;:(\\n])\\s*["״]?(${PHRASE})["״]?\\s*[–—]\\s*$`, `.*(?<![א-ת])של\\s+["״]?(${PHRASE})["״]?\\s*[–—]\\s*$`].map((rule) => new RegExp(rule, "u"));
const MAX_WORDS = 6, SHORT = 3, LONGEST = 48;

const words = (text) => [...text.matchAll(WORD)].map((hit) => { const word = hit[0].replace(/["'״׳־-]+$/u, (tail) => (/^[׳']$/u.test(tail) ? tail : "")); return { start: hit.index, end: hit.index + word.length }; });
const safely = (method, phrase) => { try { return method.fn(phrase); } catch { return null; } };

// הביטוי בתוך קטע אחד של שוויון. side: "end" = הביטוי צמוד לסוף הקטע, "start" = לתחילתו, "whole" = שני הגבולות נכתבו.
function operand(piece, side, values, stated, sum) {
  let text = piece.text, method = stated;
  const inside = STATED_IN.exec(text);
  if (inside) { method = methodOf(inside[1]); text = text.slice(0, inside.index); }
  const list = words(text);
  if (!list.length) return null;
  const letters = (from, to) => text.slice(list[from].start, list[to].end);
  const give = (from, to, value, known) => ({ start: piece.start + list[from].start, end: piece.start + list[to].end, phrase: letters(from, to), value, method: known?.key || null });
  const test = method || REGULAR;
  const runs = side === "whole" ? [[0, list.length - 1]]
    : Array.from({ length: Math.min(MAX_WORDS, list.length) }, (_, i) => (side === "end" ? [list.length - 1 - i, list.length - 1] : [0, i]));
  const hits = runs.flatMap(([from, to]) => { const phrase = letters(from, to); if (/\d/.test(phrase)) return []; const value = safely(test, phrase); return values.includes(value) ? [give(from, to, value, test)] : []; });
  if (hits.length === 1) return hits[0];
  if (hits.length || values.length !== 1) return null;
  // המנוע לא אישר: ביטוי מוצע לבדיקה רק כשהכותב תחם אותו בעצמו, ובלי שיטה אלא אם נכתבה
  const all = letters(0, list.length - 1), bounded = text.trim().replace(/^["'״׳]+|["'״׳]+$/gu, "") === all.replace(/^["'״׳]+|["'״׳]+$/gu, "");
  return bounded && !/\d/.test(all) && all.length <= LONGEST && (side === "whole" || sum || list.length <= SHORT) ? give(0, list.length - 1, values[0], method) : null;
}

/** text -> [{text} | {text, value, phrase?, method?} | {text, expression:true, value, phrase, method?}], ברצף מלא. sum = השורה כולה היא שוויון שנרשם. */
export function researchTextParts2029(text, { numbers = [], sum = false } = {}) {
  const source = String(text ?? "");
  if (!/\d/.test(source)) return source ? [{ text: source }] : [];
  const known = numbers instanceof Set ? numbers : new Set(numbers);
  const skipped = [TEXT_QUANTITY_2029, TEXT_SHORT_DATE_2029, MONTH_DATE, MONEY].flatMap((rule) => [...source.matchAll(rule)].map((hit) => [hit.index, hit.index + hit[0].length]));
  const digits = [];
  let at = 0;
  for (const part of splitMessageNumbers(source)) {
    if (part.number != null && !skipped.some(([from, to]) => at >= from && at < to)) digits.push({ start: at, end: at + part.text.length, value: part.number });
    at += part.text.length;
  }
  if (!digits.length) return [{ text: source }];

  const marks = new Map(); // start -> { start, end, ... }
  const number = (hit, more = {}) => { const was = marks.get(hit.start); marks.set(hit.start, { ...was, ...hit, ...Object.fromEntries(Object.entries(more).filter(([, value]) => value)) }); };

  if (source.includes("=")) {
    const pieces = [];
    let from = 0;
    for (const cut of source.matchAll(SEPARATOR)) { pieces.push({ start: from, text: source.slice(from, cut.index), equals: cut[0] === "=" }); from = cut.index + cut[0].length; }
    pieces.push({ start: from, text: source.slice(from), equals: false });
    for (let i = 0; i < pieces.length; i += 1) {
      if (!pieces[i].equals) continue;
      const chain = [pieces[i]];
      while (pieces[i].equals && i + 1 < pieces.length) chain.push(pieces[(i += 1)]);
      const last = chain.length - 1, sides = chain.map((_, n) => (n === 0 ? "end" : n === last ? "start" : "whole"));
      const own = chain.map((piece, n) => {
        const end = piece.start + piece.text.length, inner = digits.filter((hit) => hit.start >= piece.start && hit.end <= end);
        const hit = sides[n] === "end" ? inner.at(-1) : inner[0];
        if (!hit) return null;
        const before = source.slice(piece.start, hit.start), after = source.slice(hit.end, end);
        // בקצה הפנימי של השוויון עומד המספר עצמו; בקטע אמצעי הוא לבדו
        return (sides[n] === "start" || !after.trim()) && (sides[n] === "end" || !before.trim()) ? hit : null;
      });
      const found = own.filter(Boolean), values = [...new Set(found.map((hit) => hit.value))];
      if (!values.length) continue;
      const tail = own.findLast(Boolean), stated = methodOf(STATED_AFTER.exec(source.slice(tail.end))?.[1]);
      const phrases = chain.map((piece, n) => (own[n] || /^\s*[\d.,+×*xX/()\s-]*$/.test(piece.text) ? null : operand(piece, sides[n], values, stated, sum))).filter(Boolean);
      if (!phrases.length) continue;
      for (const { start, end, ...rest } of phrases) marks.set(start, { start, end, expression: true, ...rest });
      for (const hit of found) { const mine = phrases.filter((one) => one.value === hit.value); if (mine.length) number(hit, { phrase: mine.at(-1).phrase, method: mine.at(-1).method }); }
    }
  }
  for (const hit of digits) {
    const wording = BGIM.exec(source.slice(0, hit.start));
    if (!wording || marks.has(hit.start)) continue;
    const method = wording[1] ? methodOf(wording[1]) : REGULAR;
    const found = method && resolveStatedExpression(source.slice(0, wording.index), hit.value, (phrase) => method.fn(phrase));
    // המירכאה הסוגרת של ״בן דוד״ אינה חלק מהביטוי
    const run = found && CLOSED.test(found.expression) ? { ...found, expression: found.expression.slice(0, -1), length: found.length - 1 } : found;
    if (run) marks.set(run.offset, { start: run.offset, end: run.offset + run.length, expression: true, phrase: run.expression, value: hit.value, method: method.key });
    number(hit, { phrase: run?.expression, method: run ? method.key : null });
  }
  // "386 — דוד בן ישי", "הגימטריה של בנימין נתניהו — 683": קו מפריד בין מספר לביטוי. מסומן רק כשכל הקטע הכתוב שווה בדיוק למספר, בגימטריה רגילה.
  for (const hit of digits) {
    if (marks.get(hit.start)?.phrase) continue;
    const tail = source.slice(hit.end), head = source.slice(0, hit.start), after = DASH_AFTER.exec(tail);
    const near = [after && [after[1], hit.end + tail.indexOf(after[1])], ...DASH_BEFORE.map((rule) => { const found = rule.exec(head); return found && [found[1], head.lastIndexOf(found[1])]; })];
    for (const one of near) {
      if (!one || safely(REGULAR, one[0]) !== hit.value) continue;
      const [phrase, start] = one, end = start + phrase.length;
      if ([...marks.values()].some((mark) => mark.start < end && mark.end > start)) continue;
      marks.set(start, { start, end, expression: true, phrase, value: hit.value, method: REGULAR.key });
      number(hit, { phrase, method: REGULAR.key });
      break;
    }
  }
  for (const hit of digits) if (!marks.has(hit.start) && (known.has(hit.value) || NAMED.test(source.slice(0, hit.start)))) number(hit);

  const parts = [];
  let cursor = 0;
  for (const mark of [...marks.values()].sort((a, b) => a.start - b.start)) {
    if (mark.start < cursor) continue;
    if (mark.start > cursor) parts.push({ text: source.slice(cursor, mark.start) });
    const { start, end, ...rest } = mark;
    parts.push({ text: source.slice(start, end), ...rest });
    cursor = end;
  }
  if (cursor < source.length) parts.push({ text: source.slice(cursor) });
  return parts;
}
