// 337 · הגימטריה שבתוך צילום מסך ישן. הצילומים מ־2015 ואילך מראים את תוכנת הגימטריה: הביטוי, וטבלה של שיטה ומספר.
// כאן רק קוראים את מה שכבר כתוב בתמונה, ובודקים אותו במנוע הקנוני. ביטוי מתקבל רק כשהשיטה הכתובה ליד המספר נותנת בדיוק אותו,
// וכשגם ערך ה"רגיל" שבאותה טבלה תואם לאותו ביטוי. מה שלא עבר את שתי הבדיקות אינו מוצג כמאומת, ואין השלמה או ניחוש.
import { DEPTH_METHODS, METHODS, normalizeForCalc } from "../gematria.js";

const fnOf = new Map([...METHODS, ...DEPTH_METHODS].map((method) => [method.key, method.fn]));
// השמות כפי שהם כתובים בתוכנה, מהארוך לקצר. צירוף של שתי שיטות הוא חיבור של שני הערכים.
const LABELS = [["מילוי דמילוי גדול"], ["מילוי דמילוי רגיל", "מילוי דמילוי"], ["מילוי בלבד רגיל", "מילוי בלבד"], ["מסתתר גדול"], ["מסתתר רגיל", "מסתתר"], ["משולש גדול"], ["משולש רגיל", "קדמי"],
  ["רגיל + מילוי", "רגיל", "מילוי"], ["רגיל + משולש", "רגיל", "קדמי"], ["רגיל + מסתתר", "רגיל", "מסתתר"], ["הכפלה גדול", "הכפלה גדולה"], ["הכפלה רגיל", "הכפלה"], ["מילוי רגיל", "מילוי"], ["אתבש"], ["ריבוע"], ["משולש", "קדמי"], ["מילוי"], ["מסתתר"], ["גדול"], ["רגיל"]]
  .map(([name, ...keys]) => ({ name, keys: keys.length ? keys : [name] }));
const names = LABELS.map(({ name }) => name.replace(/[+]/g, "\\+").replace(/ /g, "\\s+")).join("|");
const PAIR = new RegExp(`(?<![א-ת])(${names})[ \\t]*✓?[ \\t]*:?[ \\t]*(\\d{2,7})(?!\\d)`, "gu");
const PAIR_BACK = new RegExp(`(?<!\\d)(\\d{2,7})[ \\t]+(${names})(?![א-ת])`, "gu");
const SCREEN = /תצוגה (?:רגילה|מורחבת)|סוג חישוב:?|טקסט כללי|חישוב אוטומטי|חישוב גימטריות אוטומטי|חילופי אותיות|הגדרות מילוי|שמור להי?סטוריה|הרץ מילים|חילוף טקסט|מספר אותיות|מספר מילים|החלף טקסט לחישוב רגיל|\(בחר\)|השוואות|היסטוריה|הסטוריה|נפוצים|חישוב|טקסט|גופן|הרצה|פי 5/gu;
const FILLED = /טקסט כללי,\s*מילוי(?!\s*בלבד)/u;
const squash = (name) => name.replace(/\s+/g, " ").trim();
const label = (name) => LABELS.find((one) => one.name === squash(name));
const measure = (keys, phrase) => { try { return keys.reduce((sum, key) => sum + fnOf.get(key)(normalizeForCalc(phrase)), 0); } catch { return null; } };

/** טקסט התמונה ומספר -> הגימטריות שנקראו ממנה ואומתו: [{ phrase, methods, value }]. */
export function pictureSums2029(ocrText, target) {
  const all = String(ocrText || "").replace(/\\n/g, "\n").split(/\n?\s*(?:תיאור|נושאים):/u)[0].replace(/א["״]ת\s*-\s*ב["״]ש/gu, "אתבש").replace(/אי["״]ק\s*-\s*בכ["״]ר(?:\s+\d+)?/gu, "\n");
  if (!all.includes(String(target))) return [];
  const filled = FILLED.test(all), head = all.replace(FILLED, "\n");
  const ahead = [...head.matchAll(PAIR)].map((hit) => [squash(hit[1]), Number(hit[2])]), back = [...head.matchAll(PAIR_BACK)].map((hit) => [squash(hit[2]), Number(hit[1])]);
  const rightToLeft = (head.match(/^\d{2,7}[ \t]+[א-ת]/gmu) || []).length > (head.match(/^[א-ת][^\d\n]*\d{2,7}$/gmu) || []).length;
  const table = rightToLeft ? back : ahead;
  // "טקסט כללי, מילוי": התוכנה כבר החליפה את הביטוי במילוי שלו, ולכן ה"רגיל" שבטבלה הוא המילוי של הביטוי.
  const read = (name) => { const one = label(name); return filled ? (name === "רגיל" ? { name, keys: ["מילוי"] } : null) : one; };
  const wanted = table.filter(([, value]) => value === target).map(([name]) => read(name)).filter(Boolean), plain = table.find(([name]) => name === "רגיל")?.[1], base = filled ? ["מילוי"] : ["רגיל"];
  if (!wanted.length || plain == null) return [];
  const lines = head.replace(PAIR, "\n").replace(PAIR_BACK, "\n").replace(SCREEN, "\n").split(/[\n|<←]+/u).map((line) => line.replace(/^[^א-ת"״']+|[^א-ת"״'?!)]+$/gu, "").trim()).filter((line) => /[א-ת]{2}/u.test(line));
  const found = new Map();
  for (let from = 0; from < lines.length; from += 1) for (let to = from; to < Math.min(lines.length, from + 3); to += 1) {
    const phrase = lines.slice(from, to + 1).join(" ");
    if (phrase.length > 120 || /\d/.test(phrase) || measure(base, phrase) !== plain) continue;
    for (const one of wanted) if (measure(one.keys, phrase) === target && !found.has(phrase)) found.set(phrase, { phrase, methods: one.keys, value: target });
  }
  return [...found.values()];
}
