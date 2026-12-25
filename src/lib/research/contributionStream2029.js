// 337 · תרומה מאושרת של חוקר כתיעוד של הזרם: אותה רשומה (research_contributions:<id>), עם המילים והקרדיט של מי שכתב. קריאה בלבד, בלי העתקה ובלי אישור.
// תגובה אינה תרומה ואינה נכנסת לכאן. גם תרומה שאין בה ביטוי שהמנוע נתן לו את המספר שלידו נשארת במקומה, ואינה עולה לזרם.
import { stripHtml } from "../format.js";
import { SYSTEM_BYLINE, publicAuthorName, publicCreditName } from "../publicIdentity.js";
import { insightSums2029 } from "./insight2029.js";
import { redactGroupText } from "./worldGroupSource.js";

export const CONTRIBUTION_KINDS_2029 = Object.freeze({ "חידוש": "תובנה", "תצפית": "רמז", "מקור": "תיעוד", "קשר": "קשר", "גימטריה": "גימטריה", gematria: "גימטריה" });
const FIELDS = "id,parent_id,created_at,author_name,intent,origin,status,title,body,deleted_at,thread_hidden_at";
const ISRAEL_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });

/** שורות התאריך והמקור נכתבות בסוף, אחרי שורה ריקה. הן מופרדות כאן מהמילים של הכותב, ותאריך שאינו תאריך נשאר כפי שנכתב. */
export function contributionParts2029(body) {
  const lines = String(body ?? "").replace(/\r/g, "").trimEnd().split("\n"), more = {};
  while (lines.length) {
    const [, name, value] = /^(תאריך האירוע|מקור):\s*(\S.*)$/u.exec(lines.at(-1).trim()) || [];
    if (!name || more[name]) break;
    more[name] = value.trim(); lines.pop();
  }
  const [, d, m, y] = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(more["תאריך האירוע"] || "") || [], iso = d ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : /^\d{4}-\d\d-\d\d$/.exec(more["תאריך האירוע"] || "")?.[0];
  const real = iso && !Number.isNaN(Date.parse(`${iso}T00:00:00Z`)) && new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso ? iso : null;
  return { words: lines.join("\n").trim(), event: real, eventText: real ? null : more["תאריך האירוע"] || null, source: more["מקור"] || null };
}

export function contributionDoc2029(row) {
  const kind = CONTRIBUTION_KINDS_2029[row?.intent], credit = publicAuthorName(row?.author_name) === SYSTEM_BYLINE ? "" : publicCreditName(row?.author_name); // רשומה של המערכת עצמה אינה תרומת חוקר
  if (!kind || !credit || row.status !== "approved" || row.parent_id || row.deleted_at || row.thread_hidden_at || row.origin === "openweb") return null;
  const clean = (text) => redactGroupText(stripHtml(String(text || "").replace(/\*/g, "")), { maxLength: 4000 }).trim();
  const { words, event, eventText, source } = contributionParts2029(row.body);
  const text = words.split("\n").map(clean).join("\n").replace(/\n{3,}/g, "\n\n").trim(), title = clean(row.title), values = [...new Set(insightSums2029(`${title}\n${text}`).map((sum) => sum.value))];
  if (!text || !values.length) return null;
  const added = ISRAEL_DAY.format(new Date(row.created_at));
  return { id: row.id, ids: [row.id], ref: `research_contributions:${row.id}`, url: null, thumbUrl: null, href: null, name: title, description: text, credit, contribution: kind, sourceLine: source ? clean(source) : null, eventText: eventText ? clean(eventText) : null,
    source: "contribution", kind: "gematria", primaries: values.slice(0, 1), values, tags: [], rated: false, chosenFor: [], arrived: row.created_at, galleries: [], anchors: [],
    date: event ? { iso: event, year: event.slice(0, 4), label: event.split("-").reverse().join("."), basis: "תאריך האירוע", rank: 3 } : { iso: null, year: null, label: "", basis: `נוסף ${added.split("-").reverse().join(".")}`, rank: 0 } };
}

export async function readContributionDocs2029(client, { limit = 24 } = {}) {
  const { data, error } = await client.from("research_contributions").select(FIELDS).eq("status", "approved").is("parent_id", null).is("deleted_at", null).is("thread_hidden_at", null)
    .in("intent", Object.keys(CONTRIBUTION_KINDS_2029)).or("origin.is.null,origin.neq.openweb").like("body", "%=%").order("created_at", { ascending: false }).order("id").limit(limit);
  if (error || !Array.isArray(data)) throw error || new Error("invalid_response");
  return data.map(contributionDoc2029).filter(Boolean);
}
