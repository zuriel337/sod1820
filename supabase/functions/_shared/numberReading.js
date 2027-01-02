// Number-page AI reading ("number-ai-v1", ZURIEL 20.12.2026): the ONE public shape of the number page's AI analysis, for a guest, a registered account or an admin.
// A closed, bounded, structured request. The client never sends the `facts` text: the server builds the same canonical facts string from this structure
// (buildNumberFacts mirrors aiAnalysis.buildAiFacts), so free text of a guest cannot become a prompt. Same quota family as the name readings
// (name_reading_hold_v1 / name_reading_finish_v1 / ai_usage): another key suffix, not another counter. Pure module: no I/O, no Deno, unit-testable in node.
import { isOwnerName } from "../../../src/lib/publicIdentity.js";
import { computedSumClaim, unsupportedSourceClaim } from "./readingGuard.js";
import { insertVerses, labelPhrases, pickReadingVerses as pickVerses, verseFilter as versesWhere } from "./readingVerses.js";
import { STRUCTURE_READING_CAPS, STRUCTURE_READING_SURFACE, parseStructureReadingRequest } from "./structureReading.js";
export { pickReadingVerses, verseFilter, versesBlock } from "./readingVerses.js";

export const NUMBER_READING_CONTRACT = "number-ai-v1";
export const NUMBER_READING_KIND = "number";
export const NUMBER_READING_SURFACE = "number-page:ai-reading";
export const NUMBER_READING_FLAG = "lock_number_reading";

// The models of the number page only (ZURIEL 25.12.2026, speed). Every other surface keeps the server's general models. `gemini` keeps GEMINI_MODEL.
// A model without a row in api_pricing is refused by the site budget (service_budget_unpriced): the two rows come before this code is deployed.
// Both modes are written by Sonnet 5.6 (ZURIEL 25.12.2026): the small model got facts wrong in the lab (round 3).
export const NUMBER_READING_MODELS = Object.freeze({ regular: "claude-sonnet-5-6", deep: "claude-sonnet-5-6" });
export const NUMBER_READING_EFFORT = "low";
// The request fields a number reading adds to the model call. A declined reading is retried by the provider on its own fallback model.
export function numberReadingModelOptions(request) {
  return {
    model: request?.mode === "deep" || request?.structure ? NUMBER_READING_MODELS.deep : NUMBER_READING_MODELS.regular,
    body: { output_config: { effort: NUMBER_READING_EFFORT }, fallbacks: "default" },
    headers: { "anthropic-beta": "server-side-fallback-2026-07-01" },
  };
}

// Three modes (ZURIEL 23.12.2026): `regular` (Claude) and `gemini` are open to everyone and share one daily counter; `deep` is for a registered account and has
// its own counter. Guest: 3 a day, then the invitation to register. Registered: 20 a day and 3 deep. Admin is not metered here. The address ceiling bounds a guest
// who keeps changing the visitor id; it is wider than one guest because a mobile network puts many people behind one address. The service-wide budget
// (ai_service_budget_*) applies on top, unchanged.
export const NUMBER_READING_MODES = Object.freeze(["regular", "gemini", "deep"]);
export const NUMBER_READING_QUOTA = Object.freeze({ guest: 3, guestIpDaily: 30, user: 20, userDeep: 3 });
export const NUMBER_READING_LIMITS = Object.freeze({ methods: 8, phrases: 12, crossings: 4, textChars: 60, keyChars: 40, factChars: 1900, maxRoot: 1e12, maxValue: 1e12 });
// Output caps: `full` is this contract's one cap. `guest`, `short` and `long` belong to the older generic path (admin-only at the public worker) and are not used here.
// The cap includes the model's reasoning tokens: 1600 is what the regular reading was tested with.
export const NUMBER_READING_CAPS = Object.freeze({ regular: 1600, full: 3200 });
// A regular reading is given the first few phrases in the page's own order; the deep reading gets them all.
export const NUMBER_READING_REGULAR_PHRASES = 4;

