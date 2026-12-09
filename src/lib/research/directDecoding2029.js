// Direct decoding (פענוח ישיר) of one calculation: the pure model (ZURIEL 8.12.2026, task 337 extension; historical source: Git ref 2500ec56,
// EntityPageBase.jsx + MethodAnalyze.jsx + deepAnalysis.js + aiEngines.js). It restores the DEPTH of that capability inside the 2029 infrastructure,
// not the Legacy code: no localStorage memory, no table read that skips today's privacy floor, no second AI entry point.
//
// Doctrine (ai_analyze_contract v4, ai_quota_law v4, platform_tiers_law v6):
//   - The engine calculates, the model only interprets. Every number in the facts below is passed verbatim from an engine read; nothing is computed here.
//   - Direct decoding is NOT Raziel: it goes through the one canonical entry (aiAnalysis.analyze → ai-analyze, kind=number), with no persona, no personal memory,
//     no history. Raziel stays a separate companion, reached through its own button.
//   - Every call is a click. Quotas are the server's (guest/registered/admin, fast vs deep); nothing here counts, caches around or bypasses them.
import { AI_ENGINES } from "../aiEngines.js";
import { isReportableValue } from "./calculator2029Input.js";

const clean = (value) => value == null ? "" : String(value).trim();
const cap = (value, length) => clean(value).replace(/\s+/g, " ").slice(0, length);

/** The two engines, named by their ESSENCE (ZURIEL 14.7). The internal keys stay claude/gemini: they are the server contract. */
export const DECODING_ENGINES = Object.freeze(["claude", "gemini"]);
export const decodingEngineLabel = (engine) => AI_ENGINES[engine]?.name || AI_ENGINES.claude.name;

/** Depth: "fast" = the generous fast lane; "deep" = the long merged reading through the existing router (Claude only: a deep Gemini call would spend the deep quota for no gain). */
export const DECODING_DEPTHS = Object.freeze(["fast", "deep"]);

/** Scope: one method (focused), or every permitted method with the crossings. */
export const DECODING_SCOPES = Object.freeze([
  Object.freeze({ key: "method", label: "השיטה הזאת בלבד", hint: "פענוח ממוקד: רק שכבת השיטה שנבחרה." }),
  Object.freeze({ key: "all", label: "כל השיטות וההצלבות", hint: "כל השיטות המורשות לביטוי, הצלבות וממצאים שאושרו." }),
]);

export const DECODING_FACTS_LIMIT = 1900; // the server bounds facts to 2000 characters

// Methods the cross-resonance reader knows how to look up (the engine RPC's own vocabulary).
export const CROSS_LOOKUP_METHODS = Object.freeze(["רגיל", "מילוי", "מסתתר", "קדמי", "גדול", "סידורי", "אתבש", "אלבם", "ריבוע"]);

/** A row may be decoded only when it is a reportable canonical result of a registered, non-preview Hebrew method. */
export function decodableRows(rows = []) {
  return (Array.isArray(rows) ? rows : []).filter((row) => row && !row.previewOnly && isReportableValue(row.computedValue)
    && clean(row.methodKey) && !clean(row.methodKey).startsWith("en_"));
}

/** [{method,value}] for the cross-resonance reader: engine values only, in the engine's own method vocabulary. */
export function crossPairsFromRows(rows = []) {
  return decodableRows(rows).filter((row) => CROSS_LOOKUP_METHODS.includes(clean(row.methodKey)))
    .map((row) => ({ method: clean(row.methodKey), value: Number(row.computedValue) }));
}

/** Atlas findings that touch THIS expression or THIS result value, from the privacy-filtered `atlas_findings` list. Bounded; the order of the list is kept. */
export function atlasFindingsFor(list = [], { expression, resultValue }, limit = 6) {
  const word = clean(expression), value = Number(resultValue);
  return (Array.isArray(list) ? list : []).filter((f) => f && (clean(f.a_phrase) === word || clean(f.b_phrase) === word
    || (Number.isSafeInteger(value) && Number(f.value) === value))).slice(0, limit);
}

/** The step lines of a verified trace projection, exactly as the stage shows them. */
export function stepLinesOf(model) {
  if (!model || model.state !== "ready") return [];
  if (Array.isArray(model.lines) && model.lines.length) return model.lines.map(clean).filter(Boolean);
  return (model.groups || []).flatMap((group) => (group.rows || []).map((row) => clean(row.text || (row.token != null ? `${row.token}: ${row.value}` : ""))).filter(Boolean));
}

