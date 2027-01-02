// Raziel semantic intent gate v1.
//
// A future bounded classifier may help interpret natural language that deterministic parsing did
// not resolve. Its output is never authority and never selects a provider, RPC or capability. This
// pure gate admits only a stable conversational action plus at most two subject candidates whose
// evidence is present verbatim in the current question. The existing Identity Resolver and
// Research Plan remain the only owners downstream.

import {
  RESEARCH_IDENTITY_CONFIDENCE,
  RESEARCH_IDENTITY_SOURCE,
} from "./researchIdentityResolver.js";

export const RAZIEL_SEMANTIC_INTENT_VERSION = "raziel-semantic-intent-v1";
export const RAZIEL_CONVERSATIONAL_ACT_VERSION = "raziel-conversational-act-v1";
export const RAZIEL_DETERMINISTIC_GUIDANCE_VERSION = "raziel-deterministic-guidance-v1";
export const RAZIEL_CANONICAL_REQUEST_VERSION = "raziel-canonical-request-v1";

const ACTIONS = new Set(["understand", "research", "connect", "continue"]);
const TYPES = new Set(["number", "phrase", "word", "name", "topic"]);
const TOP_LEVEL_KEYS = new Set(["version", "status", "action", "confidence", "ambiguous", "candidates", "reason", "text_computation_requested"]);
const CANDIDATE_KEYS = new Set(["type", "value", "label", "evidence_text", "role"]);
const FORBIDDEN_AUTHORITY_KEYS = new Set([
  "access", "authorization", "capabilities", "capability", "provider", "rpc", "tool", "tools",
  "provenance", "metadata", "id", "ref", "identity_key", "source",
]);

const clean = (value, limit = 180) => value == null
  ? ""
  : String(value).normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, limit);

const grammarText = (value) => clean(value, 500)
  // A leading list ordinal is presentation, not a second research subject.
  .replace(/^\d{1,2}[.)]\s+/u, "")
  .replace(/[־–—-]/gu, " ")
  .replace(/[?؟!.]+$/gu, "")
  .replace(/\s+/gu, " ")
  .trim();

// Exact current-surface language shared by the browser resolver and the server admission gate.
// This is intentionally a whole-turn grammar, not a keyword scan: it may bind only an identity
// that is already present in the bounded surface descriptor and never invents a subject.
export function isRazielCurrentSurfaceQuestion(question) {
  const q = grammarText(question);
  return /^(?:מה\s+(?:אני\s+)?רואה\s+כאן|מה\s+רואים\s+כאן|מה\s+מוצג\s+כאן|(?:תסביר|הסבר|תסבירי|הסבירי)(?:\s+לי)?\s+מה\s+(?:אני\s+)?רואה\s+כאן)$/u.test(q);
}

const NUMERIC_CONTEXT_LABELS = [
  "שנת", "שנה", "עמוד", "דף", "פרק", "פסוק", "מקור", "מקורות",
  "שאלה", "שאלות", "תוצאה", "תוצאות", "קשר", "קשרים", "הצלבה", "הצלבות",
  "פעמים", "כמות",
];