export const NUMBER_READING_MESSAGES = Object.freeze({
  anon: "הניתוחים החינמיים להיום נוצלו.",
  user: "ניצלת את הניתוחים להיום. ניתוח חדש יתאפשר מחר.",
  deep: "ניצלת את הניתוחים העמוקים להיום. ניתוח עמוק חדש יתאפשר מחר.",
  deepAnon: "ניתוח עמוק פתוח למשתמשים רשומים.",
});

const NR_KEYS = ["kind", "again", "contract", "subject", "visitor_id", "number_request", "interaction_id", "surface", "mode"];
const NR_REQUEST_KEYS = ["root", "expression", "methods", "parallels", "crossings"];
const NR_HEBREW_TEXT = /^[\u05D0-\u05EA][\u05D0-\u05EA\s"'\u05F3\u05F4\-]*$/u;
// A method key is one of the registry's own names (gematria_methods.method_key): Hebrew words, plus the few registry spellings that carry + _ – or the en_* names.
export const NUMBER_METHOD_KEY = /^(?:en_[a-z_]{2,30}|[\u05D0-\u05EA][\u05D0-\u05EA\s"'\u05F3\u05F4\-_+\u2013\u05BE]*)$/u;
const nrPlain = (v) => String(v ?? "").trim();
const nrExact = (value, allowed, optional = []) => !!value && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).every((k) => allowed.includes(k)) && allowed.every((k) => k in value || optional.includes(k));
const nrSafeInt = (v, max) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;
const nrPhrase = (v, max) => typeof v === "string" && v.trim().length > 0 && v.trim().length <= max && NR_HEBREW_TEXT.test(v.trim());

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
export const numberReadingEngine = (request) => (request?.mode === "gemini" ? "gemini" : "claude");
// The cap follows the mode, not who asks: a short focused reading, or the full one.
export function numberReadingMaxTokens(request) {
  const caps = request?.structure ? STRUCTURE_READING_CAPS : NUMBER_READING_CAPS;
  return numberReadingIsDeep(request) ? caps.full : caps.regular;
}

// Mirrors aiAnalysis.buildAiFacts for the number page (subject, methods, parallels, note) — same words, same order.
export function buildNumberFacts({ subject, methods, parallels, note }) {
  const parts = [];
  if (subject) parts.push(`הנושא: "${subject}".`);
  if (methods.length) parts.push(`ערכי המנוע (מאומתים, אל תחשב מחדש): ${methods.map((m) => `${m.key}=${m.value}`).join(" · ")}.`);
  if (parallels.length) parts.push(`מקבילות באותו ערך (עובדה): ${parallels.slice(0, NUMBER_READING_LIMITS.phrases).join(", ")}.`);
  if (note) parts.push(note);
  return parts.join(" ").slice(0, NUMBER_READING_LIMITS.factChars);
}

// The short reading gets phrases of the plain value only, when there are two or more: mixed methods made it present another method as the plain one.
const nrShown = (parallels, mode) => {
  if (mode === "deep") return parallels;
  const plain = parallels.filter((p) => !p.includes(" (בשיטת "));
  return (plain.length >= 2 ? plain : parallels).slice(0, NUMBER_READING_REGULAR_PHRASES);
};
const nrFacts = (source, parallels, mode) => buildNumberFacts({ ...source, parallels: nrShown(parallels, mode) });
// Which findings the short reading sees first (zero tokens, ZURIEL 25.12.2026): a phrase the number's own definitions speak about, then a phrase that stands
// in a canonical verse, then the page's order. Only the order changes: nothing is added and nothing is dropped from the request.
export function rankReadingPhrases(parallels, { context = "", verses = [] } = {}) {
  const bare = (s) => String(s || "").replace(/[\u0591-\u05C7]/g, "").replace(/\u05BE/g, " ");
  const known = ` ${bare(context).replace(/[^\u05D0-\u05EA]+/g, " ")} `, texts = verses.map((v) => ` ${bare(v.text)} `);
  const score = (labelled) => {
    const p = ` ${bare(labelled.replace(/ \(בשיטת [^)]*\)$/, ""))} `;
    if (known.includes(p)) return 2;
    return p.trim().includes(" ") && texts.some((t) => t.includes(p)) ? 1 : 0;
  };
  return [...parallels].map((p, i) => ({ p, i, s: score(p) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.p);
}

// The same facts once the server knows the method of each phrase (fn_number_lookup rows): the plain value first, the rest labelled.
export const numberFactsByMethod = (request, rows, hints) =>
  nrFacts(request.source, rankReadingPhrases(labelPhrases(request.source.parallels, rows), hints), request.mode);
// The phrases the model is actually told about (and the chosen expression): a verse is supplied only for one of these.
export const numberReadingPhrases = (request, rows, hints) => [...request.phrases.filter((p) => !request.source.parallels.includes(p)),
  ...nrShown(rankReadingPhrases(labelPhrases(request.source.parallels, rows), hints), request.mode).map((p) => p.replace(/ \(בשיטת [^)]*\)$/, ""))];

// parse → { legacy:true } (not this contract: the old admin-only shape keeps its path unchanged) | { ok:false, error } | { ok:true, request }
export function parseNumberReadingRequest(body) {
  if (nrPlain(body?.kind) !== NUMBER_READING_KIND) return { legacy: true };
  if (body?.contract !== NUMBER_READING_CONTRACT && !Object.hasOwn(body || {}, "number_request")) return { legacy: true };
  if (body.surface === STRUCTURE_READING_SURFACE) return parseStructureReadingRequest(body, NUMBER_READING_CONTRACT);
  if (body.contract !== NUMBER_READING_CONTRACT) return { ok: false, error: "contract_mismatch" };
  if (!nrExact(body, NR_KEYS, ["visitor_id", "interaction_id"])) return { ok: false, error: "bad_request" };
  if (typeof body.again !== "boolean") return { ok: false, error: "bad_request" };
  if (!NUMBER_READING_MODES.includes(body.mode)) return { ok: false, error: "bad_request" };
  if (body.surface !== NUMBER_READING_SURFACE) return { ok: false, error: "bad_request" };
  if (typeof body.subject !== "string" || body.subject.length > 120) return { ok: false, error: "bad_request" };
  for (const id of [body.visitor_id, body.interaction_id]) if (id != null && (typeof id !== "string" || id.length > 80)) return { ok: false, error: "bad_request" };
  const raw = body.number_request;
  if (!nrExact(raw, NR_REQUEST_KEYS, ["expression", "crossings"])) return { ok: false, error: "bad_request" };
  const L = NUMBER_READING_LIMITS;
  if (!nrSafeInt(raw.root, L.maxRoot) || raw.root < 1) return { ok: false, error: "bad_number" };
  let expression = "";
  if (raw.expression != null && raw.expression !== "") {
    if (!nrPhrase(raw.expression, L.textChars)) return { ok: false, error: "bad_expression" };
    expression = raw.expression.trim();
  }
  if (!Array.isArray(raw.methods) || raw.methods.length < 1 || raw.methods.length > L.methods) return { ok: false, error: "bad_methods" };
  const methods = [];
  for (const m of raw.methods) {
    if (!nrExact(m, ["key", "value"]) || typeof m.key !== "string" || m.key.trim().length > L.keyChars || !NUMBER_METHOD_KEY.test(m.key.trim()) || !nrSafeInt(m.value, L.maxValue)) return { ok: false, error: "bad_methods" };
    methods.push({ key: m.key.trim(), value: m.value });
  }
  const list = (value, max) => {
    if (value == null) return [];
    if (!Array.isArray(value) || value.length > max) return null;
    const seen = new Set(), out = [];
    for (const item of value) {
      if (!nrPhrase(item, L.textChars)) return null;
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
  const source = Object.freeze({ subject, methods, parallels, note });
  return { ok: true, request: Object.freeze({ subject, root: raw.root, facts: nrFacts(source, parallels, body.mode), again: body.again, mode: body.mode, source,
    phrases: Object.freeze([...(expression && !/^\d+$/.test(expression) ? [expression] : []), ...parallels]) }) };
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

// ── Answer quality (ZURIEL 24.12.2026, live acceptance) ───────────────────────────────────────────────────────────────────────────────────────────
// Three things the first live answers got wrong: a phrase count frozen inside an old definition ("46 ביטויים"), definitions of other numbers sent with every
// number, and text the reader should not see (raw "##" headings, a letter of another alphabet inside a Hebrew word, "אתה משיח"). The rules below are pure.

// A number reading has its own instructions (25.12.2026). The site's general ones speak of an engine and of what was supplied, and the model repeated both to
// the reader. Nothing sent to the model names a part of the system.
export const NUMBER_READING_BASE = "אתה פרשן עברי באתר גימטריה ותורה, וכותב לקורא על מספר אחד ועל הביטויים ששווים לו.\n" +
  "חוקי ברזל:\n" +
  "1. אל תחשב גימטריה בעצמך, ואל תוסיף מספר, ביטוי, מקור או פסוק שלא כתובים בבקשה.\n" +
  "2. שוויון הערך הוא עובדה; המשמעות היא פירוש. אמור פעם אחת בלבד בכל הקריאה שהפירוש הוא רמז.\n" +
  "3. בלי נבואות, תאריכים עתידיים או טענות על אנשים חיים.\n" +
  "4. אם אין קשר אמיתי בין הביטויים, אמור זאת ביושר.\n" +
  "5. אל תספר מה אמרו חז״ל, המסורת או חוקרים אם זה לא כתוב בבקשה. על פסוק אמור רק מה שלשונו אומרת.\n" +
  "6. ביטוי שכתוב לידו (בשיטת …) שווה למספר רק בשיטה ההיא: כשאתה מזכיר אותו, אמור באיזו שיטה.\n" +
  "7. החשבון ולשון הפסוק הם עובדה. מה שמסומן ברקע כפרשנות או כקשר מחקרי מוצע איננו עובדה: אם אתה מביא אותו, אמור באותו משפט שזו פרשנות או הצעה.\n" +
  "8. ביטוי הוא צירוף מילים ששווה למספר, גם כשהוא נשמע כקביעה על אדם, על אירוע או על הבטחה: מזכירים אותו כביטוי, לא מאשרים את תוכנו ולא מתארים אדם שנזכר בו.";

// Added to the system prompt of a number reading only.
export const NUMBER_READING_STYLE = "\n\nסגנון חובה לניתוח מספר:\n" +
  "1. עברית תקנית, חמה ומדויקת. בלי מילים מומצאות ובלי אות משפה אחרת.\n" +
  "2. פסקאות רגילות בלבד, בלי כותרות ותבליטים.\n" +
  "3. המשפט הראשון אומר את המספר, ואת הביטוי שנבחר אם נבחר כזה. ״רגיל״, ״מילוי״ וכדומה הם שמות של שיטות חישוב, לא ביטויים.\n" +
  "4. הקורא לא רואה את הבקשה: הצג כל מילה או רעיון במלואם לפני שאתה נשען עליהם.\n" +
  "5. אל תייחס לקורא תכונה, תפקיד, ייעוד או עתיד.\n" +
  "6. אל תכתוב על הנחיות, נתונים שקיבלת, מנוע, מאגר, סדר עבודה או מי כתב הגדרה.\n" +
  "7. אל תזכיר כמות ביטויים אחרת מזו שנכתבה, ואל תבסס מסקנה מרכזית על אתבש לבדו.\n" +
  "8. מספר של כמה ספרות הוא ״המספר״, לא ״הספרה״. קרא שוב ותקן כתיב, מין ומספר.";

// The regular reading is short and focused; the deep reading keeps the style alone.
export const NUMBER_READING_SHORT = "\n9. שלוש פסקאות קצרות בלבד, כ־150 עד 200 מילים. בחר את שני החיבורים החזקים ואל תעבור על כל הרשימה.\n" +
  "10. פסוק מצטטים רק בסימן שלו. מספרים בספרות ורק כפי שנכתבו בבקשה, לא במילים.\n" +
  "11. חיבור חלש פשוט משמיטים; אין צורך להודיע שאין קשר.";
export const numberReadingStyle = (request) => NUMBER_READING_STYLE + (numberReadingIsDeep(request) ? "" : NUMBER_READING_SHORT);

export const NUMBER_READING_HINT = "מספר אחד: הביטויים ששווים לו ומה עשוי לחבר ביניהם. רמז משלים חם, לא נבואה.";
// The same facts as the number page builds (they stay the source for the number guard), worded for the model without system terms.
export const readerFacts = (facts) => {
  let text = String(facts ?? "");
  // With no chosen expression there is no "main phrase": the short model took the method name, or the number itself, for one (tested 25.12.2026).
  const number = /הנושא: "(\d+)"\./.exec(text)?.[1];
  if (number) text = text.replace(`הנושא: "${number}".`, `הנושא: המספר ${number}, בלי ביטוי נבחר.`)
    .replace(`ערכי המנוע (מאומתים, אל תחשב מחדש): רגיל=${number}.`, "").replace("מקבילות באותו ערך (עובדה):", "ביטויים ששווים למספר הזה:").replace(/ {2,}/g, " ");
  return text.replace("ערכי המנוע (מאומתים, אל תחשב מחדש):", "ערך לפי שיטה (מאומת):").replace("מקבילות באותו ערך (עובדה):", "ביטויים נוספים באותו ערך:");
};

const nrHasNumber = (text, root) => new RegExp(`(?<![\\d.,])${root}(?![\\d]|[.,]\\d)`).test(String(text ?? ""));
// "במאגר 46 ביטויים מאומתים בערך 358." — a count written into a text on one day is not today's count.
const NR_FROZEN_COUNT = /[^.!?\n]*\d+\s+ביטויים[^.!?\n]*[.!?]?/gu;

// The owner's name is never public text (ZURIEL 24.12.2026; System Voice Law, 25.12.2026). The definitions are research notes written for the team, so the
// copy sent to the model loses the author tag, the notes addressed to the writer and the name itself. isOwnerName also knows the full name.
const NR_OWNER = /צוריאל|zuriel/iu;
export function readerCanonText(value) {
  return String(value ?? "").split("\n").filter((line) => !/^\s*כלל[- ]הצגה/.test(line)).join("\n")
    .replace(/\s*\(\s*(?:צוריאל[^)]*|מאומת במנוע)\)/gu, "")
    .replace(/(^|\s)(?:במנוע|בְּמנוע|במאגר)(?![\u05D0-\u05EA])/gu, "")
    .replace(/(הגדרת|פרשנות|פירוש|שיטת)\s+צוריאל(\s+[\u05D0-\u05EA]+)?/gu, (m, kind, next) => kind + (next && !isOwnerName(`צוריאל${next}`) ? next : ""))
    .replace(/צוריאל(\s+[\u05D0-\u05EA]+)?/gu, (m, next) => "המערכת" + (next && !isOwnerName(m) ? next : ""))
    .replace(/^\s*הגדרת\s*—\s*/u, "הגדרה: ").replace(/^\s*פרשנות\s*—\s*/u, "פרשנות: ");
}
const NR_OTHER_ALPHABET = /(?![\p{Script=Hebrew}])\p{L}/u;

// The knowledge-treasury context of ONE number: only definitions that speak about this number, without counts frozen in their text, the graph nodes
// as they are, and the live count the number page itself shows (verified and published, regular method). null count → no sentence about a count.
// The context call cuts a definition at 300 characters, often inside a word: only whole sentences go to the model (25.12.2026).
const NR_CANON_CUT = 300;
const nrWholeSentences = (raw) => (String(raw ?? "").length < NR_CANON_CUT ? String(raw ?? "") : String(raw).slice(0, Math.max(String(raw).lastIndexOf("\n"), String(raw).lastIndexOf(". ") + 1, 0))).trim();
// A note reaches only the numbers it declares it is about ("value:45,111 · …"). One that declares a context without a value is an internal work note.
// A note read without its context (the context call) must at least name the number.
const nrNoteAbout = (d, root) => {
  if (d?.context === undefined) return nrHasNumber(d?.content, root);
  const declared = /value:\s*(\d+(?:\s*,\s*\d+)*)/.exec(String(d.context ?? ""))?.[1];
  return !!declared && declared.split(",").some((n) => Number(n) === Number(root));
};
// The shared context call is a service-role read. It returns research statements that are only candidates for publication, the newest
// notes whatever they are about, and data about people: none of it carries a permission for this reader. Only the system's rules, its
// service list, convergence counts and graph labels leave this function, before any prompt is built (review b47086df, 2.1.2027).
export function readerContext(ctx) {
  if (!ctx || typeof ctx !== "object") return null;
  const { capabilities, convergences, graph } = ctx.canonical || {};
  return { rules: ctx.rules, context_version: ctx.context_version, canonical: { capabilities, convergences, graph } };
}
// The shared context call hands every question the five newest notes, whatever it asks about. A conversation gets only the
// notes declared for a number that was asked; with no asked number, none.
export function contextWithAskedNotes(ctx, notes, values) {
  const definitions = (Array.isArray(notes) ? notes : []).filter((d) => values.some((v) => nrNoteAbout(d, v))).slice(0, 5)
    .map((d) => ({ content: String(d.content ?? "").slice(0, 300) }));
  return { ...ctx, canonical: { ...(ctx?.canonical || {}), definitions } };
}
// The lanes a reader is told apart, under the names the revelation axis uses (verified gematria · interpretation · proposed research link); what may be
// called a fact is truth_axes_foundation_law: an engine equality and the words of a verse. A claim is never a fact because its sum is right.
const NR_LANE_LABEL = /^[•*-]?\s*(עובדה|פירוש|פרשנות|רמז)\s*(?:\([^)]*\))?\s*:\s*/u;
export function numberNoteLanes(text) {
  const sum = [], read = [];
  let lane = null;
  for (const raw of String(text ?? "").split("\n")) {
    let line = raw.replace(/\s*\([^()]*[A-Za-z][^()]*\)/g, "").trim();
    const label = NR_LANE_LABEL.exec(line);
    if (label) { lane = label[1] === "עובדה" ? sum : read; line = line.slice(label[0].length); }
    else if (lane === null) { lane = /^(?:פרשנות|פירוש|רמז)/u.test(line) ? read : sum; line = line.replace(/^(?:הגדרה|פרשנות|פירוש|רמז)\s*[:—]\s*/u, ""); }
    line = line.replace(/^[•*-]\s*/u, "").trim();
    if (line.length > 2) lane.push(line);
  }
  return { sum, read };
}

export function numberContextFacts(ctx, root, publishedCount) {
  const c = ctx?.canonical || {}, parts = [], rows = (v) => (Array.isArray(v) ? v : []);
  const readable = (t) => readerCanonText(t).trim();
  if (Number.isSafeInteger(publishedCount) && publishedCount >= 0) {
    parts.push(publishedCount ? `כמה ביטויים שווים למספר: ${publishedCount} ביטויים שערכם הרגיל ${root}.` : `עדיין לא פורסם ביטוי שערכו הרגיל ${root}.`);
  }
  const lanes = { sum: [], read: [], link: [] };
  for (const note of rows(c.definitions).filter((d) => nrNoteAbout(d, root))) {
    const { sum, read } = numberNoteLanes(readable(nrWholeSentences(note.content).replace(NR_FROZEN_COUNT, "")));
    lanes.sum.push(...sum); lanes.read.push(...read);
  }
  // A label in another alphabet is left out: the model copies what it is given, and the reading is Hebrew only.
  const graph = rows(c.graph).map((g) => readable(g?.label)).filter((t) => t && t !== String(root) && !NR_OTHER_ALPHABET.test(t));
  lanes.link.push(...graph);
  for (const [key, title] of [["sum", "גימטריה מאומתת (שוויון ערכים בלבד):"], ["read", "פרשנות (משמעות שניתנה לדברים, לא עובדה):"], ["link", "קשר מחקרי מוצע (הצעה, לא הוכחה):"]]) {
    if (lanes[key].length) parts.push(title + "\n" + lanes[key].map((t) => "• " + t).join("\n"));
  }
  if (!parts.length) return "";
  return ("\n\nרקע לכותב, הקורא לא רואה אותו (רעיון שאתה מביא ממנו, הצג אותו במלואו):\n" + parts.join("\n")).slice(0, 1400);
}

const NR_WORD = /[\p{L}\p{M}]+/gu;
const NR_ABOUT_READER = /(?:^|[\s"״(])(?:אתה|אתם|אתן|הינך|הנך)\s+(?:ה?משיח|ה?גואל|ה?נביא|ה?נבחר)/u;
// A word is foreign when it carries a letter that is not Hebrew and the word was not supplied to the model as it is (a language bridge such as "Messiah" was).
function nrForeign(sentence, supplied) {
  return (sentence.match(NR_WORD) || []).some((w) => /[^\p{Script=Hebrew}\p{M}]/u.test(w) && !(supplied.has(w)));
}
// Words that only make sense inside the system: what the model was handed, and working rules that are not for the reader.
const NR_INSIDE = /(?<![\u05D0-\u05EA])[והש]{0,3}סופ(?:ק|קה|קו|קים|קות)(?![\u05D0-\u05EA])|ההנחיות|כלי סדר עבודה|עדיפות(?: ה)?מחקר|מטטרון|כלל[- ]הצגה|חישוב מחדש|ספירת המאגר|(?<![\u05D0-\u05EA])[ומשהבלכ]{0,3}מנוע(?![\u05D0-\u05EA])/u;
// A sentence that opens this way leans on the one before it.
const NR_POINTS_BACK = /^(?:זה|זו|זהו|זוהי|הוא|היא|הם|הן|אלה|אלו|חלקם|מתוכם|שניהם|כך)(?![\u05D0-\u05EA])|^בעוד ש/u;
const NR_LEANS = /^(?:ו?לכן|על כן|לפיכך|משום כך|מכאן ש|אם כך|כלומר|באותו|באותה|באותם)(?![\u05D0-\u05EA])/u;
// Two slips the live answers made that need no model to repair: "ו-חוזה" for "וחוזה", and "הספרה 26" for a number of several digits.
const nrPolish = (line) => line.replace(/(^|\s)([והבלמשכ])-(?=[\u05D0-\u05EA])/gu, "$1$2")
  .replace(/(^|\s)([ובלמש]?)הספרה (\d{2,})( היא)?/gu, (m, gap, prefix, digits, was) => `${gap}${prefix}המספר ${digits}${was ? " הוא" : ""}`);
// What the reader sees: plain paragraphs. Heading lines and design marks are removed, and a sentence that breaks a rule is dropped whole. There is no second
// model call (ZURIEL 25.12.2026): when less than half of the text is left the answer is not good enough (null) and no unit is spent.
export function filterNumberReading(value, { supplied = "", blocked = () => false, verses = [], context = "" } = {}) {
  const known = `${supplied}\n${context}`;
  const words = new Set(String(supplied).match(NR_WORD) || []);
  const askedForOwner = NR_OWNER.test(supplied); // a reader may ask about the name itself
  let all = 0, kept = 0, opening = null, shown = false; // shown: a supplied verse already stands above the sentence
  const cited = verses.some((v) => String(value ?? "").includes(`{${v.mark}}`));
  const rest = String(value ?? "").replace(/\r/g, "").split("\n");
  const lines = rest.map((raw, at) => {
    const line = raw.trim();
    if (!line || /^#{1,6}\s/.test(line) || /^(?:[-*_]\s*){3,}$/.test(line) || /^\*\*[^*]{1,80}\*\*:?$/.test(line)) return "";
    const plain = nrPolish(line.replace(/^>\s+/, "").replace(/^[-*•]\s+/, "").replace(/\*\*|__|`/g, "").replace(/(^|\s)\*(\S[^*]*)\*/g, "$1$2"));
    const sentences = [];
    let dropped = false, broken = false;
    const parts = plain.split(/(?<=[.!?׃])\s+/u);
    for (const [at_, s] of parts.entries()) {
      // A lead-in that ends with a colon right before a supplied verse: the reader sees the exact words right after it.
      const intro = at_ === parts.length - 1 && /:\s*$/.test(s) && verses.some((v) => rest.slice(at + 1).join("\n").trimStart().startsWith(`{${v.mark}}`));
      const good = !nrForeign(s, words) && !NR_ABOUT_READER.test(s) && !NR_INSIDE.test(s) && (askedForOwner || !NR_OWNER.test(s)) && !blocked(s) && !unsupportedSourceClaim(s, verses, known, cited, intro, shown) && !computedSumClaim(s, known);
      all += s.length;
      // The sentence it leaned on is gone: the whole paragraph would read broken, so it goes.
      if (good && dropped && NR_LEANS.test(s)) broken = true;
      if (opening === null && s) opening = good;
      dropped = !good;
      if (good) sentences.push(s);
      if (good && verses.some((v) => s.includes(`{${v.mark}}`))) shown = true;
    }
    if (broken) return "";
    const out = sentences.join(" ").trim();
    kept += sentences.reduce((n, s) => n + s.length, 0);
    return out;
  });
  const text = insertVerses(lines.join("\n").replace(/\n{3,}/g, "\n\n").trim(), verses);
  return { text, all, kept: opening === false && (NR_POINTS_BACK.test(text) || NR_LEANS.test(text)) ? 0 : kept };
}
export function cleanNumberReading(value, rules) {
  const { text, all, kept } = filterNumberReading(value, rules);
  return !kept || kept * 2 < all ? null : text;
}

// Canonical material of one number reading: two bounded reads through the caller's `read` (null = failed read). A failed read leaves the facts
// as they came and no verse (the model is told to quote none).
export async function numberMaterial(request, read, context = "") {
  const lookup = await read("rpc/fn_number_lookup?select=phrase,method", { method: "POST", body: JSON.stringify({ p_value: request.root, p_limit: 200 }) });
  // Verses are looked up for every phrase of the request, so that the ones standing in a verse can be chosen; then only the shown ones are quoted.
  const filter = versesWhere(numberReadingPhrases({ ...request, mode: "deep" }, lookup), request.root);
  const rows = filter ? await read(`tanach_verses?select=book,chapter,verse,text,ragil&or=${encodeURIComponent(filter)}&limit=200`) : null;
  const hints = { context, verses: Array.isArray(rows) ? rows : [] };
  const phrases = numberReadingPhrases(request, lookup, hints);
  return {
    facts: numberFactsByMethod(request, lookup, hints),
    verses: pickVerses(rows, { phrases, root: request.root, max: numberReadingIsDeep(request) ? 5 : 3, maxChars: numberReadingIsDeep(request) ? 800 : 420,
      // A verse that only happens to sum to the number carries no tie the short reading can explain; it stays for the deep one.
      wholeValue: numberReadingIsDeep(request) }),
  };
}