/**
 * The fact string for the server (`facts`, ≤ DECODING_FACTS_LIMIT). Sections are added in priority order and a section that does not fit whole is left out,
 * never cut in the middle of a number. Approved atlas findings come before the raw crossings (precedence of what ZURIEL verified).
 * Internal-only semantics notes are used only in a deep reading and only when their own visibility says so, and are never shown in the interface.
 */
export function buildDecodingFacts(input = {}) {
  const { expression, methodKey, methodLabel, resultValue, scope = "method", depth = "fast", rows = [], definition = null, stepLines = [],
    semantics = null, semanticsByMethod = null, crossings = [], strongest = [], atlas = [], resonance = null } = input;
  const label = clean(methodLabel) || clean(methodKey);
  const head = `הביטוי «${cap(expression, 60)}». ${scope === "all" ? "פענוח של כל השיטות המורשות" : `פענוח ממוקד בשיטת «${label}»`}. ערך ${label} מהמנוע הקנוני: ${resultValue}.`;
  const blocks = [];
  const add = (text) => { const t = clean(text); if (t) blocks.push(t); };
  if (definition?.what) add(`מה השיטה עושה: ${cap(definition.what, 180)}`);
  if (stepLines.length) add(`פירוק מהמנוע: ${stepLines.slice(0, 14).map((line) => cap(line, 48)).join(" | ")}`);
  if (semantics?.semantic_description || semantics?.calculation_description) {
    add(`משמעות השיטה (מודל פרשני של סוד 1820, לא חישוב): ${semantics.emoji || ""} ${semantics.label_he || ""} — ${cap(semantics.semantic_description || semantics.calculation_description, 150)}`);
  }
  const decodable = decodableRows(rows);
  const same = decodable.filter((row) => clean(row.methodKey) !== clean(methodKey) && Number(row.computedValue) === Number(resultValue));
  if (same.length) add(`שיטות נוספות עם אותו ערך לאותו ביטוי: ${same.slice(0, 8).map((row) => cap(row.publicLabel || row.label || row.methodKey, 24)).join(", ")}`);
  if (scope === "all" && decodable.length) {
    add(`ערכי כל השיטות המורשות לביטוי (מהמנוע): ${decodable.slice(0, 22).map((row) => `${cap(row.publicLabel || row.label || row.methodKey, 24)}=${row.computedValue}`).join(" · ")}`);
    if (semanticsByMethod) {
      const line = decodable.map((row) => semanticsByMethod[clean(row.methodKey)]).filter(Boolean)
        .filter((sem, at, list) => list.findIndex((other) => other.relation_type === sem.relation_type) === at)
        .slice(0, 8).map((sem) => `${sem.emoji || ""} ${sem.label_he}`.trim()).join(" · ");
      if (line) add(`סוגי היחס של השיטות (מודל פרשני): ${line}`);
    }
  }
  if (atlas.length) add(`ממצאים שנבדקו ואושרו במחקר (משקל בכורה): ${atlas.slice(0, 6).map((f) => `${f.a_phrase}↔${f.b_phrase} (${f.method}${f.value ? ` ${f.value}` : ""})`).join(" · ")}`);
  const strong = (strongest || []).filter((item) => Number(item?.n_methods) >= 2).slice(0, 3);
  if (strong.length) add(`זוגות שנפגשים בכמה שיטות (עובדת מנוע): ${strong.map((item) => `«${cap(expression, 40)}» = «${cap(item.partner, 40)}» (${cap(item.methods_detail, 80)})`).join(" · ")}`);
  const groups = (crossings || []).filter((g) => g && g.method !== "רגיל" && Array.isArray(g.matches) && g.matches.length).slice(0, 5);
  if (groups.length) add(`הצלבות בין־שיטתיות (הערכים מהמנוע): ${groups.map((g) => `«${cap(expression, 40)}» ב${g.method} (${g.value}) = ${g.matches.map((m) => cap(m.phrase, 40)).join(", ")} ברגיל`).join(" · ")}`);
  if (resonance && (resonance.n_connections != null || resonance.n_strong_nodes != null)) {
    add(`[רקע פנימי, אל תצטט מספרים אלה: חיבורים ${resonance.n_connections ?? 0}, צמתים חזקים ${resonance.n_strong_nodes ?? 0}. הם מדד צפיפות, לא ראיה.]`);
  }
  if (depth === "deep" && semantics?.core_note && (semantics.core_note_visibility || "deep_ai_only") === "deep_ai_only") {
    add(`ידע פנימי להבנה בלבד, אל תצטט כהסבר: ${cap(semantics.core_note, 220)}`);
  }
  const guard = "הנחיה: פרש רק את החומר שסופק. אל תחשב גימטריה ואל תציג מספר שאינו כאן. הפרד עובדה מפרשנות. בלי נבואות ובלי טענות על אדם. פְּתח במשמעות ישירה וחמה, ואז שזור הצלבה אחת או שתיים כהעשרה.";
  let facts = head;
  for (const block of blocks) if ((facts + " \n" + block).length + guard.length + 2 <= DECODING_FACTS_LIMIT) facts += " \n" + block;
  return `${facts} \n${guard}`;
}

