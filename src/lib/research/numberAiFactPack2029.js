// Bounded public fact pack for the 2029 Number AI-analysis projection.
// Reads ONLY values already projected by numberCoreProjection (root, method values, phrases, crossings).
// No numeric truth is computed here: values are passed through verbatim and the AI only interprets.
// Prompt/SYSTEM/KIND_HINT.number stay in ai-analyze; the canonical fact string comes from aiAnalysis.buildAiFacts.
import { buildAiFacts } from "../aiAnalysis.js";

// The one sentence for a closed analysis (ZURIEL 25.12.2026): in the panel header while its live lock is closed, and as the answer when the server refuses for that reason.
export const NUMBER_AI_SOON = "בימים הקרובים נדליק מחדש את הבינה המלאכותית";
export const NUMBER_AI_LIMITS = Object.freeze({ methods: 8, phrases: 12, crossings: 4 });

const text = (v) => String(v ?? "").trim();
// The closed "number-ai-v1" request (ZURIEL 20.12.2026): the same bounds the server and the public worker enforce (supabase/functions/_shared/numberReading.js).
// Only what already passed through the projection is sent, and only what fits the closed rules; anything else is dropped here, never repaired.
const HEBREW_TEXT = /^[\u05D0-\u05EA][\u05D0-\u05EA\s"'\u05F3\u05F4\-]*$/u;
const METHOD_KEY = /^(?:en_[a-z_]{2,30}|[\u05D0-\u05EA][\u05D0-\u05EA\s"'\u05F3\u05F4\-_+\u2013\u05BE]*)$/u;
const MAX = 1e12;
const safeInt = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= MAX;
const hebrewPhrase = (v) => typeof v === "string" && v.length > 0 && v.length <= 60 && HEBREW_TEXT.test(v);
const methodKey = (v) => typeof v === "string" && v.length > 0 && v.length <= 40 && METHOD_KEY.test(v);

export function buildNumberAiFactPack(projection) {
  if (!projection) return null;
  const root = projection.root;
  if (root === null || root === undefined || text(root) === "") return null;
  const methods = (Array.isArray(projection.methods) ? projection.methods : [])
    .filter((m) => m && m.computedValue !== null && m.computedValue !== undefined)
    .slice(0, NUMBER_AI_LIMITS.methods)
    .map((m) => ({ key: text(m.methodKey), value: m.computedValue }));
  const seen = new Set();
  const parallels = (Array.isArray(projection.connections) ? projection.connections : [])
    .filter((c) => c?.kind === "expression")
    .map((c) => text(c.label))
    .filter((p) => p && !seen.has(p) && seen.add(p))
    .slice(0, NUMBER_AI_LIMITS.phrases);
  const crossings = (Array.isArray(projection.crossings) ? projection.crossings : [])
    .filter((c) => c?.partner)
    .slice(0, NUMBER_AI_LIMITS.crossings)
    .map((c) => `${text(c.partner)}${Array.isArray(c.methods) && c.methods.length ? ` (${c.methods.map(text).join("/")})` : ""}`);
  const expression = text(projection.expression);
  const subject = expression && !/^\d+$/.test(expression) ? `${expression} (${root})` : String(root);
  const note = crossings.length ? `התכנסויות שהוצגו: ${crossings.join(", ")}.` : "";
  const facts = buildAiFacts({ subject, methods, parallels, note });
  // request: null when the projection does not fit the closed shape → the caller keeps the existing path (admin-only at the public worker).
  const numericRoot = Number(text(root));
  const reqMethods = methods.filter((m) => methodKey(m.key) && safeInt(m.value));
  let request = null;
  if (/^\d+$/.test(text(root)) && Number.isSafeInteger(numericRoot) && numericRoot >= 1 && numericRoot <= MAX && reqMethods.length) {
    const partners = [];
    for (const c of (Array.isArray(projection.crossings) ? projection.crossings : [])) {
      const p = text(c?.partner);
      if (hebrewPhrase(p) && !partners.includes(p)) partners.push(p);
      if (partners.length >= NUMBER_AI_LIMITS.crossings) break;
    }
    request = Object.freeze({
      root: numericRoot,
      ...(hebrewPhrase(expression) ? { expression } : {}),
      methods: reqMethods.map((m) => ({ key: m.key, value: m.value })),
      parallels: parallels.filter(hebrewPhrase),
      crossings: partners,
    });
  }
  return Object.freeze({ subject, facts, request });
}
