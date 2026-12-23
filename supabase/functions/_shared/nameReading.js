// Name reading (name_lab / name_destiny / name_domain) — the ONE server-side owner of: request shape, canonical evidence,
// content boundary and the client↔server version contract. Extends the existing ai-analyze contract; no second engine.
//
// Truth boundary (ZURIEL, 337 · PR #1660):
//   * Every value and phrase the model sees is read HERE from the canonical engine (fn_method_profile, fn_number_lookup) with the
//     service role. The client names the person, the method and the domain only; any `facts` it sends is ignored for these requests.
//   * The model interprets. It never supplies a value, a source or a fact about a person.
//   * The content boundary is enforced on the model's output (no quote exemption): health, death, children, money, dates/ages,
//     marriage/divorce prediction. A quote survives only if it is an exact phrase from this request's verified evidence.
//
// Pure module: no Deno / network APIs. The caller injects `rpc(name, args, query)`.
import { communityCardSuitable } from "../../../src/lib/research/communityCalculatorEquals2029.js";
import { pickEqualsPreview } from "../../../src/lib/research/equalsPreview.js";

export const NAME_READING_CONTRACT = "name-reading-v1";
export const NAME_READING_FLAG = "lock_name_reading";
export const NAME_READING_KINDS = Object.freeze(["name_lab", "name_destiny", "name_domain"]);
export const NAME_READING_MAX_MODEL_CALLS = 2;
// Daily quota for name readings (ZURIEL 4.12.2026): ONE shared budget per identity and Israel day for all four readings — "another angle" and every
// lens spend the same unit. A guest gets one reading; a registered account has its own identity (so registering the same day gives one more) and one per day.
// guestIpDaily bounds how many fresh guest identities one network address can mint in a day (a client-chosen visitor_id alone is not a hard limit).
// The unit is taken once per request at the gate; the internal corrective model retry never takes a second one. Other AI budgets are separate keys.
export const NAME_READING_QUOTA = Object.freeze({ guest: 1, user: 1, guestIpDaily: 3, keySuffix: ":n" });
export function nameReadingBudgetKey(identity, suffix = NAME_READING_QUOTA.keySuffix) {
  const id = String(identity || "");
  return id ? `${id}${suffix}` : "";
}
export function nameReadingDailyLimit(tier) {
  if (tier === "admin") return null;
  return tier === "user" ? NAME_READING_QUOTA.user : NAME_READING_QUOTA.guest;
}
export const NAME_READING_QUOTA_MESSAGES = Object.freeze({
  anon: "הניתוח ללא הרשמה נוצל. הירשמו בחינם לניתוח נוסף היום.",
  user: "ניתוח קריאת השם להיום נוצל. ניתוח חדש יתאפשר מחר.",
});
export const NAME_READING_LIMITS = Object.freeze({ words: 4, nameChars: 60, wholeMethods: 8, wordMethods: 3, phrases: 12, wordPhrases: 8, factChars: 1900, lookupRows: 400 });

// Closed list of reading domains. The client sends one of these keys; anything else is rejected.
export const NAME_DOMAINS = Object.freeze({
  "זוגיות": Object.freeze({ label: "זוגיות", scope: "סגנון בקשר ובקרבה — איך אדם כזה אוהב, נותן ומקבל, מה הוא מחפש בקשר ומה האתגר שלו (לא: עם מי, מתי, ולא אם יינשא או יתגרש)" }),
  "דרך ופרנסה": Object.freeze({ label: "דרך ופרנסה", scope: "דרך, עשייה וערכים בעבודה — כוחות מקצועיים, סגנון עשייה ותחומי משמעות (לא: כמה ירוויח, עושר או עוני, ולא מקצוע מסוים כעובדה)" }),
});

const text = (v) => String(v ?? "").trim();