/** The subject line for the server and the request parameters for the one canonical entry. Gemini is always the fast lane. */
export function decodingRequest({ expression, methodLabel, resultValue, engine = "claude", depth = "fast", again = false, facts }) {
  const effectiveEngine = DECODING_ENGINES.includes(engine) ? engine : "claude";
  const deep = depth === "deep" && effectiveEngine === "claude";
  return Object.freeze({
    subject: cap(`${expression} · ${methodLabel} (${resultValue})`, 160),
    kind: "number",
    engine: effectiveEngine,
    fast: !deep,
    long: deep,
    again: Boolean(again),
    facts,
    // A typed expression can be a person's name: it must not enter the style-learning log (the same rule the name readings follow).
    persistAnalysis: false,
    surface: "web:calculator-direct-decoding",
    envelope: true,
  });
}

/** Why a decoding failed, in words the reader can use. The calculation itself is never in doubt. */
const FAILURE = Object.freeze({
  quota: "מכסת הפענוח להיום נוצלה. אפשר להמשיך מחר, או להירשם בחינם להרחבת המכסה. החישוב עצמו תקין.",
  quota_guest: "מכסת הפענוח לאורחים להיום נוצלה. הרשמה בחינם מרחיבה את המכסה. החישוב עצמו תקין.",
  not_configured: "הספק הזה אינו זמין כרגע ולא נספרה מכסה. אפשר לנסות את הפרשן האחר. החישוב עצמו תקין.",
  empty: "לא התקבל פענוח כרגע. אפשר לנסות שוב עוד רגע. החישוב עצמו תקין.",
  unavailable: "השירות אינו זמין כרגע. החישוב עצמו תקין.",
  stale: "",
});
export function decodingFailureNote(error, { guest = false, engine = "claude" } = {}) {
  const code = clean(error);
  if (code === "quota") return guest ? FAILURE.quota_guest : FAILURE.quota;
  if (code === "not_configured" || /^gemini_/.test(code)) return engine === "gemini" ? FAILURE.not_configured : FAILURE.unavailable;
  return FAILURE[code] ?? FAILURE.empty;
}

/**
 * Reader-scoped memory for finished decodings (P1–P8 §ה: an AI reading is never in the shared read cache). In memory only: nothing is persisted, a different reader
 * (login, logout, account switch) wipes it and invalidates the requests of the previous reader, a failure is never kept, and a result is never shared between readers.
 */
export function createDecodingMemo({ limit = 12, ttlMs = 15 * 60_000, now = () => Date.now() } = {}) {
  let reader = null, generation = 0;
  const rows = new Map();
  return {
    forReader(identity) {
      if (identity !== reader) { reader = identity; generation += 1; rows.clear(); }
      const token = generation;
      const current = () => identity != null && reader === identity && generation === token;
      return {
        current,
        get(key) {
          if (!current()) return null;
          const entry = rows.get(key);
          if (!entry || now() - entry.at >= ttlMs || now() < entry.at) { rows.delete(key); return null; }
          return entry.value;
        },
        remember(key, value) {
          if (!current() || !value || typeof value.text !== "string" || !value.text.trim()) return;
          rows.delete(key); rows.set(key, { at: now(), value });
          while (rows.size > limit) rows.delete(rows.keys().next().value);
        },
        forget(key) { if (current()) rows.delete(key); },
      };
    },
    clear() { generation += 1; rows.clear(); },
  };
}

export const decodingMemoKey = ({ expression, methodKey, scope, engine, depth }) => [clean(expression), clean(methodKey), scope, engine, depth].join("|");
