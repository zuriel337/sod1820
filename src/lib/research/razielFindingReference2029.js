// "תעמיק בנקודה השנייה" / "הממצא השלישי": the person points at an item of Raziel's previous answer.
// The earlier prose is never sent back as evidence. The reference is turned into ONE explicit question
// about the item's own expression or number, so the server resolves and calculates it again.
// When the reference does not name exactly one item, Raziel asks which one, without a model call.
import { resolveRazielCanonicalRequest } from "./razielSemanticIntentGate.js";

const ORDINALS = Object.freeze({
  ראשון: 1, ראשונה: 1, שני: 2, שנייה: 2, שניה: 2, שלישי: 3, שלישית: 3,
  רביעי: 4, רביעית: 4, חמישי: 5, חמישית: 5,
  שישי: 6, שישית: 6, שביעי: 7, שביעית: 7, שמיני: 8, שמינית: 8, תשיעי: 9, תשיעית: 9,
});
const ORDINAL = `(?:${Object.keys(ORDINALS).join("|")})`;
const NOUN = "(?:נקודה|ממצא|רמז|קשר|חיבור|סעיף|פריט|תוצאה|הצלבה)";
const VERB = "(?:(?:אפשר|בוא|תוכל|תוכלי)\\s+)?(?:תעמיק|העמק|להעמיק|תרחיב|הרחב|להרחיב|תפרט|פרט|לפרט|תסביר|הסבר|תבדוק|בדוק|לבדוק|תחקור|חקור|לחקור|(?:ו)?מה\\s+עם|ספר(?:\\s+לי)?)";
const LEAD = `(?:${VERB}(?:\\s+(?:לי|לנו))?(?:\\s+(?:עוד|קצת))?(?:\\s+(?:את|על|לגבי))?\\s+)`;
// With a noun the verb is optional ("הממצא השני"); without one the verb and the article are required ("תרחיב על השני").
const WITH_NOUN = new RegExp(`^${LEAD}?(?:ו?[בל])?ה?${NOUN}\\s+(?:(?:מספר\\s+|ה\\s*)?([1-9])|ה?(${ORDINAL}))$`, "u");
const BARE = new RegExp(`^${LEAD}(?:ב|ה)ה?(${ORDINAL})$`, "u");
const MAX_ITEMS = 9;

const normalize = (value) => String(value || "")
  .replace(/[־–—-]/g, " ")
  .replace(/[?؟!.,]+$/g, "")
  .replace(/\s+/g, " ")
  .trim();

export function razielReferencedPosition(question) {
  const q = normalize(question);
  const match = WITH_NOUN.exec(q) || BARE.exec(q);
  if (!match) return null;
  const word = match.length > 2 ? match[2] : match[1];
  return ORDINALS[word] ?? Number(match[1]);
}

// The site items that can be read again by their own reference.
const SITE_REF = /^(?:spatial_model|product:book|els_records):/;
const cleanLabel = (value) => String(value || "").replace(/\s+/g, " ").trim().slice(0, 120);

// The same items, in the same order, as the evidence appendix under an answer.
function evidenceItems(summary) {
  const calculations = Array.isArray(summary?.calculations) ? summary.calculations : [];
  const rows = [
    // A row of a compared pair keeps its method and its other side, so pointing at it asks about both.
    ...calculations.map((item) => ({ label: item?.expression, value: item?.value,
      ...(item?.partner ? { method: item.method, partner: cleanLabel(item.partner) } : {}) })),
    ...(Array.isArray(summary?.findings) ? summary.findings : []).map((item) => ({ label: item?.label, value: item?.value,
      researchObjectId: item?.researchObjectId, ref: SITE_REF.test(item?.findingId || "") ? item.findingId : "" })),
  ];
  const seen = new Set();
  return rows.flatMap((row) => {
    const label = cleanLabel(row.label);
    const value = Number.isInteger(row.value) && row.value >= 1 && row.value <= 999999 ? row.value : null;
    // One line per method, as the person sees the appendix: the same value in two methods is two items.
    const method = cleanLabel(row.method);
    const researchObjectId = cleanLabel(row.researchObjectId);
    const ref = row.ref || "";
    const key = researchObjectId || ref || `${label}:${value}:${method}`;
    if (!label || seen.has(key)) return [];
    seen.add(key);
    return [{ label, value, ...(method ? { method } : {}), ...(row.partner ? { partner: row.partner } : {}),
      ...(researchObjectId ? { researchObjectId } : {}), ...(ref ? { ref } : {}) }];
  }).slice(0, MAX_ITEMS);
}

