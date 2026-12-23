// Number-page AI reading ("number-ai-v1", ZURIEL 20.12.2026): the ONE public shape of the number page's AI analysis, for a guest, a registered account or an admin.
// A closed, bounded, structured request. The client never sends the `facts` text: the server builds the same canonical facts string from this structure
// (buildNumberFacts mirrors aiAnalysis.buildAiFacts), so free text of a guest cannot become a prompt. Same quota family as the name readings
// (name_reading_hold_v1 / name_reading_finish_v1 / ai_usage): another key suffix, not another counter. Pure module: no I/O, no Deno, unit-testable in node.

export const NUMBER_READING_CONTRACT = "number-ai-v1";
export const NUMBER_READING_KIND = "number";
export const NUMBER_READING_SURFACE = "number-page:ai-reading";
export const NUMBER_READING_FLAG = "lock_number_reading";

// Three modes (ZURIEL 23.12.2026): `regular` (Claude) and `gemini` are open to everyone and share one daily counter; `deep` is for a registered account and has
// its own counter. Guest: 3 a day, then the invitation to register. Registered: 20 a day and 3 deep. Admin is not metered here. The address ceiling bounds a guest
// who keeps changing the visitor id; it is wider than one guest because a mobile network puts many people behind one address. The service-wide budget
// (ai_service_budget_*) applies on top, unchanged.
export const NUMBER_READING_MODES = Object.freeze(["regular", "gemini", "deep"]);
export const NUMBER_READING_QUOTA = Object.freeze({ guest: 3, guestIpDaily: 30, user: 20, userDeep: 3 });
export const NUMBER_READING_LIMITS = Object.freeze({ methods: 8, phrases: 12, crossings: 4, textChars: 60, keyChars: 40, factChars: 1900, maxRoot: 1e12, maxValue: 1e12 });
// Output caps: `full` is this contract's one cap. `guest`, `short` and `long` belong to the older generic path (admin-only at the public worker) and are not used here.
export const NUMBER_READING_CAPS = Object.freeze({ full: 3200, guest: 1200, short: 1200, long: 3200 });

export const NUMBER_READING_MESSAGES = Object.freeze({
  anon: "הניתוחים החינמיים להיום נוצלו.",
  user: "ניצלת את הניתוחים להיום. ניתוח חדש יתאפשר מחר.",
  deep: "ניצלת את הניתוחים העמוקים להיום. ניתוח עמוק חדש יתאפשר מחר.",
  deepAnon: "ניתוח עמוק פתוח למשתמשים רשומים.",
});

