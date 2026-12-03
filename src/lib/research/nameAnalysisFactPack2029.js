// Bounded fact pack for the calculator's name analysis (word lens + character/destiny lens).
// Sibling of numberAiFactPack2029: it passes engine values through verbatim and computes NOTHING.
// Whole-name values come from the settled calculator rows; per-word values come from the same canonical
// engine call (fn_method_profile) made once per word by the caller. No arithmetic, no sums, no averages here.
// Prompt/SYSTEM/KIND_HINT live only in ai-analyze; the canonical fact string comes from aiAnalysis.buildAiFacts.
import { buildAiFacts } from "../aiAnalysis.js";
import { isReportableValue } from "./calculator2029Input.js";

export const NAME_ANALYSIS_LIMITS = Object.freeze({ methods: 10, words: 4, wordMethods: 6, chars: 1900 });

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

/**
 * @param {{expression:string, methods:Array, words?:Array<{word:string, methods:Array}>}} input
 *   methods: settled whole-expression rows ({methodKey,label,computedValue}); words: per-word engine rows.
 * @returns {{subject:string, facts:string, methodKeys:string[]}|null}
 */
export function buildNameAnalysisFactPack({ expression, methods = [], words = [] } = {}) {
  const subject = text(expression);
  if (!subject) return null;
  const whole = (Array.isArray(methods) ? methods : []).filter(reportable).slice(0, NAME_ANALYSIS_LIMITS.methods);
  if (!whole.length) return null;
  const wholeKeys = new Set(whole.map((m) => text(m.methodKey)));
  const wholeMethods = whole.map((m) => ({ key: labelOf(m), value: m.computedValue }));

  const wordLines = (Array.isArray(words) ? words : [])
    .slice(0, NAME_ANALYSIS_LIMITS.words)
    .map((entry) => {
      const rows = (Array.isArray(entry?.methods) ? entry.methods : [])
        .filter((m) => reportable(m) && wholeKeys.has(text(m.methodKey)))
        .slice(0, NAME_ANALYSIS_LIMITS.wordMethods);
      return rows.length ? { word: text(entry.word), rows } : null;
    })
    .filter((line) => line && line.word);

  const compose = (lines) => {
    const note = lines.length
      ? `רכיבי השם, ערכי מנוע לכל רכיב בנפרד: ${lines.map((l) => `${l.word} — ${l.rows.map((m) => `${labelOf(m)}=${m.computedValue}`).join(" · ")}`).join("; ")}.`
      : "";
    return buildAiFacts({ subject, methods: wholeMethods, note });
  };

  let kept = wordLines;
  let facts = compose(kept);
  // Bounded by the server (2000 chars): drop trailing word components instead of cutting a value in half.
  while (facts.length > NAME_ANALYSIS_LIMITS.chars && kept.length) {
    kept = kept.slice(0, -1);
    facts = compose(kept);
  }
  if (facts.length > NAME_ANALYSIS_LIMITS.chars) return null;
  return Object.freeze({ subject, facts, methodKeys: [...wholeKeys] });
}