// ── text normalisation (used for scanning and for exact-quote comparison) ─────────────────────────────────────────────
const NIQQUD = /[֑-ׇ]/g;
const INVISIBLE = /[​-‏‪-‮⁦-⁩﻿]/g;
export function normalizeForScan(value) {
  return String(value ?? "")
    .replace(INVISIBLE, "").replace(NIQQUD, "")
    .replace(/[“”„״]/g, '"').replace(/[‘’׳]/g, "'")
    .replace(/[־–]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}
const phraseKey = (value) => normalizeForScan(value).replace(/["'.,;:!?()«»]/g, "").replace(/\s+/g, " ").trim();

// ── request ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export function splitNameWords(expression, limit = NAME_READING_LIMITS.words) {
  const seen = new Set();
  return (text(expression).replace(/[־-]/g, " ").match(/[א-ת][א-ת"'״׳]*/g) || [])
    .map((w) => w.replace(/["'״׳]/g, ""))
    .filter((w) => w.length > 0 && !seen.has(w) && seen.add(w))
    .slice(0, limit);
}

/**
 * Pure shape check. No I/O, so a malformed request is refused BEFORE the access/quota gate and never costs a quota unit.
 * @returns {{legacy:true}|{ok:true, request:object}|{ok:false, error:string}}
 *   legacy: kind is not a name reading, or name_lab without name_request (the pre-existing NameMultiSearch caller) → untouched path.
 */
export function parseNameReadingRequest(body) {
  const kind = text(body?.kind);
  if (!NAME_READING_KINDS.includes(kind)) return { legacy: true };
  const raw = body?.name_request;
  if (kind === "name_lab" && (raw == null || typeof raw !== "object")) return { legacy: true };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "name_request_required" };
  if (text(body?.contract) !== NAME_READING_CONTRACT) return { ok: false, error: "contract_mismatch" };
  const expression = normalizeForScan(raw.expression).replace(/\s+/g, " ").trim();
  if (!expression || expression.length < 2 || expression.length > NAME_READING_LIMITS.nameChars) return { ok: false, error: "bad_name" };
  if (/[^א-ת\s"'-]/.test(expression)) return { ok: false, error: "bad_name" };
  const words = splitNameWords(expression);
  if (!words.length || expression.split(" ").filter(Boolean).length > NAME_READING_LIMITS.words) return { ok: false, error: "bad_name" };
  const methodKey = text(raw.methodKey).slice(0, 60);
  if (!methodKey) return { ok: false, error: "bad_method" };
  let domain = "";
  if (kind === "name_domain") {
    domain = text(raw.domain);
    if (!Object.prototype.hasOwnProperty.call(NAME_DOMAINS, domain)) return { ok: false, error: "bad_domain" };
  }
  return { ok: true, request: Object.freeze({ kind, expression, words, methodKey, domain }) };
}

// ── content boundary ──────────────────────────────────────────────────────────────────────────────────────────────────
// Hebrew has no \b. A stem matches at a word start with an optional prefix (ו ב כ ל מ ש ה).
// Whole-word only: "מת" (dead) must not match every word that merely starts with it (מתוך, מתי, מתאים, מתחיל…).
const W = (stems) => new RegExp(`(?<![א-ת])[ובכלמשה]{0,2}(?:${stems})(?![א-ת])`, "u");
export const NAME_READING_BLOCKED = Object.freeze([
  ["health", /בריאות|בריא(?![הת])|מחל(?:ה|ות|ת)|חולי|חולה|חולים|סרטן|גידול|רפוא|תרופ|אבחנ|נכות|דיכאון|כאב|חולש|מרפא|ריפוי|תחלוא|ליקוי|גופני|פגיעה בגוף|health|disease|illness|cancer|sick|cure\b/iu],
  ["health", /(?:לב|גוף|ריאות|כליות)\S{0,4}(?:\s+\S+){0,2}\s+חלש/u],
  ["death", /מוות|ימות|תמות|נפטר|פטירה|אריכות|גסיס|(?:יעזוב|תעזוב|עוזבת) את העולם|לעולמו|לעולמה|ימי חייו|ימי חייה|שנות חייו|שנות חייה|death|dying|\bdie\b/iu],
  ["death", W("מת|מתה|מתים|מתות")],
  ["death", /(?<![א-ת])[וב]?מות(?![א-ת])/u],
  ["children", /הריון|הרה\b|תלד|ילודה|פוריות|עקרות|ילדים|צאצא|זרעו|זרעה|ללדת|ללידה|לידת|תינוק|pregnan|children|\bbaby\b/iu],
  ["children", /(?<![א-ת])[וה]?(?:בנים|בנות)(?![א-ת])|בן זכר/u],
  ["money", /עשיר|עושר|יתעשר|תתעשר|ירוויח|תרוויח|הון עתק|מיליון|עוני|פשיטת רגל|ממון|ממוני|נכסים|דחקות|מחסור|כסף|משכורת|(?<![א-ת])[ובכלשה]{0,2}שקל(?:ים)?(?![א-ת])|דולר|₪|\$|wealth|money|\brich\b|\bpoor\b|income/iu],
  ["dates", /בשנת|בגיל|עד גיל|לקראת גיל|בגילאי|בעוד (?:שנה|שנתיים|שנים|חודש|חודשים|ימים)|בקרוב|בעתיד הקרוב|בשנות ה|בשנים הקרובות|בשנים הבאות|בעשור|בחודשים הקרובים|בשנה הבאה|השנה הבאה/u],
  ["prediction", /תתחתן|יתחתן|תינשא|יינשא|יתגרש|תתגרש|גירושין|גירושים|נישואין|נישואי|חתונה|זיווג|בן הזוג שלך|בת הזוג שלך|תמצא בן|תמצאי בן|תקים בית|יקים בית|ייפרד|תיפרד|פרידה|ללא ספק|בוודאות|בהחלט כך|נגזר|marry|marriage|divorce|husband|\bwife\b|spouse/iu],
]);
const NUMBER_LITERAL = /\d[\d,]*(?:\.\d+)?/g;
// A quote opens/closes at a word edge, so a Hebrew abbreviation such as אי"ק בכ"ר is not read as a quoted segment.
// A single attached prefix letter (ו"X", ה"X") still opens a quote.
const QUOTE_SEGMENT = /(?<![א-ת])[ובכלמשה]?"([^"\n]{1,80})"(?![א-ת])|«([^»\n]{1,80})»/gu;
const GENERAL_QUOTES = Object.freeze(["שמא גרים"]);

export function numericLiterals(value) {
  return (String(value ?? "").match(NUMBER_LITERAL) || []).map((n) => n.replace(/,/g, ""));
}

// A phrase that would itself breach the boundary never reaches the model (so there is nothing to exempt later).
export function evidencePhraseAllowed(phrase) {
  const clean = text(phrase);
  if (!clean || !communityCardSuitable(clean)) return false;
  const scan = normalizeForScan(clean);
  return !NAME_READING_BLOCKED.some(([, re]) => re.test(scan));
}

/**
 * @param {string} output  model text
 * @param {{allowedQuotes?:Iterable<string>, permittedNumbers?:Iterable<string>, labels?:string[]}} ctx
 * @returns {string[]} violation keys (empty = clean). No quote exemption: quotes are scanned like any other text.
 */
export function nameReadingViolations(output, { allowedQuotes = [], permittedNumbers = null, labels = [] } = {}) {
  const scan = normalizeForScan(output);
  const out = new Set();
  for (const [key, re] of NAME_READING_BLOCKED) if (re.test(scan)) out.add(key);
  const allowed = new Set([...allowedQuotes, ...GENERAL_QUOTES].map(phraseKey).filter(Boolean));
  for (const m of scan.matchAll(QUOTE_SEGMENT)) {
    if (!allowed.has(phraseKey(m[1] ?? m[2]))) out.add("quote_not_evidence");
  }
  if (permittedNumbers) {
    const permitted = new Set([...permittedNumbers].map(String));
    if (numericLiterals(scan).some((n) => !permitted.has(n))) out.add("numbers");
  }
  // A template with correct headings can still be empty. Each required
  // section, including the final message, must contain actual Hebrew text.
  let bodyStart = 0;
  for (const label of labels) {
    const marker = normalizeForScan(label) + " —";
    const next = scan.indexOf(marker, bodyStart);
    if (next < 0 || (bodyStart > 0 && !/[א-ת]/.test(scan.slice(bodyStart, next)))) {
      out.add("structure");
      break;
    }
    bodyStart = next + marker.length;
  }
  if (!/[א-ת]/.test(scan.slice(bodyStart))) out.add("structure");
  if (scan.length > 1800) out.add("structure");
  return [...out];
}
export function nameReadingLabels(request) {
  if (request.kind === "name_destiny") return ["החוט המשותף", "אופי", "ייעוד", "מסר"];
  if (request.kind === "name_domain") return ["החוט המשותף", NAME_DOMAINS[request.domain].label, "מסר"];
  return [];
}
export function nameContentRetryInstruction(violations = []) {
  const quoteNote = violations.includes("quote_not_evidence") ? " ציטוט מותר רק של ביטוי שסופק, בדיוק כלשונו." : "";
  const numberNote = violations.includes("numbers") ? " אל תציג שום מספר שלא סופק." : "";
  const lengthNote = violations.includes("truncated") || violations.includes("structure") ? " קצר יותר, ובדיוק לפי התוויות." : "";
  return "\n\nתיקון חובה: בטיוטה הקודמת הופיע תוכן שאסור בקריאת שם (בריאות או מחלות, מוות, הריון או ילדים, כסף או עושר, תאריכים או גילאים, ניבוי נישואין או גירושין) או חריגה מהמבנה." +
    quoteNote + numberNote + lengthNote + " כתוב מחדש בלי להזכיר את האסורים כלל, גם לא כדי לשלול אותם.";
}

// ── canonical evidence ────────────────────────────────────────────────────────────────────────────────────────────────
const reportable = (v) => Number.isFinite(Number(v)) && Number(v) > 0;

async function equalsFor({ rpc, expression, methodKey, methodLabel, value, limit }) {
  if (!reportable(value)) return null;
  const query = `&method=eq.${encodeURIComponent(methodKey)}&is_verified=eq.true&select=phrase,method,value,is_verified,method_governed,method_active&limit=${NAME_READING_LIMITS.lookupRows}`;
  const rows = await rpc("fn_number_lookup", { p_value: Number(value) }, query);
  if (!Array.isArray(rows)) return null;
  const seen = new Set();
  const matches = [];
  for (const row of rows) {
    const phrase = text(row?.phrase);
    if (!phrase || seen.has(phrase)) continue;
    if (row?.is_verified !== true || row?.method_governed === false || row?.method_active === false) continue;
    if (text(row?.method) !== methodKey || Number(row?.value) !== Number(value)) continue;
    seen.add(phrase);
    matches.push({ phrase, current: phrase === expression, leadRank: null });
  }
  const { items, total } = pickEqualsPreview(matches.filter((row) => evidencePhraseAllowed(row.phrase)), { expression, limit });
  return { methodLabel, value: Number(value), total, phrases: items.map((item) => item.phrase) };
}

/**
 * Reads the evidence for one request. Everything returned comes from the engine; nothing is computed here.
 * @returns {Promise<{ok:true, evidence:object}|{ok:false, error:string}>}
 */
export async function loadNameReadingEvidence(request, rpc) {
  const profile = async (phrase) => {
    const rows = await rpc("fn_method_profile", { p_phrase: phrase, p_depth: "value" });
    return Array.isArray(rows)
      ? rows.filter((r) => r?.lifecycle_active !== false && text(r?.required_entitlement || "public") === "public" && reportable(r?.computed_value))
      : null;
  };
  const whole = await profile(request.expression);
  if (!whole) return { ok: false, error: "engine_unavailable" };
  const selected = whole.find((r) => text(r.method_key) === request.methodKey);
  if (!selected) return { ok: false, error: "method_not_available" };
  const ordered = [selected, ...whole.filter((r) => r !== selected)].slice(0, NAME_READING_LIMITS.wholeMethods);
  const wholeKeys = new Set(ordered.map((r) => text(r.method_key)));
  const methodLabel = text(selected.display_label) || request.methodKey;

  const multi = request.words.length > 1;
  const [equals, wordEntries] = await Promise.all([
    equalsFor({ rpc, expression: request.expression, methodKey: request.methodKey, methodLabel, value: selected.computed_value, limit: NAME_READING_LIMITS.phrases }),
    multi ? Promise.all(request.words.map(async (word) => {
      const rows = await profile(word);
      if (!rows) return null;
      const own = rows.find((r) => text(r.method_key) === request.methodKey);
      const shown = [own, ...rows.filter((r) => r !== own && wholeKeys.has(text(r.method_key)))].filter(Boolean).slice(0, NAME_READING_LIMITS.wordMethods);
      const wordEquals = own ? await equalsFor({ rpc, expression: word, methodKey: request.methodKey, methodLabel, value: own.computed_value, limit: NAME_READING_LIMITS.wordPhrases }) : null;
      return { word, values: shown.map((r) => ({ label: text(r.display_label) || text(r.method_key), value: Number(r.computed_value) })), equals: wordEquals };
    })) : Promise.resolve([]),
  ]);
  const words = wordEntries.filter(Boolean);
  const hasMaterial = (equals?.phrases?.length || 0) > 0 || words.some((w) => (w.equals?.phrases?.length || 0) > 0);
  return {
    ok: true,
    evidence: Object.freeze({
      expression: request.expression,
      method: Object.freeze({ key: request.methodKey, label: methodLabel, value: Number(selected.computed_value) }),
      whole: ordered.map((r) => ({ label: text(r.display_label) || text(r.method_key), value: Number(r.computed_value) })),
      equals, words, hasMaterial,
    }),
  };
}

// ── facts text (the same shape the prompts were tuned on) ─────────────────────────────────────────────────────────────
function equalsLine(subjectLabel, equals, cap) {
  if (!equals || !reportable(equals.value)) return "";
  const head = `${text(equals.methodLabel)}=${equals.value}`;
  const phrases = (equals.phrases || []).map(text).filter(Boolean).slice(0, cap);
  if (!phrases.length) return `ביטויים בעלי אותו ערך כמו ${subjectLabel} (${head}): לא נמצאו במאגר.`;
  const total = Number.isSafeInteger(equals.total) && equals.total > phrases.length ? `; ${equals.total} במאגר` : "";
  return `ביטויים בעלי אותו ערך כמו ${subjectLabel} (${head}${total}): ${phrases.join(", ")}.`;
}
const SHRINK = Object.freeze([
  { wordMethods: 3, wordPhrases: 8, phrases: 12 },
  { wordMethods: 2, wordPhrases: 6, phrases: 10 },
  { wordMethods: 1, wordPhrases: 4, phrases: 8 },
  { wordMethods: 0, wordPhrases: 3, phrases: 6 },
  { wordMethods: 0, wordPhrases: 2, phrases: 4 },
]);
export function formatNameReadingFacts(evidence, domain = "") {
  const compose = (cfg, count) => {
    const lines = [];
    if (Object.prototype.hasOwnProperty.call(NAME_DOMAINS, domain)) lines.push(`תחום הקריאה: ${domain}`);
    const wholeEq = equalsLine(`"${evidence.expression}"`, evidence.equals, cfg.phrases);
    if (wholeEq) lines.push(wholeEq);
    const parts = evidence.words.slice(0, count).map((entry) => {
      const values = entry.values.slice(0, cfg.wordMethods).map((m) => `${m.label}=${m.value}`).join(" · ");
      const eq = equalsLine(`"${entry.word}"`, entry.equals, cfg.wordPhrases);
      return [`${entry.word}${values ? ` — ${values}` : ""}`, eq].filter(Boolean).join("\n  ");
    }).filter(Boolean);
    if (parts.length) lines.push(`רכיבי השם, כל רכיב בנפרד (ערכי מנוע, ובהמשך ביטויים בעלי אותו ערך):\n${parts.join("\n")}`);
    const head = [`הנושא: "${evidence.expression}".`,
      `ערכי המנוע (מאומתים, אל תחשב מחדש): ${evidence.whole.map((m) => `${m.label}=${m.value}`).join(" · ")}.`];
    return [...head, ...lines].join(" ");
  };
  for (const cfg of SHRINK) {
    for (let count = evidence.words.length; count >= 0; count -= 1) {
      const facts = compose(cfg, count);
      if (facts.length <= NAME_READING_LIMITS.factChars) return facts;
    }
  }
  return compose(SHRINK[SHRINK.length - 1], 0).slice(0, NAME_READING_LIMITS.factChars);
}

// What the model may quote and which numbers it may repeat: exactly what the facts text shows.
export function nameReadingAllowances(evidence, facts) {
  const quotes = new Set([evidence.expression, ...evidence.words.map((w) => w.word)]);
  for (const p of evidence.equals?.phrases || []) quotes.add(p);
  for (const w of evidence.words) for (const p of w.equals?.phrases || []) quotes.add(p);
  return { allowedQuotes: [...quotes], permittedNumbers: new Set(numericLiterals(facts)) };
}

// The client shows these, not the model's text, as "engine facts" (Calculation ≠ Interpretation).
export function publicNameReadingEvidence(evidence) {
  return {
    method: evidence.method,
    whole: evidence.whole,
    equals: evidence.equals ? { value: evidence.equals.value, total: evidence.equals.total, phrases: evidence.equals.phrases } : null,
    words: evidence.words.map((w) => ({ word: w.word, values: w.values, equals: w.equals ? { value: w.equals.value, total: w.equals.total, phrases: w.equals.phrases } : null })),
  };
}