function escapePattern(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// The public product calls the locked internal method key "קדמי" by the display label
// "משולש". Natural combinations such as "הקדמי משולש" are therefore one method lens, not two
// methods and never the separate "משולש מילה" formula.
export function normalizeRazielRequestedMethod(value) {
  const method = clean(value, 60)
    .replace(/^שיטת\s+/u, "")
    .replace(/["'״׳`]/gu, "")
    .replace(/\s*\+\s*/gu, "+")
    .replace(/\s+/gu, " ")
    .trim();
  const comparable = method
    .replace(/^ה/u, "")
    .replace(/[·:]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  if (/^(?:קדמי\s+)?משולש(?:\s+קדמי)?$/u.test(comparable)) return "קדמי";
  // A definite article is presentation grammar, except in the canonical family "הכפלה" where
  // the initial ה is part of the method's actual name. "ההכפלה" still loses only its article.
  if (method.startsWith("ההכפלה")) return method.slice(1);
  return method.startsWith("הכפלה") ? method : method.replace(/^ה/u, "");
}

const canonicalRequestedMethod = normalizeRazielRequestedMethod;

// Deterministic conversation control for short, whole-turn acknowledgements. This is intentionally
// narrower than sentiment/small-talk classification: it never consumes a mixed request and never
// calls a model. The temporary conversation keeps its prior research identities, while ai-analyze
// can answer the social turn without inventing evidence or spending an AI call.
export function resolveRazielConversationalAct(message) {
  const q = grammarText(message)
    .replace(/[,،;:]+$/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
  if (!q || q.length > 40) return null;
  const acknowledgement = /^(?:תודה(?: רבה| לך| רזיאל)?|יפה(?: מאוד| מאד)?|יופי|מעולה|מצוין|מצויין|נהדר|נפלא|אחלה|סבבה|הבנתי)$/u.test(q);
  return acknowledgement
    ? Object.freeze({ version: RAZIEL_CONVERSATIONAL_ACT_VERSION, act: "acknowledgement" })
    : null;
}

// Whole-turn input assistance belongs before planning and model selection. It never resolves a
// missing subject from profile/history: a person who says "my name" is asked for the exact text,
// while an open capability question receives a stable research menu instead of invented findings.
export function resolveRazielDeterministicGuidance(message) {
  const q = grammarText(message)
    .replace(/[,،;:]+$/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
  if (!q || q.length > 100) return null;

  if (/^(?:(?:תחשב|חשב|חשבי|תחשבי)(?:\s+לי)?(?:\s+את)?\s+)(?:השם\s+שלי|שמי)$/u.test(q)) {
    return Object.freeze({
      version: RAZIEL_DETERMINISTIC_GUIDANCE_VERSION,
      kind: "missing_name_expression",
    });
  }

  if (/^(?:מה|איזה\s+דברים)\s+אתה\s+יכול\s+(?:ללמד\s+אותי|לעשות|לחקור)(?:\s+איתי)?$/u.test(q)) {
    return Object.freeze({
      version: RAZIEL_DETERMINISTIC_GUIDANCE_VERSION,
      kind: "research_menu",
    });
  }
  // A question about a subject ("מה זה גימטריה?", "איך מחשבים?") is for the brain to answer, not a
  // calculation that is missing its expression.
  if (/^(?:מה|איך|כיצד|למה|מדוע|האם|מי|ספר|ספרי|תספר)(?:\s|$)|(?:^|\s)(?:להסביר|לספר|ללמד|הסבר|תסביר|תסבירי)(?:\s|$)/u.test(q)) return null;
  const canonicalRequest = resolveRazielCanonicalRequest(q);
  if (canonicalRequest.status === "clarify") {
    return Object.freeze({
      version: RAZIEL_DETERMINISTIC_GUIDANCE_VERSION,
      kind: "routing_clarification",
      reason: canonicalRequest.reason,
    });
  }
  return null;
}

// ── Turn understanding shared by the temporary browser session and the server ─────────────────
// Words that point at something and never name it. "זה", "אותו", "המספר הזה" are resolved to the
// subject they point at; they are never calculated, searched or sent to an engine as text.
const POINTER_WORDS = new Set([
  "זה", "זאת", "זו", "אותו", "אותה", "אותם", "אותן", "שלו", "שלה", "שלהם", "שלהן", "עליו", "עליה",
  "עליהם", "עליהן", "בו", "בהם", "בהן", "ממנו", "ממנה", "אליו", "אליה", "אליהם", "איתו", "איתה",
  "איתם", "לזה", "בזה", "מזה", "כזה", "כאן", "פה", "כמוהו", "כמוה", "אצלו", "ביניהם", "ביניהן",
  "שניהם", "שתיהן", "שנינו",
]);
const PLURAL_POINTER = /(?:^|\s)ו?ש?(?:ביניהם|ביניהן|שניהם|שתיהן|שנינו)(?:\s|$)/u;
// A third-person pronoun as the sentence subject ("מתי הוא נחרב?"), and "to him / to her".
const SUBJECT_PRONOUN = /^[וש]?(?:הוא|היא)$/u;
const POINTING_ADJECTIVE = /^(?:הזה|הזאת|הזו|האלה|האלו|ההוא|ההיא)$/u;
const POINTABLE_NOUN = /^ה(?:מספר|דף|עמוד|פוסט|מאמר|פסוק|פרק|ביטוי|מילה|שם|נושא|ממצא|חיבור|קשר|מופע|צופן)$/u;

// Words that carry no subject of their own. A turn made only of these is about the previous one.
const FUNCTION_WORDS = new Set([
  "מה", "מהו", "מהי", "למה", "מדוע", "איך", "כיצד", "האם", "כמה", "איפה", "היכן", "מתי", "מי", "עוד",
  "קצת", "יותר", "לי", "לנו", "את", "על", "לגבי", "של", "עם", "אפשר", "תוכל", "תוכלי", "יש", "אין",
  "בבקשה", "נא", "תן", "תני", "תביא", "תביאי", "הבא", "ספר", "ספרי", "תספר", "תספרי", "הסבר", "הסבירי",
  "תסביר", "תסבירי", "להסביר", "תעמיק", "תעמיקי", "העמק", "להעמיק", "תרחיב", "תרחיבי", "הרחב",
  "להרחיב", "תפרט", "פרט", "תמשיך", "תמשיכי", "המשך", "להמשיך", "הלאה", "אז", "כן", "אבל", "גם",
  "רק", "ממש", "באמת", "בדיוק", "מקור", "מקורות", "המקור", "דוגמה", "דוגמא", "דוגמאות", "משמעות",
  "המשמעות", "משמעותו", "משמעותה", "פירוש", "הפירוש", "קשר", "הקשר", "קשרים", "הצלבות", "ממצאים",
  "הממצאים", "אומר", "אומרת", "קשור", "קשורה", "כתוב", "מופיע", "אתה", "לעומק", "הוא", "היא", "הם",
  "הן", "חשוב", "מיוחד", "המיוחד", "כך", "ככה", "טוב", "אילו", "איזה", "דבר", "עוד", "תראה", "הראה",
  "לבדוק", "תבדוק", "בדוק", "לחקור", "תחקור", "חקור", "להשוות", "יודע", "ידוע", "אומרים", "זאת",
  "יוצא", "יוצאת", "יוצאים", "שווה", "עצמו", "עצמה",
]);

const turnTokens = (value) => grammarText(value).replace(/[,،;:"'״׳()]/gu, " ").split(/\s+/u).filter(Boolean);
const bare = (token) => (POINTER_WORDS.has(token) || FUNCTION_WORDS.has(token) ? token : token.replace(/^[וש]/u, ""));

export function razielNamesNothing(value) {
  const tokens = turnTokens(value);
  if (!tokens.length) return true;
  if (tokens.length <= 3 && POINTING_ADJECTIVE.test(tokens[tokens.length - 1])) return true;
  return tokens.map(bare).every((token) => POINTER_WORDS.has(token) || FUNCTION_WORDS.has(token));
}

// "זה" is the copula in "מה זה 358" and a pointer in "את זה" / "מה זה?".
function pointsBack(tokens) {
  return tokens.some((raw, index) => {
    const token = bare(raw);
    if (POINTING_ADJECTIVE.test(token) || raw === "שזה" || raw === "שזאת") return true;
    if (token === "זה" || token === "זאת" || token === "זו") {
      // After "מה / כמה / מי" it is the copula ("מה זה X", "כמה זה X"), unless what follows is said about it.
      const previous = bare(tokens[index - 1] || "");
      // Between two content words it is the copula ("תיקון הכללי זה אותו עניין").
      if (index === 0 || index === tokens.length - 1) return !/^(?:מה|כמה|מי)$/u.test(previous);
      if (/^(?:את|על|לגבי|עם|של|איך|למה|מדוע|האם)$/u.test(previous)) return true;
      if (!/^(?:מה|כמה|מי)$/u.test(previous)) return FUNCTION_WORDS.has(previous);
      return /^(?:קשור|קשורה|אומר|אומרת|מראה|מלמד|משנה)$/u.test(tokens[index + 1] || "");
    }
    // "אותו עניין", "אותו מספר" mean "the same", not "it".
    if (/^(?:אותו|אותה)$/u.test(token) && /^(?:עניין|דבר|מספר|שם|ערך|פסוק)$/u.test(tokens[index + 1] || "")) return false;
    return POINTER_WORDS.has(token);
  });
}

const subjectOf = (label) => (/^\d{1,6}$/u.test(label) && Number(label) >= 1
  ? Object.freeze({ type: "number", value: Number(label), label })
  : Object.freeze({ type: "phrase", label }));

const TOPIC_SLOTS = [
  /^(?:מה\s+(?:זה|זאת)|מהו|מהי)\s+(.+)$/u,
  /^(?:מה\s+)?(?:ה?משמעות|ה?פירוש|ה?סוד)\s+(?:של\s+)?(.+)$/u,
  /^מה\s+(?:ה?משמעות|ה?פירוש|ה?סוד)\s+(?:של\s+)?(.+)$/u,
  /^(?:ספר|ספרי|תספר|תספרי)(?:\s+לי)?(?:\s+עוד)?\s+על\s+(.+)$/u,
  /^מי\s+(?:(?:זה|זו|היה|הייתה|הוא|היא)\s+)?(.+)$/u,
  /^(?:תסביר|הסבר|תסבירי|הסבירי)(?:\s+לי)?(?:\s+(?:את|על))?\s+(.+)$/u,
  /^כמה\s+(?:זה|שווה)\s+(.+)$/u,
  // Structure rather than phrasing: the words after "על / לגבי / עם / של / את" at the end of a clause.
  /(?:^|\s)ו?(?:על|לגבי|עם|של)\s+(\S+(?:\s\S+){0,2})$/u,
  /(?:^|\s)את\s+(\S+(?:\s\S+){0,2})$/u,
];
// Words that stand for "the thing" and do not name it.
const GENERIC_NOUN = /^ו?ה?(?:מספר|שם|מילה|ביטוי|פסוק|פרק|דף|עמוד|פוסט|מאמר|נושא|אות|תשובה|שאלה|כתב|שיטה|בעלי|אשתי|בני|בתי)$/u;
const SPEAKER_WORD = /^(?:שלי|שלך|שלנו|שלכם|אצלי|אצלכם|לי|לנו)$/u;
const METHOD_LENS = /^ב?(?:שיטת|מסתתר|קדמי|משולש|גדול|קטן|סידורי|מילוי)(?:\s|$)/u;
// About the screen or about keeping something, not about a subject.
const INTERFACE_TURN = /(?:^|\s)(?:לשמור|שומר|שומרת|שומרים|נשמור|שמור|לשתף|משתפים|להדפיס|להעתיק|הכתב|להגדיל|באזור האישי)(?:\s|$)/u;
// The person leaves the subject.
const LEAVE_TURN = /^ו?(?:עזוב|עזבי|תעזוב|תעזבי|נעזוב|עזבו|נעבור|בוא נעבור)(?:\s|$)/u;
const NUMBER_UNIT = /^(?:שנה|שנים|ימים|יום|שעות|דקות|פעמים|אחוז|אחוזים|שקל|שקלים|אגורות|₪|%)/u;
const QUESTION_WORD = /^ו?(?:מה|כמה|למה|מדוע|איך|כיצד|האם|מי|איפה|היכן|מתי|אם)$/u;
// Where the name ends and what is said about it begins.
const NAME_END = /\s+(?:בגימטרי[הא]|בתורה|בתנ.?ך|בתנך|מבחינת|בשיטת|בכל|אצלכם|באתר|וכו)(?:\s.*)?$/u;

function topicLabel(value) {
  const label = clean(String(value || "").replace(NAME_END, "").replace(/^ו?(?:המספר|מספר)\s+(?=\d)/u, ""), 80);
  if (!label || razielNamesNothing(label)) return null;
  const words = label.split(" ");
  if (words.length > 5 || QUESTION_WORD.test(words[0]) || (words.length === 1 && GENERIC_NOUN.test(words[0]))) return null;
  if (words.some((word) => POINTER_WORDS.has(word) || POINTING_ADJECTIVE.test(word) || SPEAKER_WORD.test(word))) return null;
  if (METHOD_LENS.test(label) || GENERIC_NOUN.test(words[0]) && words.length <= 2 && SPEAKER_WORD.test(words[1] || "")) return null;
  return label;
}

// The subjects a person explicitly named in one whole turn. Used only to remember what the
// conversation is about; it never calculates and never claims that a subject is known to the site.
export function razielTopicSubjects(text) {
  const q = grammarText(text).replace(/\s+·\s+.*$/u, "");
  if (!q || q.length > 200) return Object.freeze([]);
  const request = resolveRazielCanonicalRequest(q);
  if (request.status === "resolved" && request.subjects.length) {
    const labels = request.subjects.map((subject) => topicLabel(subject.value ?? subject.label)).filter(Boolean);
    if (labels.length) return Object.freeze(labels.map(subjectOf));
  }
  if (/^\d{1,6}$/u.test(q)) return Object.freeze([subjectOf(q)]);
  const clauses = String(text || "").split(/[?!.,;:؟]+\s*/u).map((clause) => grammarText(clause)).filter(Boolean);
  // The latest clause that names something wins: "…, מה זה תיקון?".
  for (let index = clauses.length - 1; index >= 0; index -= 1) {
    const clause = clauses[index].replace(/^(?:אז|טוב|אוקיי+|אגב|רגע|תגיד|תגידי)\s+/u, "");
    // A second part ("…ומה הקשר לנחש") is not part of the name; its own object is a second subject.
    const [head, ...rest] = clause.split(/\s+ו(?=(?:מה|למה|איך|האם)\s)/u);
    const linked = /(?:^|\s)(?:ה?קשר|ה?יחס)\s+(?:ל|עם\s+)(\S+(?:\s\S+)?)$/u.exec(rest.join(" ו"))?.[1];
    for (const slot of TOPIC_SLOTS) {
      const labels = [slot.exec(head)?.[1], linked].map(topicLabel).filter(Boolean);
      if (labels.length) return Object.freeze(labels.map(subjectOf));
    }
    // "ושרה?", "ואהרן אחיו, מה איתו?": a short opening clause that only names.
    const words = clause.split(" ");
    const opening = index === 0 && words.length <= 3 && (clauses.length === 1 || clause.startsWith("ו"));
    if (opening && !words.some((word) => FUNCTION_WORDS.has(word) || FUNCTION_WORDS.has(word.replace(/^ו/u, "")))
      && !resolveRazielConversationalAct(clause)) {
      const label = topicLabel(clause.replace(/^ו/u, ""));
      if (label) return Object.freeze([subjectOf(label)]);
    }
  }
  // A single number that is not a count ("…שכתוב 770 בכל מקום") is what the turn is about.
  const numbers = [...q.matchAll(/(?<![\d.])(\d{1,6})(?![\d.])(?:\s+(\S+))?/gu)];
  if (numbers.length === 1 && !NUMBER_UNIT.test(numbers[0][2] || "")) return Object.freeze([subjectOf(numbers[0][1])]);
  return Object.freeze([]);
}

// Follow-ups that both sides already execute with the carried identity (no rewrite needed).
// A depth request in the person's own words asks for the deep level exactly like the "בדוק לעומק" button.
// "העמק" alone is also "the valley", so it counts only when it opens the sentence.
const DEPTH_ASK = /(?:^|\s)(?:[תנ]?(?:בדוק|בדקי|חקור|חקרי|נתח|נתחי)|ל(?:בדוק|חקור|נתח))(?:\s+[^\s?!.,]+){0,4}?\s+(?:לעומק|בהעמקה|ביסודיות)(?![א-ת])|(?:^|\s)(?:תעמיק|תעמיקי)(?![א-ת])|^(?:בבקשה\s+)?(?:העמק|העמיקי)(?![א-ת])|(?:^|\s)(?:אפשר|תוכל|תוכלי|רוצה|אשמח)\s+להעמיק(?![א-ת])/u;
const DEPTH_DECLINED = /(?:^|\s)(?:אל|בלי|לא)\s+(?:צריך\s+|רוצה\s+)?(?:תעמיק|תעמיקי|להעמיק|תבדוק|לבדוק)/u;

export function isRazielExplicitDepthRequest(question) {
  const text = String(question || "").replace(/[־–—-]/g, " ").replace(/\s+/g, " ").trim();
  return DEPTH_ASK.test(text) && !DEPTH_DECLINED.test(text);
}

const ADMITTED_NUMBER_FOLLOW_UP = [
  /^(?:(?:אתה יכול|את יכולה|אפשר)?\s*(?:לבדוק|לחקור|להעמיק|להשוות)(?:\s+את\s+זה)?|(?:תבדוק|בדוק|תחקור|חקור|תעמיק|העמק)(?:\s+את\s+זה)?)(?:\s+(?:מול|לבין|עם|ל)\s*\d{1,6})?$/u,
  /^(?:ומה|מה)\s+(?:הקשר|ההבדל)\s+(?:ל|עם)\s*\d{1,6}$/u,
  /^(?:מה איתם|מה איתן|ומה איתם|ומה איתן|מה הלאה)$/u,
  /^(?:ו?ב?גימטרי[הא]|(?:בדוק|בדקי|תבדוק|תבדקי)(?:\s+לי)?\s+בגימטרי[הא])$/u,
];
export function isRazielAdmittedNumberFollowUp(question) {
  const q = grammarText(question);
  return ADMITTED_NUMBER_FOLLOW_UP.some((pattern) => pattern.test(q));
}

// Does this turn lean on an earlier subject? Structural: a pointer word, a turn with no content
// word, an opening "ומה עם…", or a method lens alone. A turn that names its own subject does not.
export function razielFollowUpShape(question) {
  const q = grammarText(question);
  if (!q || q.length > 200) return null;
  if (resolveRazielConversationalAct(q) || isRazielCurrentSurfaceQuestion(q)) return null;
  const tokens = turnTokens(q);
  if (!tokens.length || (tokens.length === 1 && /^(?:כן|לא|טוב|אוקיי?|היי|שלום)$/u.test(tokens[0]))) return null;
  if (LEAVE_TURN.test(q) || INTERFACE_TURN.test(q)) return null;
  // "והתקיעה עצמה כמה היא": the turn names what its pronoun refers to.
  if (tokens.some((token, index) => /^עצמ(?:ו|ה|ם|ן)$/u.test(token) && index > 0 && !FUNCTION_WORDS.has(bare(tokens[index - 1])) && !POINTER_WORDS.has(tokens[index - 1]))) return null;
  const own = razielTopicSubjects(q);
  // A number of its own stands alone unless a connection is asked for.
  if (/\d/u.test(q) && own.length && !/(?:קשר|מול|לבין|ההבדל)/u.test(q)) return null;
  // "ואהרן אחיו, מה איתו?": the pointer refers to what the same turn just named.
  const lead = String(question).split(/[,?!.]/u);
  if (lead.length > 1 && lead[1].trim() && razielTopicSubjects(lead[0]).length) return null;
  if (/^ו(?:מה\s+(?:עם|לגבי)|\s*אם)\s+/u.test(q) && !own.some((subject) => subject.type === "number")) return "parallel";
  const pointer = pointsBack(tokens)
    || (!own.length && tokens.some((token, index) => SUBJECT_PRONOUN.test(token) || (index > 0 && /^(?:לו|לה)$/u.test(token))));
  // A long named expression that happens to open with "זה" (a verse) is its own subject.
  if (own.length && (!pointer || own.some((subject) => /^(?:זה|זאת)\s+\S+\s+\S+/u.test(subject.label)))) return null;
  if (pointer) return "pointer";
  if (tokens.map(bare).every((token) => FUNCTION_WORDS.has(token) || POINTER_WORDS.has(token))) return "no_subject";
  if (/^ו(?:ב?שיטת\s+\S+|ב(?:מסתתר|קדמי|משולש|גדול|קטן|סידורי|מילוי))(?:\s+\S+)?$/u.test(q)) return "lens";
  return null;
}

const ROOM_POINTING = /(?:^|\s)(?:ה(?:מספר|דף|עמוד|פוסט|מאמר)\s+הז[הה]|ה(?:מספר|דף|עמוד|פוסט|מאמר)\s+(?:הזאת|הזו)|כאן|פה)(?:\s|$)/u;
export function razielPointsAtRoom(question) {
  return ROOM_POINTING.test(grammarText(question));
}

const PREPOSITION_OF = {
  "שלו": "של ", "שלה": "של ", "שלהם": "של ", "שלהן": "של ",
  "עליו": "על ", "עליה": "על ", "עליהם": "על ", "עליהן": "על ",
  "אותו": "את ", "אותה": "את ", "אותם": "את ", "אותן": "את ",
  "ממנו": "מ־", "ממנה": "מ־", "אליו": "אל ", "אליה": "אל ", "אליהם": "אל ",
  "איתו": "עם ", "איתה": "עם ", "איתם": "עם ", "בו": "ב־", "בהם": "ב־", "בהן": "ב־",
  "לזה": "ל־", "בזה": "ב־", "מזה": "מ־",
};

// The same question with the pointer replaced by what it points at, so each side reads one explicit
// question. The person's own words are kept by the caller for display.
export function razielWithSubject(question, label) {
  const source = String(question || "").replace(/\s+/gu, " ").trim();
  const subject = clean(label, 120);
  if (!source || !subject) return source;
  const lens = /^ו?(ב?שיטת\s+\S+(?:\s+\S+)?|ב(?:מסתתר|קדמי|משולש|גדול|קטן|סידורי|מילוי))[?!.]*$/u.exec(source)?.[1];
  const isNumber = /^\d{1,6}$/u.test(subject);
  if (lens && !isNumber) return `בדוק את ${subject} ${lens.startsWith("ב") ? lens : `ב${lens}`}`;
  const plain = replacePointer(source, subject);
  if (!isNumber) return plain.replaced ? plain.text : `${source} (על ${subject})`;
  // A number has to stay a number the server can re-derive from the question itself.
  for (const text of [plain.text, replacePointer(source, `המספר ${subject}`).text]) {
    if (text !== source && resolveRazielCanonicalRequest(text).kind === "number") return text;
  }
  return `מה לגבי ${subject}? ${plain.replaced ? plain.text : source}`;
}

function replacePointer(source, subject) {
  const words = source.split(" ");
  let replaced = false;
  for (let index = 0; index < words.length && !replaced; index += 1) {
    const [, word = "", tail = ""] = /^(.*?)([?!.,؟]*)$/u.exec(words[index]) || [];
    const conjunction = /^ו/u.test(word) && !POINTER_WORDS.has(word) && POINTER_WORDS.has(word.slice(1)) ? "ו" : "";
    const core = word.slice(conjunction.length);
    const previous = words[index - 1] || "";
    const pronoun = /^([וש]?)(?:הוא|היא)$/u.exec(word);
    if (pronoun) {
      words[index] = `${pronoun[1]}${pronoun[1] && /^\d/u.test(subject) ? "־" : ""}${subject}${tail}`;
      replaced = true;
    } else if (PREPOSITION_OF[core] && words[index + 1] !== "דבר") {
      // The maqaf belongs before digits only: "ל־358", "לאברהם".
      const preposition = /^\d/u.test(subject) ? PREPOSITION_OF[core] : PREPOSITION_OF[core].replace("־", "");
      words[index] = `${conjunction}${preposition}${subject}${tail}`;
      replaced = true;
    } else if (POINTING_ADJECTIVE.test(core) && POINTABLE_NOUN.test(previous)) {
      words[index - 1] = `${previous} ${subject}${tail}`;
      words[index] = "";
      replaced = true;
    } else if (/^(?:זה|זאת|זו)$/u.test(core) && (index === words.length - 1 || /^(?:את|על|לגבי|עם|של)$/u.test(previous))) {
      // "מה זה?" keeps its copula: the subject is added after it.
      words[index] = /^ו?מה$/u.test(previous) ? `${core} ${subject}${tail}` : `${conjunction}${subject}${tail}`;
      replaced = true;
    } else if (/^ש(?:זה|זאת)$/u.test(word)) {
      words[index] = `${/^\d/u.test(subject) ? "ש־" : "ש"}${subject}${tail}`;
      replaced = true;
    }
  }
  return { text: words.filter(Boolean).join(" "), replaced };
}

// The latest subject the person named, walking their own turns backwards. Follow-ups are skipped;
// a self-standing turn whose subject cannot be read ends the walk, so an older subject is never
// attached to a newer topic. `turns`: [{ text, subjects? }], oldest first.
export const razielPointsAtTwo = (question) => PLURAL_POINTER.test(grammarText(question));

export function razielPriorSubjects(turns = [], { two = false } = {}) {
  const list = Array.isArray(turns) ? turns : [];
  if (two) {
    // "ביניהן", "שניהם": the two latest different subjects the person named.
    const named = [];
    let latest = -1;
    for (let index = list.length - 1; index >= 0 && named.length < 2; index -= 1) {
      const turn = list[index] || {};
      const known = Array.isArray(turn.subjects) && turn.subjects.length ? turn.subjects : razielTopicSubjects(turn.text);
      for (const subject of [...known].reverse()) {
        if (named.length < 2 && !named.some((item) => item.label === subject.label)) named.unshift(subject);
      }
      if (named.length && latest < 0) latest = index;
    }
    return { index: latest, subjects: named };
  }
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const turn = list[index] || {};
    const known = Array.isArray(turn.subjects) && turn.subjects.length ? turn.subjects : razielTopicSubjects(turn.text);
    if (known.length) return { index, subjects: known.slice(0, 2) };
    const text = grammarText(turn.text);
    if (!text || resolveRazielConversationalAct(text)) continue;
    // A follow-up with two words of its own may have introduced something that cannot be read.
    if (razielFollowUpShape(text) && turnTokens(text).map(bare).filter((word) => !FUNCTION_WORDS.has(word) && !POINTER_WORDS.has(word)).length < 2) continue;
    return { index, subjects: [] };
  }
  return { index: -1, subjects: [] };
}

// A complete calculation directive can modify the action/lens of the last explicit expression
// without naming that expression again. This is a grammar category, not a phrase dictionary:
// the carried subject still comes from the canonical temporary-session identity, and the server
// must re-authorize this same whole-turn shape before executing public expression research.
export function resolveRazielExpressionContinuationDirective(question) {
  const q = grammarText(question);
  if (!q || q.length > 140) return null;
  // A natural correction after a misunderstood calculation keeps the subject from the
  // preceding turn and changes only its method lens.  The trailing action words are
  // conversation scaffolding, not part of the method name.
  const naturalCorrection = /^(?:התכוונתי|ביקשתי)(?:\s+לחשב)?\s+בשיטת\s+(.{1,60}?)(?:\s+(?:תבדוק|בדוק|תחשב|חשב)(?:\s+לי)?)?$/u.exec(q)
    || /^(?:התכוונתי|ביקשתי)(?:\s+לחשב)?\s+ב([א-ת][א-ת״׳"']{1,59})(?:\s+(?:תבדוק|בדוק|תחשב|חשב)(?:\s+לי)?)?$/u.exec(q);
  if (naturalCorrection) return Object.freeze({
    requested_action: "research",
    requested_method: canonicalRequestedMethod(naturalCorrection[1]),
    all_methods: false,
    view_mode_only: false,
  });
  const correction = /^שיטת\s+(.{1,60}?)\s+(?:ביקשתי|התכוונתי)$/u.exec(q);
  if (correction) return Object.freeze({
    requested_action: "research",
    requested_method: canonicalRequestedMethod(correction[1]),
    all_methods: false,
    view_mode_only: false,
  });
  const command = /^(?:תחשב|חשב|חשבי|תחשבי)(?:\s+לי)?\s+(.+)$/u.exec(q);
  // A lens-only turn ("בכל השיטות", "בשיטת מסתתר") is already a complete
  // grammatical continuation. It carries the last explicit expression from the
  // temporary session; it must never be mistaken for a new expression itself.
  let remainder = clean(command ? command[1] : q, 120)
    // "ובשיטת גדול", "ומה בשיטת מילוי", "ובמילוי" continue the turn with another method lens.
    .replace(/^(?:ו\s*מה\s+|ו|מה\s+)(?=בשיטת\s)/u, "")
    .replace(new RegExp(`^(?:ו\\s*מה\\s+|ו)ב(${PAIR_METHOD_NAMES})$`, "u"), "בשיטת $1");
  const asksConnections = /(?:^|\s)(?:ומצא|מצא|וחפש|חפש|ובדוק|בדוק)(?:\s+לי)?\s+(?:הצלבות|קשרים)$/u.test(remainder);
  remainder = remainder
    .replace(/\s+(?:ומצא|מצא|וחפש|חפש|ובדוק|בדוק)(?:\s+לי)?\s+(?:הצלבות|קשרים)$/u, "")
    .trim();

  const anaphor = /^(?:את\s+)?(?:זה|זאת|אותו|אותה)(?:\s+(.*))?$/u.exec(remainder);
  const directive = clean(anaphor ? anaphor[1] : remainder, 80);
  if (!anaphor && !/^(?:בכל\s+השיטות|במצב\s+(?:רגיל|כללי)|בשיטת\s+.+)$/u.test(directive)) return null;
  if (directive && !/^(?:בכל\s+השיטות|במצב\s+(?:רגיל|כללי)|בשיטת\s+.{1,60})$/u.test(directive)) return null;

  const method = /^בשיטת\s+(.{1,60})$/u.exec(directive)?.[1] || null;
  return Object.freeze({
    requested_action: asksConnections ? "connect" : "research",
    requested_method: method ? canonicalRequestedMethod(method) : null,
    all_methods: directive === "בכל השיטות",
    view_mode_only: /^במצב\s+(?:רגיל|כללי)$/u.test(directive),
  });
}

// A whole-turn request for the calculation profile of one explicit expression. The grammar
// separates the computation noun ("הגימטריות", "הערכים הגימטריים") and the lexical role
// ("השם", "המילה", "הביטוי") from the bounded expression slot. This applies to every Hebrew
// expression and does not maintain a dictionary of known names.
function explicitExpressionProfileCommand(question) {
  const q = grammarText(question);
  const connectionSuffix = /(?:\s+ו(?:מה|אילו)\s+(?:ההצלבות|הקשרים)(?:\s+(?:שיש|שלו|שלה|קיימים|קיימות))?|\s+(?:ומצא|מצא|וחפש|חפש|ובדוק|בדוק)(?:\s+לי)?\s+(?:הצלבות|קשרים))$/u;
  const asksConnections = connectionSuffix.test(q);
  const profileQuestion = q.replace(connectionSuffix, "").trim();
  // Both the singular calculation noun ("הגימטריה של המילה X") and the plural
  // profile noun ("הגימטריות של X") own the same bounded expression slot. Keeping
  // this in the deterministic grammar prevents the semantic classifier from
  // treating the command scaffolding itself as the expression.
  const computation = "(?:ה?גימטרי(?:ה|א|ות)|חישובי\\s+ה?גימטרי[הא]|החישובים\\s+הגימטריים|הערכים\\s+הגימטריים)";
  const role = "(?:(?:השם|המילה|הביטוי)\\s+)?";
  const imperative = new RegExp(`^(?:תן|תני|הצג|הציגי|הראה|הראי|פרט|פרטי)(?:\\s+לי)?(?:\\s+את)?\\s+(?:כל\\s+)?${computation}\\s+(?:על|של|עבור)\\s+${role}(.+)$`, "u");
  const interrogative = new RegExp(`^(?:מה|אילו)(?:\\s+הן)?\\s+(?:כל\\s+)?${computation}\\s+(?:של|עבור)\\s+${role}(.+)$`, "u");
  const nominal = new RegExp(`^(?:כל\\s+)?${computation}\\s+(?:של|עבור)\\s+${role}(.+)$`, "u");
  // "הכל על הגימטריה של X" — a whole-profile request over one expression.
  const everything = new RegExp(`^(?:הכל|כל\\s+מה\\s+שיש)\\s+על\\s+(?:ה?גימטרי[הא]|ה?ערכים\\s+ה?גימטריים)\\s+(?:של|על)\\s+${role}(.+)$`, "u");
  const match = imperative.exec(profileQuestion) || interrogative.exec(profileQuestion) || nominal.exec(profileQuestion) || everything.exec(profileQuestion);
  const slot = match ? splitExpressionSlot(match[1]) : null;
  return slot ? expressionSubjectFromSlot(slot, { requested_action: asksConnections ? "connect" : "research" }) : null;
}

// "המילה שאול" / "הביטוי X" — a lexical-role noun followed by the bounded expression slot is an explicit research request.
function explicitRoleExpressionCommand(question) {
  const match = /^(?:המילה|הביטוי|השם)\s+(.+)$/u.exec(grammarText(question));
  const slot = match ? splitExpressionSlot(match[1]) : null;
  if (!slot || /^(?:הז[הא]ת?|ההי?א|הבא(?:ה)?|האחרונה?|שלפני|שלעיל)$/u.test(slot.expression)) return null;
  return expressionSubjectFromSlot(slot);
}

// "<expression> <value> בכל השיטות" — the all-methods lens over one explicit expression.
function explicitExpressionAllMethodsCommand(question) {
  const q = grammarText(question);
  const match = /^(.+?)\s+בכל\s+השיטות$/u.exec(q);
  const slot = match ? splitExpressionSlot(match[1]) : null;
  if (!slot || slot.observedValue == null) return null;
  return expressionSubjectFromSlot(slot, { all_methods: true });
}

function validExplicitHebrewExpression(value) {
  const expression = clean(value, 120)
    .replace(/^["'״׳]+|["'״׳]+$/gu, "")
    .replace(/[?؟!.]+$/gu, "")
    .trim();
  if (!expression || /^\d+$/u.test(expression) || !/[\u0590-\u05ff]/u.test(expression)) return null;
  if (razielNamesNothing(expression)) return null;
  if (/^(?:ה?שם(?:\s+שלי)?|שמי|שלי|ה?מילה|ה?ביטוי|זה|זאת|משהו)$/u.test(expression)) return null;
  if (/^(?:ה?גימטרי[הא]|ה?ערך\s+גימטרי)$/u.test(expression)) return null;
  if (/^(?:שנת|שנה|עמוד|דף|פרק|פסוק|מקור(?:ות)?)\s+\d+$/u.test(expression)) return null;
  return expression;
}

// An expression slot may carry ONE adjacent integer ("337 שאול", "שאול 337"). The integer is an
// observed value to be checked by the canonical engine, never the research subject: the Hebrew
// expression stays the focus. Structural for any expression; no vocabulary of names.
function splitExpressionSlot(text) {
  let body = clean(text, 120).replace(/\s+בכל\s+השיטות$/u, "").trim();
  let observedValue = null;
  const tokens = body.split(/\s+/u).filter(Boolean);
  if (tokens.filter((token) => /\d/u.test(token)).length > 1) return null;
  if (tokens.length >= 2) {
    const numericIndex = [0, tokens.length - 1].find((index) => /^\d{1,6}$/u.test(tokens[index]));
    if (numericIndex != null && tokens.filter((token) => /\d/u.test(token)).length === 1) {
      const numeric = Number(tokens[numericIndex]);
      if (Number.isSafeInteger(numeric) && numeric >= 1) {
        observedValue = numeric;
        body = tokens.filter((_, index) => index !== numericIndex).join(" ");
      }
    }
  }
  // A number glued to a context noun (year, page, chapter, count…) is never an observed value of an expression.
  if (observedValue != null && /^(?:שנת|שנה|עמוד|דף|פרק|פסוק|מקור(?:ות)?|כמות|מספר|ה?מספר)$/u.test(body)) return null;
  const expression = validExplicitHebrewExpression(body);
  return expression ? { expression, observedValue } : null;
}

function expressionSubjectFromSlot(slot, extra = {}) {
  return Object.freeze({
    type: "phrase",
    label: slot.expression,
    evidence_text: slot.expression,
    identity_key: `phrase:${slot.expression}`,
    source: RESEARCH_IDENTITY_SOURCE.TEXT_MATCH,
    confidence: RESEARCH_IDENTITY_CONFIDENCE.EXACT,
    requested_action: "research",
    ...(slot.observedValue != null ? { observed_value: slot.observedValue } : {}),
    ...extra,
    explicit_text_computation: true,
  });
}

// Parse a complete expression-calculation command into independent semantic slots. The words that
// describe HOW to calculate ("בשיטת …") and WHAT to do afterwards ("ומצא הצלבות") are command
// scaffolding, never part of the expression sent to the canonical engine. Method identity remains
// Registry-owned downstream: this parser only preserves the bounded textual method slot, so future
// methods do not require another phrase-specific patch here.
function explicitExpressionCalculationCommand(question) {
  const q = grammarText(question);
  // The expression is the bounded slot between command scaffolding and a calculation lens.
  // Keep this structural: action words may appear before or after the slot, but are never sent
  // to the canonical engine. This covers natural variants such as "בדוק לי X בגימטריה" and
  // "כמה זה X בגימטריה תחשב" without maintaining a dictionary of known expressions.
  const connectionSuffix = /\s+(?:ומצא|מצא|וחפש|חפש|ובדוק|בדוק)(?:\s+לי)?\s+(?:הצלבות|קשרים)$/u;
  const asksConnections = connectionSuffix.test(q);
  const commandQuestion = q.replace(connectionSuffix, "").trim();
  const calculateVerb = "(?:תחשב|חשב|חשבי|תחשבי)";
  const inspectVerb = "(?:בדוק|בדקי|תבדוק|תבדקי)";
  const trailingCalculation = `(?:בבקשה\\s+)?${calculateVerb}(?:\\s+לי)?`;

  const prefixed = new RegExp(
    `^(?:בבקשה\\s+)?(${calculateVerb}|${inspectVerb})(?:\\s+בבקשה)?(?:\\s+לי)?(?:\\s+בבקשה)?(?:\\s+את)?(?:\\s+(המילה|הביטוי|השם))?\\s+(.+)$`,
    "u",
  ).exec(commandQuestion);
  const leadingQuestion = new RegExp(
    `^(?:כמה\\s+(?:זה|שווה)|מה\\s+שווה)\\s+(.+?)\\s+בגימטרי[הא](?:\\s+${trailingCalculation})?$`,
    "u",
  ).exec(commandQuestion);
  const trailingQuestion = new RegExp(
    `^(.+?)\\s+בגימטרי[הא]\\s+(?:כמה\\s+(?:זה|שווה)|מה\\s+שווה|${trailingCalculation})$`,
    "u",
  ).exec(commandQuestion);
  const leadingMethodQuestion = /^(?:כמה\s+(?:זה|שווה)|מה\s+שווה)\s+(.+?)\s+בשיטת\s+(.+)$/u.exec(commandQuestion);
  const trailingMethodQuestion = /^(.+?)\s+בשיטת\s+(.+?)\s+(?:כמה\s+(?:זה|שווה)|מה\s+שווה)$/u.exec(commandQuestion);
  const gematriaMethodQuestion = /^(?:מה\s+(?:ה?גימטרי[הא]|הערך\s+הגימטרי)\s+של|כמה\s+(?:ה?גימטרי[הא]|הערך\s+הגימטרי)\s+של)\s+(.+?)\s+בשיטת\s+(.+)$/u.exec(commandQuestion);
  // Natural Hebrew often contracts "בשיטת משולש" to "במשולש". Keep the compact
  // lens to one bounded Hebrew token; the canonical method profile still decides downstream
  // whether that token names a real method. An unknown token can therefore fail closed, but it
  // can never be appended to the expression and calculated as ordinary letters.
  const leadingCompactMethodQuestion = /^(?:כמה\s+(?:זה|שווה)|מה\s+שווה)\s+(.+?)\s+ב([א-ת][א-ת״׳"']{1,59})$/u.exec(commandQuestion);
  const trailingCompactMethodQuestion = /^(.+?)\s+ב([א-ת][א-ת״׳"']{1,59})\s+(?:כמה\s+(?:זה|שווה)|מה\s+שווה)$/u.exec(commandQuestion);
  const gematriaCompactMethodQuestion = /^(?:מה\s+(?:ה?גימטרי[הא]|הערך\s+הגימטרי)\s+של|כמה\s+(?:ה?גימטרי[הא]|הערך\s+הגימטרי)\s+של)\s+(.+?)\s+ב([א-ת][א-ת״׳"']{1,59})$/u.exec(commandQuestion);
  const methodQuestion = leadingMethodQuestion || trailingMethodQuestion || gematriaMethodQuestion
    || leadingCompactMethodQuestion || trailingCompactMethodQuestion || gematriaCompactMethodQuestion;

  let body = "";
  let explicitRequestedMethod = "";
  if (prefixed) {
    const verb = prefixed[1];
    const explicitRole = Boolean(prefixed[2]);
    body = clean(prefixed[3], 240);
    const hasCalculationCue = /(?:^|\s)(?:(?:ב|ה)?גימטרי[הא]|בכל\s+השיטות|במצב\s+(?:רגיל|כללי)|בשיטת\s+.+)(?:\s|$)/u.test(body);
    // "בדוק X" alone is an open research request. Admit it here only when the user supplied
    // an explicit lexical role or calculation cue; otherwise the normal research resolver owns it.
    if (!/חשב/u.test(verb) && !explicitRole && !hasCalculationCue) return null;
  } else if (leadingQuestion || trailingQuestion) {
    body = clean((leadingQuestion || trailingQuestion)[1], 240);
  } else if (methodQuestion) {
    body = clean(methodQuestion[1], 240);
    explicitRequestedMethod = clean(methodQuestion[2], 60);
  } else {
    return null;
  }

  // A computation noun before the slot is scaffolding too: "בדוק לי גימטריה של X".
  body = body
    .replace(/^(?:ה?גימטרי[הא]|הערך\s+הגימטרי)\s+(?:של\s+)?/u, "")
    .trim();

  const marker = body.lastIndexOf(" בשיטת ");
  const compactMarker = marker > 0 ? null : /^(.+?)\s+ב((?!גימטרי[הא]$|מצב$|כל$)[א-ת][א-ת״׳"']{1,59})$/u.exec(body);
  const requestedMethod = explicitRequestedMethod || (marker > 0
    ? clean(body.slice(marker + " בשיטת ".length), 60)
    : clean(compactMarker?.[2], 60));
  const expressionCandidate = marker > 0
    ? body.slice(0, marker)
    : compactMarker?.[1] || body;
  const expressionText = expressionCandidate
    .replace(new RegExp(`\\s+בגימטרי[הא](?:\\s+${trailingCalculation})?$`, "u"), "")
    .replace(/\s+(?:בכל\s+השיטות|במצב\s+(?:רגיל|כללי))$/u, "")
    .trim();
  // One adjacent integer is the expression's observed value, never part of the expression.
  const slot = splitExpressionSlot(expressionText);
  if (!slot || ((marker > 0 || explicitRequestedMethod) && (!requestedMethod || !/[\u0590-\u05ff]/u.test(requestedMethod)))) return null;

  return expressionSubjectFromSlot(slot, {
    requested_action: asksConnections ? "connect" : "research",
    ...(requestedMethod ? { requested_method: canonicalRequestedMethod(requestedMethod) } : {}),
  });
}

// High-confidence, single-expression grammar shared by the browser resolver and the server
// re-authorization gate. This is structural, not a vocabulary list: any bounded Hebrew name,
// word or phrase can occupy the explicit expression slot. Incidental prose and personal pronouns
// are rejected, and this function never calculates or selects an executor.
export function resolveExplicitHebrewExpressionResearchSubject(question) {
  const q = grammarText(question);
  if (!q) return null;
  // A continuation directive has no new expression slot. In particular, never calculate the
  // literal scaffolding "במצב רגיל" or "זה בכל השיטות" as though it were the user's phrase.
  if (resolveRazielExpressionContinuationDirective(q)) return null;

  const expressionCalculationCommand = explicitExpressionCalculationCommand(q);
  if (expressionCalculationCommand) return expressionCalculationCommand;

  const expressionProfileCommand = explicitExpressionProfileCommand(q);
  if (expressionProfileCommand) return expressionProfileCommand;

  const expressionRoleCommand = explicitRoleExpressionCommand(q);
  if (expressionRoleCommand) return expressionRoleCommand;

  const expressionAllMethodsCommand = explicitExpressionAllMethodsCommand(q);
  if (expressionAllMethodsCommand) return expressionAllMethodsCommand;

  let match = /^(?:מצא|מצאי|חפש|חפשי|בדוק|בדקי|תבדוק|תבדקי)(?:\s+לי)?\s+(?:הצלבות|קשרים)\s+(?:(?:למילה|לביטוי|לשם|עבור)\s+)(.+)$/u.exec(q);
  let requestedAction = "connect";
  let requestedMethod = null;
  let observedValue = null;
  let identifyObservedMethod = false;

  if (!match) {
    const declaredFocus = /^נושא\s+המחקר\s+(?:(?:המילה|הביטוי|השם)\s+)?(.+?)\s+בשיטת\s+(.+)$/u.exec(q);
    if (declaredFocus) {
      match = [declaredFocus[0], declaredFocus[1]];
      requestedMethod = canonicalRequestedMethod(declaredFocus[2]);
      requestedAction = "research";
    }
  }

  if (!match) {
    const observedResult = /^(\d{1,6})\s+ב(?:(?:מילה|ביטוי|שם)\s+)?(.+?)\s+מה\s+(?:זה|זאת)\s+התוצאה$/u.exec(q);
    if (observedResult) {
      match = [observedResult[0], observedResult[2]];
      observedValue = Number(observedResult[1]);
      identifyObservedMethod = true;
      requestedAction = "research";
    }
  }

  if (!match) {
    const focusedValue = /^(?:מה\s+(?:אתה\s+אומר|את\s+אומרת|דעתך)\s+על|(?:תסביר|הסבר|תסבירי|הסבירי)(?:\s+לי)?(?:\s+את)?)\s+(\d{1,12})\s+ה?(.{2,60}?)\s+של\s+(?:(?:המילה|הביטוי|השם)\s+)?(.+)$/u.exec(q);
    if (focusedValue) {
      match = [focusedValue[0], focusedValue[3]];
      requestedMethod = clean(focusedValue[2], 60);
      const numeric = Number(focusedValue[1]);
      observedValue = Number.isSafeInteger(numeric) && numeric >= 1 ? numeric : null;
      requestedAction = "research";
    }
  }

  // A method-focused request still researches the expression, not the method word. The method
  // token is only a requested lens; the canonical calculation profile later validates whether it
  // is an actual active method. This keeps the grammar structural without maintaining a vocabulary
  // list of every present or future Gematria method.
  if (!match) {
    // Method-focused language is parsed by grammatical slots, never by a list of method names.
    // The first slot is an arbitrary bounded lens/method (present or future); the second is the
    // exact Hebrew expression to research. This admits natural variants such as "מה אומר...",
    // "מה משמעות..." and "איך מפרשים..." without letting a verb or a method label become the
    // research subject. The canonical method profile remains the authority that later decides
    // whether the requested lens actually exists.
    const focused = /^(?:(?:מה\s+(?:יש\s+לך|ידוע(?:\s+לך)?)\s+על)|(?:מה\s+(?:אומר(?:ת)?|מראה|מלמד(?:ת)?|מגלה))|(?:מה\s+(?:ה?משמעות|ה?פירוש)(?:\s+של)?)|(?:איך\s+(?:מפרשים|מפרשות|לפרש)(?:\s+את)?)|(?:ספר(?:י)?(?:\s+לי)?\s+על)|(?:(?:תמצא|תמצאי|מצא|מצאי)(?:\s+לי)?\s+מידע\s+על)|(?:(?:תסביר|הסבר|תסבירי|הסבירי)(?:\s+לי)?\s+את))\s+(.{2,60}?)\s+של\s+(?:(?:המילה|הביטוי|השם)\s+)?(.+)$/u.exec(q);
    if (focused) {
      match = [focused[0], focused[2]];
      requestedMethod = canonicalRequestedMethod(focused[1]);
      requestedAction = "research";
    }
  }

  if (!match) {
    match = /^מה\s+זה\s+(.+?)\s+בגימטרי[הא](?:\s+ו(?:מה|אילו)\s+(?:ההצלבות|הקשרים)(?:\s+(?:שיש|שלו|שלה|קיימים|קיימות))?)?$/u.exec(q);
    requestedAction = /(?:הצלבות|קשרים)/u.test(q) ? "connect" : "research";
  }
  if (!match) {
    match = /^מה\s+(?:הגימטרי[הא]|הערך)\s+של\s+(.+?)(?:\s+ו(?:מה|אילו)\s+(?:ההצלבות|הקשרים)(?:\s+(?:שיש|שלו|שלה|קיימים|קיימות))?)?$/u.exec(q);
    requestedAction = /(?:הצלבות|קשרים)/u.test(q) ? "connect" : "research";
  }
  if (!match) {
    match = /^(?:כמה\s+(?:זה|שווה)|מה\s+שווה)\s+(.+?)\s+בגימטרי[הא]$/u.exec(q);
    requestedAction = "research";
  }
  if (!match) {
    match = /^(?:בדוק|בדקי|תבדוק|תבדקי|תן|תני)(?:\s+לי)?(?:\s+את)?\s+(?:הגימטרי[הא]|הערך\s+הגימטרי)\s+(?:של\s+)?(.+?)(?:\s+(?:ומצא|וחפש|ובדוק)(?:\s+לי)?\s+(?:הצלבות|קשרים))?$/u.exec(q);
    requestedAction = /(?:הצלבות|קשרים)/u.test(q) ? "connect" : "research";
  }
  if (!match) {
    match = /^(?:תחשב|חשב|חשבי|תחשבי)(?:\s+לי)?(?:\s+את)?(?:\s+(?:המילה|הביטוי|השם))?\s+(.+?)(?:\s+(?:ומצא|וחפש|ובדוק)(?:\s+לי)?\s+(?:הצלבות|קשרים))?$/u.exec(q);
    requestedAction = /(?:הצלבות|קשרים)/u.test(q) ? "connect" : "research";
  }

  const label = match ? validExplicitHebrewExpression(match[1]) : null;
  if (!label) return null;
  return Object.freeze({
    type: "phrase",
    label,
    evidence_text: label,
    identity_key: `phrase:${label}`,
    source: RESEARCH_IDENTITY_SOURCE.TEXT_MATCH,
    confidence: RESEARCH_IDENTITY_CONFIDENCE.EXACT,
    requested_action: requestedAction,
    ...(requestedMethod ? { requested_method: canonicalRequestedMethod(requestedMethod) } : {}),
    ...(observedValue != null ? { observed_value: observedValue } : {}),
    ...(identifyObservedMethod ? { identify_observed_method: true } : {}),
    explicit_text_computation: true,
  });
}

// A method named inside a question about two expressions is a lens on the pair. It is never part of
// either expression, so it is lifted out before the two subject slots are read.
const PAIR_METHOD_NAMES = "(?:מילוי(?:\\s+(?:בלבד|דמילוי))?(?:\\s+גדול)?|מסתתר(?:\\s+גדול)?|משולש(?:\\s+(?:גדול|מילה|הפוך|מדרגות))?|ריבוע(?:\\s+גדול)?|הכפלה(?:\\s+גדולה)?|קדמי|גדול|רגיל|סידורי|קטן|אתב[\"״]?ש|אלבם|אטב[\"״]?ח)";
const GEMATRIA_METHOD_ADJECTIVES = Object.freeze({ "רגילה": "רגיל", "גדולה": "גדול", "קטנה": "קטן", "סידורית": "סידורי" });
const PAIR_ARROW = "(?:↔️?|⇄|⇆|⟷|<->|<=>)";

export function splitRazielPairMethodLens(question) {
  const original = grammarText(question);
  const lens = (rest, method) => {
    const name = clean(method, 60);
    return Object.freeze({
      question: rest.replace(/\s+/gu, " ").trim(),
      method: canonicalRequestedMethod(GEMATRIA_METHOD_ADJECTIVES[name] || name),
    });
  };
  const gematria = "ב(?:ה)?גימטרי[הא]";
  const adjective = "(?:רגילה|גדולה|קטנה|סידורית)";
  const middle = new RegExp(`\\s+(?:${gematria}\\s+)?(?:בשיטת\\s+(${PAIR_METHOD_NAMES})|${gematria}\\s+(${adjective}))(?=\\s+בין\\s)`, "u").exec(original);
  if (middle) return lens(original.replace(middle[0], ""), middle[1] || middle[2]);
  const tail = new RegExp(`\\s+(?:${gematria}\\s+)?בשיטת\\s+([\\u0590-\\u05ff+\\s\"״]{2,40})$`, "u").exec(original)
    || new RegExp(`\\s+${gematria}\\s+(${adjective}|${PAIR_METHOD_NAMES})$`, "u").exec(original)
    || new RegExp(`\\s+ב(${PAIR_METHOD_NAMES})$`, "u").exec(original);
  if (tail) return lens(original.slice(0, tail.index), tail[1]);
  return Object.freeze({ question: original, method: null });
}

// "ומה הקשר ביניהם" / "למה הם מחוברים" — a question about a pair that is already in front of the
// person. It names no expression; the two come from the previous turn or the visible selection.
export function razielPairReference(question) {
  const { question: q, method } = splitRazielPairMethodLens(question);
  if (!/^(?:ו\s*)?(?:מה\s+(?:הקשר|היחס)(?:\s+(?:ביניהם|ביניהן|כאן|הזה))?|למה\s+(?:הם|הן)\s+(?:מחוברים|מחוברות|קשורים|קשורות))$/u.test(q)) return null;
  return Object.freeze({ method });
}

// "כ״ה ע״א" after a page noun is an address in a book, not an expression to calculate.
const PAGE_ADDRESS = /^(?:ה?(?:דף|עמוד|פרק|פסוק)\s+(?:[א-ת]{1,2}[״"][א-ת]|[א-ת][׳'])(?:\s+ע[״"׳']?[אב])?|ה?דף\s+[א-ת״"׳']{1,4}\s+ע[״"׳']?[אב])$/u;

// Exact two-expression relation grammar. Both subjects must occupy the complete grammatical
// slots; this never scans arbitrary prose and never decides that a relationship exists. It only
// gives the existing canonical crossing path two bounded endpoints to verify.
export function resolveExplicitHebrewExpressionPairResearchSubject(question) {
  const lensed = splitRazielPairMethodLens(question);
  let q = lensed.question;
  if (!q) return null;
  if (/\s+(?:לא|בלי|ללא)\s+ב?גימטרי[הא]$/u.test(q)) return null;
  // "Difference" alone asks for an explanation, not numerical research. Only a calculation
  // modifier in the grammatical request (not a known content name) opts it into the pair path.
  let explicitGematria = lensed.method != null;
  q = q.replace(/^מה\s+(הקשר|היחס|ההבדל)\s+בגימטרי[הא]\s+בין\s+/u, (_, relation) => {
    explicitGematria = true;
    return `מה ${relation} בין `;
  }).replace(/^מה\s+ההבדל\s+הגימטרי\s+בין\s+/u, () => {
    explicitGematria = true;
    return "מה ההבדל בין ";
  });
  if (/^מה\s+(?:הקשר|היחס|ההבדל)\s+בין\s+/u.test(q) && /\s+בגימטרי[הא]$/u.test(q)) {
    q = q.replace(/\s+בגימטרי[הא]$/u, "");
    explicitGematria = true;
  }
  if (/^מה\s+ההבדל\s+בין\s+/u.test(q) && !explicitGematria) return null;
  // "שלום ↔ אור" names two expressions; the arrow is a relation sign, never part of a phrase.
  const match = new RegExp(`^(?:(?:מה\\s+)?(?:ה?קשר|היחס)\\s+(?:בין\\s+)?)?(.+?)\\s*${PAIR_ARROW}\\s*(.+)$`, "u").exec(q)
    || /^(?:מה\s+(?:הקשר|היחס|ההבדל)\s+בין|(?:מצא|מצאי|בדוק|בדקי|תבדוק|תבדקי)(?:\s+לי)?\s+(?:את\s+)?(?:הקשר|היחס)\s+בין)\s+(.+?)\s+(?:לבין\s+|מול\s+|עם\s+|ל(?=[\u0590-\u05ff])|ו(?=[\u0590-\u05ff]))(.+)$/u.exec(q);
  if (!match) return null;
  const expressions = [validExplicitHebrewExpression(match[1]), validExplicitHebrewExpression(match[2])];
  if (!expressions.every(Boolean) || expressions[0] === expressions[1]) return null;
  if (expressions.some((expression) => PAGE_ADDRESS.test(expression) || /[↔⇄⇆⟷]/u.test(expression))) return null;
  return Object.freeze({
    expressions: Object.freeze(expressions),
    requested_action: "connect",
    ...(lensed.method ? { requested_method: lensed.method } : {}),
  });
}

function resolveCandidateExpressionPair(question) {
  const q = splitRazielPairMethodLens(question).question;
  const match = /^(?:השווה|השווי|תשווה)(?:\s+לי)?(?:\s+בין)?\s+(.+?)\s+(?:לבין\s+|מול\s+|עם\s+|ו(?=[\u0590-\u05ff]))(.+?)(?:\s+בכל\s+השיטות)?$/u.exec(q);
  if (!match) return null;
  const expressions = [validExplicitHebrewExpression(match[1]), validExplicitHebrewExpression(match[2])];
  return expressions.every(Boolean) && expressions[0] !== expressions[1] ? expressions : null;
}

// High-confidence two-number subject grammar shared by the browser resolver and the server
// re-authorization gate. The numerals must occupy the two complete grammatical subject slots, so
// years, pages, quantities and incidental numbers in prose are never promoted into research roots.
export function resolveExplicitNumericPairResearchSubject(question) {
  const q = grammarText(question);
  if (!q) return null;

  const research = /^(?:חקור|חקרי|תחקור|תחקירי|בדוק|בדקי|תבדוק|תבדקי)(?:\s+לי)?(?:\s+את)?(?:\s+המספרים)?\s+(\d{1,6})\s*(?:מול|לבין|עם|ל)\s*(\d{1,6})$/u.exec(q);
  const connect = /^(?:(?:השווה|השווי|תשווה)(?:\s+לי)?(?:\s+בין)?(?:\s+המספרים)?|(?:תעשה|תעשי|עשה|עשי|בצע|בצעי)(?:\s+לי)?(?:\s+את)?\s+(?:הצלבה|השוואה)(?:\s+בין)?(?:\s+המספרים)?|(?:הצלב|הצליבי)(?:\s+לי)?(?:\s+בין)?(?:\s+המספרים)?|(?:השוואה|הצלבה)\s+בין(?:\s+המספרים)?|מה\s+(?:הקשר|ההבדל)\s+בין(?:\s+המספרים)?|(?:מצא|מצאי|תמצא|תמצאי)(?:\s+לי)?(?:\s+את)?\s+(?:הקשר|קשר|היחס|יחס)\s+בין(?:\s+המספרים)?)\s+(\d{1,6})\s*(?:ו|ל|לבין|מול|עם)\s*(\d{1,6})(?:\s+(?:מצא(?:י)?(?:\s+לי)?\s+(?:קשרים|הצלבות)|בכל\s+השיטות|לעומק))?$/u.exec(q);
  const match = research ?? connect;
  if (!match) return null;
  const numbers = [Number(match[1]), Number(match[2])];
  if (!numbers.every((value) => Number.isSafeInteger(value) && value >= 1 && value <= 999999)) return null;
  if (numbers[0] === numbers[1]) return null;
  return Object.freeze({
    type: "number_pair",
    numbers: Object.freeze(numbers),
    requested_action: research ? "research" : "connect",
  });
}

// High-confidence structural resolver used on both sides of the client/server boundary.
// It resolves only one explicit decimal subject and rejects contextual numerals such as years,
// pages, counts and source quantities. Unknown wording still belongs to the bounded semantic
// classifier; this function is not a second planner and never supplies research facts.
export function resolveExplicitNumericResearchSubject(question) {
  const q = grammarText(question);
  if (!q) return null;
  const numericTokens = [...q.matchAll(/(?<!\d)\d{1,6}(?!\d)/gu)].map((match) => match[0]);
  if (numericTokens.length !== 1) return null;
  // A value beside an explicit Hebrew expression is that expression's observed value, not a new subject.
  if (resolveExplicitHebrewExpressionResearchSubject(q)?.observed_value != null) return null;
  const literal = numericTokens[0];
  const value = Number(literal);
  if (!Number.isSafeInteger(value) || value < 1 || value > 999999) return null;

  const relationalTail = new RegExp(`^(?:ומה|מה)\\s+(?:הקשר|ההבדל)\\s+(?:ל|עם)\\s*${escapePattern(literal)}$`, "u");
  if (relationalTail.test(q)) return Object.freeze({
    type: "number",
    value,
    label: literal,
    evidence_text: literal,
    identity_key: `number:${value}`,
    source: RESEARCH_IDENTITY_SOURCE.NUMERIC_LITERAL,
    confidence: RESEARCH_IDENTITY_CONFIDENCE.EXACT,
    requested_action: "connect",
  });

  const escaped = escapePattern(literal);
  const contextLabels = NUMERIC_CONTEXT_LABELS.join("|");
  const contextualBefore = new RegExp(`(?:^|\\s)(?:${contextLabels})\\s+(?:מספר\\s+)?${escaped}(?:$|\\s)`, "u");
  const contextualAfter = new RegExp(`(?:^|\\s)${escaped}\\s+(?:${contextLabels})(?:$|\\s)`, "u");
  const explicitRoleQuestion = /(?:^|\s)(?:האם|אם)(?:\s|$)/u.test(q)
    && /(?:^|\s)(?:שנה|עמוד|דף|כמות|מספר)(?:\s|$)/u.test(q);
  if (contextualBefore.test(q) || contextualAfter.test(q) || explicitRoleQuestion) return null;

  const exactNumber = q === literal;
  const explicitNumberNoun = new RegExp(`(?:^|\\s)ה?מספר\\s+${escaped}(?:$|\\s)`, "u").test(q);
  const cuePrefix = q.slice(0, q.indexOf(literal));
  const researchCue = /(?:^|\s)(?:חקור|חקרי|תחקור|תחקירי|בדוק|בדקי|תבדוק|תבדקי|צלול|צללי|לצלול|העמק|העמיקי|תעמיק|תעמיקי|להעמיק)(?:\s|$)/u.test(cuePrefix);
  const connectionCue = /(?:^|\s)(?:קשר|קשרים|הצלבה|הצלבות|השווה|השווי|תשווה|לחבר)(?:\s|$)/u.test(cuePrefix);
  const explanationCue = /(?:^|\s)(?:מה|מהו|איזה|איזו|אילו|תן|תני|ספר|ספרי|הסבר|הסבירי|הראה|הראי|הצג|הציגי)(?:\s|$)/u.test(cuePrefix);
  if (!exactNumber && !explicitNumberNoun && !researchCue && !connectionCue && !explanationCue) return null;

  const requestedAction = connectionCue ? "connect" : researchCue ? "research" : "understand";
  return Object.freeze({
    type: "number",
    value,
    label: literal,
    evidence_text: literal,
    identity_key: `number:${value}`,
    source: RESEARCH_IDENTITY_SOURCE.NUMERIC_LITERAL,
    confidence: RESEARCH_IDENTITY_CONFIDENCE.EXACT,
    requested_action: requestedAction,
  });
}

function canonicalRequestResult(kind, action, subjects, extra = {}) {
  return Object.freeze({
    version: RAZIEL_CANONICAL_REQUEST_VERSION,
    status: "resolved",
    kind,
    action,
    subjects: Object.freeze(subjects.map((subject) => Object.freeze({ ...subject }))),
    requested_method: null,
    observed_value: null,
    identify_observed_method: false,
    all_methods: false,
    view_mode_only: false,
    ...extra,
  });
}

// One deterministic, whole-turn request shape shared by the temporary browser session and the
// server re-authorization boundary. It composes the existing canonical identity grammar; it does
// not calculate, choose a capability, authorize, execute or create another router. Keeping the
// semantic slots together prevents subject/method/value/action precedence from drifting between
// client and server as new Hebrew phrasings are added.
export function resolveRazielCanonicalRequest(question) {
  const q = grammarText(question);
  if (!q) return Object.freeze({
    version: RAZIEL_CANONICAL_REQUEST_VERSION,
    status: "unresolved",
    kind: null,
    action: null,
    subjects: Object.freeze([]),
    reason: "empty",
  });

  const continuation = resolveRazielExpressionContinuationDirective(q);
  if (continuation) return canonicalRequestResult(
    "expression_continuation",
    continuation.requested_action,
    [],
    {
      requested_method: continuation.requested_method,
      all_methods: continuation.all_methods === true,
      view_mode_only: continuation.view_mode_only === true,
    },
  );

  const numberPair = resolveExplicitNumericPairResearchSubject(q);
  if (numberPair) return canonicalRequestResult(
    "number_pair",
    numberPair.requested_action,
    numberPair.numbers.map((value) => ({
      type: "number",
      value,
      label: String(value),
      evidence_text: String(value),
      identity_key: `number:${value}`,
      source: RESEARCH_IDENTITY_SOURCE.NUMERIC_LITERAL,
      confidence: RESEARCH_IDENTITY_CONFIDENCE.EXACT,
    })),
  );

  const expressionPair = resolveExplicitHebrewExpressionPairResearchSubject(q);
  if (expressionPair) return canonicalRequestResult(
    "expression_pair",
    expressionPair.requested_action,
    expressionPair.expressions.map((expression) => expressionSubjectFromSlot({ expression, observedValue: null })),
    { requested_method: expressionPair.requested_method || null },
  );

  // Keep content/concept comparisons out of calculation, including numerals inside names.
  // Numeric pairs and explicit gematria above retain their existing canonical engine path.
  // This is a conversation boundary, not a content taxonomy, answer, or authorization grant.
  const explanatoryComparison = /^(?:מה(?:ו)?\s+ההבדל|(?:הסבר|הסבירי|תסביר|תסבירי)(?:\s+לי)?\s+(?:את\s+)?ההבדל)\s+בין\s+.+?\s+(?:לבין\s+|מול\s+|עם\s+|ל(?=[\u0590-\u05ff])|ו(?=[\u0590-\u05ff])).+$/u.test(q);
  if (explanatoryComparison && (!/\s+בגימטרי[הא]$/u.test(q)
    || /\s+(?:לא|בלי|ללא)\s+ב?גימטרי[הא]$/u.test(q))) return canonicalRequestResult(
    "conversation", "understand", [],
    { server_authorizable: false, reason: "non_computational_comparison" },
  );

  const candidateExpressionPair = resolveCandidateExpressionPair(q);
  if (candidateExpressionPair) return canonicalRequestResult(
    "expression_pair_candidate",
    "connect",
    candidateExpressionPair.map((expression) => expressionSubjectFromSlot({ expression, observedValue: null })),
    { server_authorizable: false },
  );

  const expression = resolveExplicitHebrewExpressionResearchSubject(q);
  if (expression) return canonicalRequestResult("expression", expression.requested_action, [expression], {
    requested_method: expression.requested_method || null,
    observed_value: Number.isSafeInteger(expression.observed_value) ? expression.observed_value : null,
    identify_observed_method: expression.identify_observed_method === true,
    all_methods: expression.all_methods === true,
  });

  const number = resolveExplicitNumericResearchSubject(q);
  if (number) return canonicalRequestResult("number", number.requested_action, [number]);

  // Fail closed only when the user clearly invoked calculation/research grammar but omitted or
  // supplied conflicting subject slots. Ordinary conversation remains unresolved and may follow
  // the existing bounded semantic path. Context numerals (year/page/chapter/count) are excluded.
  const methodCalculationCue = /(?:^|\s)בשיטת\s+[\u0590-\u05ff]/u.test(q)
    || /^(?:כמה\s+(?:זה|שווה)|מה\s+שווה)\s+.+\s+ב[א-ת][א-ת״׳"']{1,59}$/u.test(q)
    || /^.+\s+ב[א-ת][א-ת״׳"']{1,59}\s+(?:כמה\s+(?:זה|שווה)|מה\s+שווה)$/u.test(q);
  const computationCue = /(?:^|\s)(?:גימטרי[הא]|גימטריות|חשב|חשבי|תחשב|תחשבי|חישוב|חישובי)(?:\s|$)/u.test(q)
    || methodCalculationCue;
  const contextualNumber = /(?:^|\s)(?:שנת|שנה|עמוד|דף|פרק|פסוק|כמות)\s+\d/u.test(q);
  if (computationCue && !contextualNumber) return Object.freeze({
    version: RAZIEL_CANONICAL_REQUEST_VERSION,
    status: "clarify",
    kind: "expression",
    action: "research",
    subjects: Object.freeze([]),
    reason: /(?:^|\s)\d{1,6}(?:\s|$)/u.test(q) ? "ambiguous_expression_value" : "missing_expression",
  });

  return Object.freeze({
    version: RAZIEL_CANONICAL_REQUEST_VERSION,
    status: "unresolved",
    kind: null,
    action: null,
    subjects: Object.freeze([]),
    reason: "no_deterministic_match",
  });
}

function hasOnlyKeys(value, allowed) {
  return value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).every((key) => allowed.has(key) && !FORBIDDEN_AUTHORITY_KEYS.has(key));
}

function containsEvidence(question, evidence) {
  if (!question || !evidence) return false;
  const index = question.indexOf(evidence);
  if (index < 0) return false;
  if (!/^\d+$/u.test(evidence)) return true;
  const before = question[index - 1] || "";
  const after = question[index + evidence.length] || "";
  return !/\d/u.test(before) && !/\d/u.test(after);
}

function normalizeCandidate(raw, question) {
  if (!hasOnlyKeys(raw, CANDIDATE_KEYS)) return null;
  const type = clean(raw.type, 20).toLowerCase();
  const role = clean(raw.role, 20).toLowerCase();
  const evidence = clean(raw.evidence_text, 120);
  if (!TYPES.has(type) || role !== "subject" || !containsEvidence(question, evidence)) return null;

  if (type === "number") {
    if (!/^\d{1,6}$/u.test(evidence)) return null;
    const value = Number(raw.value);
    if (!Number.isSafeInteger(value) || value < 1 || value > 999999 || String(value) !== evidence) return null;
    return Object.freeze({
      type: "number",
      value,
      label: evidence,
      identity_key: `number:${value}`,
      source: RESEARCH_IDENTITY_SOURCE.NUMERIC_LITERAL,
      confidence: RESEARCH_IDENTITY_CONFIDENCE.CANDIDATE,
    });
  }

  const label = clean(raw.label, 120);
  if (!label || label !== evidence || /^\d+$/u.test(label)) return null;
  return Object.freeze({
    type,
    label,
    identity_key: `${type}:${label}`,
    source: RESEARCH_IDENTITY_SOURCE.TEXT_MATCH,
    confidence: RESEARCH_IDENTITY_CONFIDENCE.CANDIDATE,
  });
}

export function validateRazielSemanticIntent(candidate, question) {
  if (!hasOnlyKeys(candidate, TOP_LEVEL_KEYS)) return null;
  if (candidate.version !== RAZIEL_SEMANTIC_INTENT_VERSION) return null;
  const currentQuestion = clean(question, 500);
  const status = clean(candidate.status, 20).toLowerCase();
  const action = clean(candidate.action, 20).toLowerCase();
  const confidence = clean(candidate.confidence, 20).toLowerCase();
  if (!currentQuestion || !["resolved", "clarify"].includes(status)) return null;

  if (status === "clarify" || candidate.ambiguous === true || confidence === "low") {
    return Object.freeze({
      version: RAZIEL_SEMANTIC_INTENT_VERSION,
      status: "clarify",
      action: null,
      candidates: Object.freeze([]),
      text_computation_requested: false,
      reason: clean(candidate.reason, 120) || "ambiguous",
    });
  }
  if (!ACTIONS.has(action) || !["high", "medium"].includes(confidence)) return null;
  if (candidate.text_computation_requested != null && typeof candidate.text_computation_requested !== "boolean") return null;
  const rawCandidates = Array.isArray(candidate.candidates) ? candidate.candidates : [];
  if (rawCandidates.length < 1 || rawCandidates.length > 2) return null;
  const candidates = rawCandidates.map((raw) => normalizeCandidate(raw, currentQuestion));
  if (candidates.some((item) => !item)) return null;
  const keys = candidates.map((item) => item.identity_key);
  if (new Set(keys).size !== keys.length) return null;

  return Object.freeze({
    version: RAZIEL_SEMANTIC_INTENT_VERSION,
    status: "resolved",
    action,
    confidence,
    candidates: Object.freeze(candidates),
    text_computation_requested: candidate.text_computation_requested === true,
    reason: clean(candidate.reason, 120) || null,
  });
}

export default validateRazielSemanticIntent;

// ── A direct engine answer is accepted only for a sentence that was understood as a whole ─────
// The database resolver can take the words left over after its stop list and treat them as the
// subject. Its answer is used as is only when the sentence is that subject plus command words.
const ENGINE_COMMAND_WORDS = new Set([
  "כמה", "זה", "שווה", "מה", "של", "את", "על", "ל", "ב", "לי", "נא", "בבקשה", "גם", "כל",
  "גימטריה", "הגימטריה", "בגימטריה", "גימטריא", "בגימטריא", "גימטריות", "הגימטריות", "ערך", "הערך",
  "חשב", "חשבי", "תחשב", "תחשבי", "חישוב", "בדוק", "בדקי", "תבדוק", "תבדקי", "תן", "תני", "הראה",
  "המילה", "השם", "הביטוי", "מילה", "שם", "ביטוי", "השיטות", "בשיטה", "הרגילה", "רגילה",
  "איפה", "היכן", "פעמים", "מופיע", "מופיעה", "מוזכר", "מוזכרת", "נזכר", "כתוב", "כתובה",
  "בתנ", "ך", "תנ", "התנ", "בתנך", "התנך", "תנך", "בתורה", "התורה", "בפסוקים", "פסוק", "פסוקים", "מקור", "מקורות",
  "חפש", "חפשי", "תחפש", "תחפשי", "מצא", "מצאי", "תמצא", "דילוג", "דילוגים", "בדילוגים", "אותיות",
  "בצופן", "צופן",
]);
const NOT_A_SUBJECT = /^(?:מה|כמה|למה|מדוע|איך|כיצד|האם|מי|איפה|היכן|מתי|לי|אפשר|קשר|הקשר|ההבדל|להסביר|הסבר|תסביר|ספר)$/u;
const engineTokens = (value) => grammarText(value).replace(/[^\p{L}\p{N}]+/gu, " ").split(/\s+/u).filter(Boolean);

export function razielConfirmedEngineSubject(question, subject) {
  const words = engineTokens(question);
  const named = engineTokens(subject);
  if (!named.length || razielNamesNothing(subject) || named.some((word) => NOT_A_SUBJECT.test(word.replace(/^ו/u, "")))) return false;
  const at = words.findIndex((_, start) => named.every((word, offset) => words[start + offset] === word));
  if (at < 0) return false;
  return [...words.slice(0, at), ...words.slice(at + named.length)]
    .every((word) => ENGINE_COMMAND_WORDS.has(word) || ENGINE_COMMAND_WORDS.has(word.replace(/^ו/u, "")));
}

// A source search is asked for in so many words; "ספר לי על X" is not one.
export function isRazielSourceSearchCommand(question) {
  const q = grammarText(question);
  return /(?:^|\s)(?:מופיע|מופיעה|מוזכר|מוזכרת|נזכר)(?:\s|$)|^(?:חפש|חפשי|תחפש|מצא|תמצא)\s|(?:^|\s)(?:בתנ.?ך|בתנך|בפסוקים)(?:\s|$)/u.test(q);
}

// What evidence should be fetched for: the subjects the sentence names, never the sentence itself.
export function razielRetrievalSubjects(question) {
  const q = grammarText(question);
  const carried = /\(על ([^()]+)\)$/u.exec(q)?.[1];
  if (carried) return Object.freeze([clean(carried, 80)]);
  const named = razielTopicSubjects(q).map((subject) => subject.label);
  if (named.length) return Object.freeze(named);
  // "איפה מופיע X בתנ״ך", "חפש את X בדילוגים", "X בגימטריה": the slot between the command words.
  const slot = q.replace(/^(?:(?:איפה|היכן|כמה\s+פעמים)\s+(?:מופיע|מופיעה|מוזכר|מוזכרת|נזכר|כתוב)|חפש|חפשי|מצא|בדוק)\s+(?:את\s+)?/u, "")
    .replace(/(?:\s+(?:בגימטרי[הא]|בדילוגים|בתורה|בתנ.?ך|בתנך))+$/u, "");
  // A short bare name or phrase ("אברהם אבינו") is itself the subject.
  const words = slot.split(" ");
  const bareName = words.length <= 3 && !razielNamesNothing(slot) && !NOT_A_SUBJECT.test(words[0].replace(/^ו/u, ""));
  return Object.freeze(bareName ? [slot] : []);
}
