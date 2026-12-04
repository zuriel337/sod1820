// Bounded fact pack for the calculator's name analysis (word lens + character/destiny lens).
// Sibling of numberAiFactPack2029: it passes engine values and verified same-value phrases through verbatim and computes NOTHING.
// Whole-name values come from the settled calculator rows; per-word values and every phrase list come from the same engine
// reads the calculator itself uses (fn_method_profile, fn_number_lookup → collectVerifiedLookupMatches → pickEqualsPreview),
// loaded by nameAnalysisEvidence2029. No arithmetic, no sums, no averages here.
// Prompt/SYSTEM/KIND_HINT live only in ai-analyze; the canonical fact string comes from aiAnalysis.buildAiFacts.
import { buildAiFacts } from "../aiAnalysis.js";
import { isReportableValue } from "./calculator2029Input.js";

// The reading is built on the phrases that share the value; method values are context only, so phrases get the room.
export const NAME_ANALYSIS_LIMITS = Object.freeze({ methods: 10, words: 4, wordMethods: 3, phrases: 12, wordPhrases: 8, chars: 1900 });
// When the pack would exceed the server cap (2000 chars) detail is shed in this order before any component is dropped.
const SHRINK = Object.freeze([
  { wordMethods: 3, wordPhrases: 8, phrases: 12 },
  { wordMethods: 2, wordPhrases: 6, phrases: 10 },
  { wordMethods: 1, wordPhrases: 4, phrases: 8 },
  { wordMethods: 0, wordPhrases: 3, phrases: 6 },
  { wordMethods: 0, wordPhrases: 2, phrases: 4 },
]);

// Closed list of reading domains (the server keeps its own copy and ignores anything else).
export const NAME_READING_DOMAINS = Object.freeze(["זוגיות", "דרך ופרנסה"]);

const text = (v) => String(v ?? "").trim();
const HEBREW_WORD_RE = /[א-ת][א-ת"'״׳]*/g;

// Hebrew tokens of the expression (first name / family name …). Maqaf and spaces separate words.
export function splitNameWords(expression, limit = NAME_ANALYSIS_LIMITS.words) {
  const seen = new Set();
  return (text(expression).replace(/[־-]/g, " ").match(HEBREW_WORD_RE) || [])
    .map((w) => w.replace(/["'״׳]/g, ""))
    .filter((w) => w.length > 0 && !seen.has(w) && seen.add(w))
    .slice(0, limit);
}

const labelOf = (m) => text(m?.label || m?.publicLabel || m?.displayLabel || m?.methodKey);
const reportable = (m) => m && !m.previewOnly && isReportableValue(m.computedValue);

// equals: { methodLabel, value, total, phrases } | null  (null = not loaded; empty phrases = loaded, nothing equal)
function equalsLine(subjectLabel, equals, cap) {
  if (!equals || !isReportableValue(equals.value)) return "";
  const head = `${text(equals.methodLabel)}=${equals.value}`;
  const phrases = (Array.isArray(equals.phrases) ? equals.phrases : []).map(text).filter(Boolean).slice(0, cap);
  if (!phrases.length) return `ביטויים בעלי אותו ערך כמו ${subjectLabel} (${head}): לא נמצאו במאגר.`;
  const total = Number.isSafeInteger(equals.total) && equals.total > phrases.length ? `; ${equals.total} במאגר` : "";
  return `ביטויים בעלי אותו ערך כמו ${subjectLabel} (${head}${total}): ${phrases.join(", ")}.`;
}

/**
 * @param {{expression:string, methods:Array, words?:Array<{word:string, methods:Array, equals?:object|null}>, equals?:object|null}} input
 *   methods: settled whole-expression rows ({methodKey,label,computedValue}); words: per-word engine rows + same-value phrases;
 *   equals: same-value phrases of the whole expression under the selected method; domain: one of NAME_READING_DOMAINS (name_domain lens).
 * @returns {{subject:string, facts:string, methodKeys:string[]}|null}
 */
export function buildNameAnalysisFactPack({ expression, methods = [], words = [], equals = null, domain = "" } = {}) {
  const subject = text(expression);
  if (!subject) return null;
  const whole = (Array.isArray(methods) ? methods : []).filter(reportable).slice(0, NAME_ANALYSIS_LIMITS.methods);
  if (!whole.length) return null;
  const wholeKeys = new Set(whole.map((m) => text(m.methodKey)));
  const wholeMethods = whole.map((m) => ({ key: labelOf(m), value: m.computedValue }));

  const entries = (Array.isArray(words) ? words : [])
    .slice(0, NAME_ANALYSIS_LIMITS.words)
    .map((entry) => {
      const rows = (Array.isArray(entry?.methods) ? entry.methods : []).filter((m) => reportable(m) && wholeKeys.has(text(m.methodKey)));
      return text(entry?.word) ? { word: text(entry.word), rows, equals: entry?.equals || null } : null;
    })
    .filter(Boolean);

  const compose = (cfg, count) => {
    const lines = [];
    // The reading domain is chosen by the visitor from a closed list; the server validates it against its own list.
    if (NAME_READING_DOMAINS.includes(domain)) lines.push(`תחום הקריאה: ${domain}`);
    const wholeEq = equalsLine(`"${subject}"`, equals, cfg.phrases);
    if (wholeEq) lines.push(wholeEq);
    const parts = entries.slice(0, count).map((entry) => {
      const values = entry.rows.slice(0, cfg.wordMethods).map((m) => `${labelOf(m)}=${m.computedValue}`).join(" · ");
      const eq = equalsLine(`"${entry.word}"`, entry.equals, cfg.wordPhrases);
      return [`${entry.word}${values ? ` — ${values}` : ""}`, eq].filter(Boolean).join("\n  ");
    }).filter(Boolean);
    if (parts.length) lines.push(`רכיבי השם, כל רכיב בנפרד (ערכי מנוע, ובהמשך ביטויים בעלי אותו ערך):\n${parts.join("\n")}`);
    return buildAiFacts({ subject, methods: wholeMethods, note: lines.join("\n") });
  };

  for (const cfg of SHRINK) {
    for (let count = entries.length; count >= 0; count -= 1) {
      const facts = compose(cfg, count);
      if (facts.length <= NAME_ANALYSIS_LIMITS.chars) return Object.freeze({ subject, facts, methodKeys: [...wholeKeys] });
    }
  }
  return null;
}