const KEYS = ["kind", "again", "contract", "subject", "visitor_id", "number_request", "interaction_id", "surface", "mode"];
const REQUEST_KEYS = ["root", "expression", "methods", "parallels", "crossings"];
const HEBREW_TEXT = /^[\u05D0-\u05EA][\u05D0-\u05EA\s"'\u05F3\u05F4\-]*$/u;
// A method key is one of the registry's own names (gematria_methods.method_key): Hebrew words, plus the few registry spellings that carry + _ – or the en_* names.
export const NUMBER_METHOD_KEY = /^(?:en_[a-z_]{2,30}|[\u05D0-\u05EA][\u05D0-\u05EA\s"'\u05F3\u05F4\-_+\u2013\u05BE]*)$/u;
const plain = (v) => String(v ?? "").trim();
const exact = (value, allowed, optional = []) => !!value && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).every((k) => allowed.includes(k)) && allowed.every((k) => k in value || optional.includes(k));
const safeInt = (v, max) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;
const phrase = (v, max) => typeof v === "string" && v.trim().length > 0 && v.trim().length <= max && HEBREW_TEXT.test(v.trim());

// The key of the daily counter in ai_usage. `~num:n` / `~numl:n` (deep) end with ":n" like every name-reading key, so the existing hold and finish functions
// accept them and the number family can never touch a name-reading key (and the other way round).
export function numberReadingBudgetKey(identity, deep = false) {
  const id = String(identity || "");
  return id ? `${id}${deep ? "~numl:n" : "~num:n"}` : "";
}
export function numberReadingDailyLimit(tier, deep = false) {
  return tier === "admin" ? null : tier === "user" ? (deep ? NUMBER_READING_QUOTA.userDeep : NUMBER_READING_QUOTA.user) : NUMBER_READING_QUOTA.guest;
}
export const numberReadingIsDeep = (request) => request?.mode === "deep";
export const numberReadingWantsLong = numberReadingIsDeep; // the handler's current name for the deep counter
export const numberReadingEngine = (request) => (request?.mode === "gemini" ? "gemini" : "claude");
// Every mode answers in full, whoever asks: one output cap.
export function numberReadingMaxTokens() { return NUMBER_READING_CAPS.full; }

// Mirrors aiAnalysis.buildAiFacts for the number page (subject, methods, parallels, note) — same words, same order.
export function buildNumberFacts({ subject, methods, parallels, note }) {
  const parts = [];
  if (subject) parts.push(`הנושא: "${subject}".`);
  if (methods.length) parts.push(`ערכי המנוע (מאומתים, אל תחשב מחדש): ${methods.map((m) => `${m.key}=${m.value}`).join(" · ")}.`);
  if (parallels.length) parts.push(`מקבילות באותו ערך (עובדה): ${parallels.slice(0, NUMBER_READING_LIMITS.phrases).join(", ")}.`);
  if (note) parts.push(note);
  return parts.join(" ").slice(0, NUMBER_READING_LIMITS.factChars);
}

// parse → { legacy:true } (not this contract: the old admin-only shape keeps its path unchanged) | { ok:false, error } | { ok:true, request }
export function parseNumberReadingRequest(body) {
  if (plain(body?.kind) !== NUMBER_READING_KIND) return { legacy: true };
  if (body?.contract !== NUMBER_READING_CONTRACT && !Object.hasOwn(body || {}, "number_request")) return { legacy: true };
  if (body.contract !== NUMBER_READING_CONTRACT) return { ok: false, error: "contract_mismatch" };
  if (!exact(body, KEYS, ["visitor_id", "interaction_id"])) return { ok: false, error: "bad_request" };
  if (typeof body.again !== "boolean") return { ok: false, error: "bad_request" };
  if (!NUMBER_READING_MODES.includes(body.mode)) return { ok: false, error: "bad_request" };
  if (body.surface !== NUMBER_READING_SURFACE) return { ok: false, error: "bad_request" };
  if (typeof body.subject !== "string" || body.subject.length > 120) return { ok: false, error: "bad_request" };
  for (const id of [body.visitor_id, body.interaction_id]) if (id != null && (typeof id !== "string" || id.length > 80)) return { ok: false, error: "bad_request" };
  const raw = body.number_request;
  if (!exact(raw, REQUEST_KEYS, ["expression", "crossings"])) return { ok: false, error: "bad_request" };
  const L = NUMBER_READING_LIMITS;
  if (!safeInt(raw.root, L.maxRoot) || raw.root < 1) return { ok: false, error: "bad_number" };
  let expression = "";
  if (raw.expression != null && raw.expression !== "") {
    if (!phrase(raw.expression, L.textChars)) return { ok: false, error: "bad_expression" };
    expression = raw.expression.trim();
  }
  if (!Array.isArray(raw.methods) || raw.methods.length < 1 || raw.methods.length > L.methods) return { ok: false, error: "bad_methods" };
  const methods = [];
  for (const m of raw.methods) {
    if (!exact(m, ["key", "value"]) || typeof m.key !== "string" || m.key.trim().length > L.keyChars || !NUMBER_METHOD_KEY.test(m.key.trim()) || !safeInt(m.value, L.maxValue)) return { ok: false, error: "bad_methods" };
    methods.push({ key: m.key.trim(), value: m.value });
  }
  const list = (value, max) => {
    if (value == null) return [];
    if (!Array.isArray(value) || value.length > max) return null;
    const seen = new Set(), out = [];
    for (const item of value) {
      if (!phrase(item, L.textChars)) return null;
      const t = item.trim();
      if (!seen.has(t)) { seen.add(t); out.push(t); }
    }
    return out;
  };
  const parallels = list(raw.parallels, L.phrases);
  const crossings = list(raw.crossings, L.crossings);
  if (!parallels || !crossings) return { ok: false, error: "bad_phrases" };
  const root = String(raw.root);
  const subject = expression && !/^\d+$/.test(expression) ? `${expression} (${root})` : root;
  const note = crossings.length ? `התכנסויות שהוצגו: ${crossings.join(", ")}.` : "";
  return { ok: true, request: Object.freeze({ subject, facts: buildNumberFacts({ subject, methods, parallels, note }), again: body.again, mode: body.mode }) };
}

export const NUMBER_READING_CUT_NOTE = "הניתוח הגיע לאורך המרבי ונעצר בסוף משפט שלם.";
// A reading stopped by the output cap is never shown cut in the middle of a sentence and never passes for a finished one: it is trimmed back to the last
// complete sentence and says so; with no complete sentence worth showing the caller treats it as a failure (and no unit is spent).
export function completeSentences(value, minChars = 60) {
  const t = String(value ?? "").trim();
  const end = Math.max(t.lastIndexOf("."), t.lastIndexOf("!"), t.lastIndexOf("?"), t.lastIndexOf("\u05C3"));
  if (end < minChars - 1) return null;
  const cut = t.slice(0, end + 1).trim();
  return cut.length >= minChars ? `${cut}\n\n${NUMBER_READING_CUT_NOTE}` : null;
}