// A question the server's own grammar accepts as one explicit subject. A long source sentence is not
// an expression; it is reached through its number.
function explicitQuestion(item) {
  // A stored finding or a site item is a statement, not an expression: the question asks about it, and the server reads it again.
  if (item.researchObjectId || item.ref) {
    return item.value == null ? { question: `הסבר את ${item.label}`, label: item.label }
      : { question: `מה זה ${item.value}`, label: item.label };
  }
  if (item.partner && item.method) {
    const question = `מה הקשר בין ${item.label} לבין ${item.partner} בשיטת ${item.method}`;
    const request = resolveRazielCanonicalRequest(question);
    if (request.status === "resolved" && request.subjects[0]?.label === item.label && request.requested_method === item.method) {
      return { question, label: item.label };
    }
  }
  if (item.label.split(" ").length <= 5 && /[א-ת]/u.test(item.label)) {
    const question = `בדוק את ${item.label} בכל השיטות`;
    const request = resolveRazielCanonicalRequest(question);
    if (request.kind === "expression" && request.status === "resolved" && request.subjects[0]?.label === item.label) {
      return { question, label: item.label };
    }
  }
  return item.value == null ? null : { question: `מה זה ${item.value}`, label: String(item.value) };
}

function clarify(items) {
  const list = items.map((item, index) => `${index + 1}. ${item.label}${item.method ? ` · ${item.method}` : ""}${item.value == null ? "" : ` = ${item.value}`}`).join("\n");
  return {
    type: "finding_clarify",
    items,
    message: `לא ברור לאיזה ממצא הכוונה. אלה הממצאים האחרונים שנבדקו בשיחה:\n${list}\n\nאפשר לכתוב למשל „הממצא השני”, או את הביטוי עצמו.`,
  };
}

function numberedLine(text, position) {
  const answer = String(text || "").split("\n🔎")[0];
  const lines = answer.split("\n").map((line) => /^\s*(?:\*\*)?(\d{1,2})[.)]\s+(.*)$/.exec(line)).filter(Boolean);
  if (!lines.length) return null;
  const line = lines.find((match) => Number(match[1]) === position);
  return { text: line ? line[2] : "" };
}

// "מה המקור?" after an answer is about the finding that answer showed, so that row is read again by its identity.
const SOURCE_QUESTION = /^(?:ו?מה\s+המקור(?:\s+(?:לזה|של\s+זה|של\s+הממצא))?|מאיפה\s+(?:זה|זו|הממצא)(?:\s+(?:לקוח|מגיע))?|מי\s+(?:אמר|כתב|מצא)\s+את\s+זה)$/u;

function sourceReference(question, thread) {
  if (!SOURCE_QUESTION.test(normalize(question))) return null;
  const last = (Array.isArray(thread) ? thread : []).findLast((message) => message?.role === "raziel");
  const items = evidenceItems(last?.evidenceSummary).filter((item) => item.researchObjectId || item.ref);
  if (items.length !== 1) return items.length ? clarify(items) : null;
  const [item] = items;
  return { type: "resolved", ...explicitQuestion(item), ...(item.researchObjectId ? { researchObjectId: item.researchObjectId } : {}),
    ...(item.ref ? { ref: item.ref } : {}) };
}

export function resolveRazielFindingReference(question, thread) {
  const position = razielReferencedPosition(question);
  if (position == null) return sourceReference(question, thread);
  const answers = (Array.isArray(thread) ? thread : []).filter((message) => message?.role === "raziel").reverse();
  const last = answers[0];
  if (!last) return null;
  // After a clarification the listed items are what the person sees and counts.
  const listed = Array.isArray(last.findingClarify?.items) ? last.findingClarify.items : null;
  const items = listed || evidenceItems(last.evidenceSummary);
  if (!items.length) {
    // The latest answer showed no findings (for example it failed): an earlier list is offered, never picked from.
    const earlier = answers.map((message) => evidenceItems(message.evidenceSummary)).find((rows) => rows.length);
    return earlier ? clarify(earlier) : null;
  }

  const numbered = listed ? null : numberedLine(last.text, position);
  let matches;
  if (numbered) {
    const byLabel = items.filter((item) => numbered.text.includes(item.label));
    const numbers = new Set(numbered.text.match(/\d+/g) || []);
    matches = byLabel.length ? byLabel : items.filter((item) => item.value != null && numbers.has(String(item.value)));
  } else {
    // Items are counted by position only when the person can see them as a list.
    const visible = listed != null || String(last.text || "").includes("\n• ");
    matches = visible && items[position - 1] ? [items[position - 1]] : [];
  }
  const explicit = matches.length === 1 ? explicitQuestion(matches[0]) : null;
  return explicit ? { type: "resolved", ...explicit, ...(matches[0].researchObjectId ? { researchObjectId: matches[0].researchObjectId } : {}),
    ...(matches[0].ref ? { ref: matches[0].ref } : {}) } : clarify(items);
}
