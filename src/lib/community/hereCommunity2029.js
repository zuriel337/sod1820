// "כאן · קהילה אחת" (ZURIEL 25.12.2026, 337): taking part from wherever the reader stands. This module holds the rules only: which place this is, which kinds may be
// sent there now, and how one addition becomes ONE research_contributions row through the existing add_contribution. No store, no table, no reader of its own:
// reading is readPlaceRows, one writer is addContribution, removal is the community's own delete, and a picture goes up through the community's own upload.
// Every kind except a plain comment waits for approval on the server (add_contribution stores it "pending"); nothing here can publish it.
import { DISCUSSION_ORIGIN, LIKE_ANCHOR, placeSubject, placeWritable, roomRow } from "./communityDiscussion2029.js";
import { discussionHref } from "./communityHierarchy2029.js";
import { publicSpeakerName } from "../publicIdentity.js";
import { POST_COMMENT_MAX } from "../../components/experience2029/postComments2029.js";

// id = the reader's choice; intent = the stored kind (research_contributions.intent). A picture is a source note that carries an image.
export const HERE_KINDS = Object.freeze([
  { id: "say", intent: "תגובה", label: "תגובה", icon: "conversation", ask: "מה דעתך?", live: true },
  { id: "hint", intent: "תצפית", label: "רמז", icon: "discovery", ask: "מה מתגלה כאן?" },
  { id: "gem", intent: "גימטריה", label: "גימטריה", icon: "number", ask: "מה רואים בשוויון הזה?" },
  { id: "insight", intent: "חידוש", label: "תובנה", icon: "spark", ask: "מה התחדש לך?" },
  { id: "image", intent: "מקור", label: "תמונה", icon: "gallery", ask: "מה רואים בתמונה?" },
  { id: "doc", intent: "מקור", label: "תיעוד", icon: "books", ask: "מה קרה?" },
  { id: "link", intent: "קשר", label: "קשר", icon: "graph", ask: "מה מחבר ביניהם?" },
].map(Object.freeze));
export const hereKind = id => HERE_KINDS.find(kind => kind.id === id) || HERE_KINDS[0];

// What may be sent to a place NOW. A post already takes a plain comment on the live site (transport.js + PostCommentComposer2029); everything else opens for a place type
// only together with its server guard (PLACE_WRITE in placeContributionPolicy2029, one reviewed commit after the approved SQL).
export function openKinds(place) {
  if (!placeSubject(place?.type, place?.id)) return [];
  if (placeWritable(place.type)) return HERE_KINDS;
  return place.type === "post" ? HERE_KINDS.filter(kind => kind.live) : [];
}

const segment = (path, base) => {
  const found = new RegExp("^/(?:2029/)?" + base + "/([^/?#]+)").exec(path);
  if (!found) return null;
  try { return decodeURIComponent(found[1]); } catch { return null; }
};
const asNumber = value => /^[1-9]\d{0,6}$/.test(String(value ?? "")) ? String(value) : null;
export const isPersonalPath = path => /^\/(?:2029\/me|life-journey|me)(?:[/?#]|$)/.test(String(path || ""));

// Where the reader stands, from the address and the frame's own context. A page with no public subject (the calculator, the hall) stands on the number in focus.
export function placeHere({ surface, context, href = "", focus = null } = {}) {
  const path = String(href), subject = context?.subject;
  if (isPersonalPath(path) || surface === "control") return null;
  const made = (type, id, label) => { const place = placeSubject(type, id); return place ? { ...place, label } : null; };
  if (surface === "post") return subject?.type === "post" ? made("post", subject.id, "הפוסט הזה") : null;
  const number = asNumber(segment(path, "number"));
  if (number) return made("number", number, "המספר " + number);
  const topic = segment(path, "topic");
  if (topic) return made("topic", topic, subject?.type === "topic" && subject.label || "הנושא הזה");
  const book = segment(path, "book") || (subject?.type === "book" && /^book:/.test(subject.id || "") ? subject.id.slice(5) : null);
  if (book) return made("book", book, subject?.type === "book" && subject.label || "הספר הזה");
  const value = asNumber(focus?.value);
  return value ? made("number", value, "המספר " + value) : null;
}

const text = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const line = (label, value) => value ? "\n" + label + ": " + value : "";
const EMPTY = Object.freeze({ body: "", phrase: "", method: "", source: "", credit: "", when: "", to: "" });
export const emptyHereDraft = () => ({ ...EMPTY });

// One addition → the ten existing fields of add_contribution, or the one thing still missing, in the reader's words.
// `value` is the number the site's own engine gave for the phrase; the reader never types it, and the server and the approver check it again.
export function composeHere(kindId, draft, { place, about = null, value = null, image = null } = {}) {
  const kind = hereKind(kindId), d = { ...EMPTY, ...draft };
  const missing = (field, message) => ({ error: message, field });
  if (!openKinds(place).includes(kind)) return missing("kind", "הכתיבה הזאת עוד לא נפתחה במקום הזה.");
  const phrase = text(d.phrase, 120), source = text(d.source, 300), credit = text(d.credit, 80), when = /^\d{4}-\d{2}-\d{2}$/.test(d.when) ? d.when : "", to = text(d.to, 160), body = String(d.body || "").trim();
  if (kind.id === "gem") {
    if (!phrase) return missing("phrase", "כותבים קודם את הביטוי.");
    if (!Number.isSafeInteger(value) || value <= 0 || !d.method) return missing("phrase", "כדי לחשב צריך אותיות בעברית.");
  }
  if (kind.id === "image" && !image) return missing("image", "בוחרים קודם תמונה.");
  if (kind.id === "image" && !credit) return missing("credit", "כותבים מי צילם, כדי שהקרדיט יהיה נכון.");
  if (kind.id === "link" && !to) return missing("to", "כותבים או בוחרים למה זה מתחבר.");
  if (kind.id === "doc" && !source) return missing("source", "תיעוד צריך מקור או קישור.");
  if (!body) return missing("body", "כותבים קודם כמה מילים.");
  const where = kind.id !== "say" && kind.id !== "gem" && about?.expression
    ? [text(about.expression, 120), text(about.method, 40), Number.isSafeInteger(about.value) ? about.value : null].filter(Boolean).join(", ") : "";
  // The writer's words first, untouched; then an empty line and the fixed lines a reader can separate (agreed with the World's reader). A line with nothing in it is not written.
  const facts = kind.id === "say" ? "" : line("על", where) + (kind.id === "link" ? line("מתחבר אל", to) : "") + (kind.id === "image" ? line("צילום", credit) : "")
    + (["doc", "image"].includes(kind.id) ? line("תאריך האירוע", when) : "") + (kind.id === "image" ? "" : line("מקור", source));
  const full = body + (facts ? "\n" + facts : "");
  if (Array.from(full).length > POST_COMMENT_MAX) return missing("body", "הטקסט ארוך מדי. אפשר עד " + POST_COMMENT_MAX.toLocaleString("en") + " תווים.");
  return { payload: { intent: kind.intent, origin: DISCUSSION_ORIGIN, body: full, targetType: place.type, targetId: place.id,
    gematriaClaim: kind.id === "gem" ? { value, claim: phrase, method: d.method } : null, imageUrl: kind.id === "image" ? image : null } };
}

// The writer's own additions that still wait. RLS returns them to their writer only; the filter on the account keeps an administrator's view the same as a member's.
export async function readOwnWaiting(place, client, userId) {
  if (!placeSubject(place?.type, place?.id) || !userId) return [];
  const { data, error } = await client.from("research_contributions")
    .select("id,parent_id,origin,target_type,target_id,status,deleted_at,thread_hidden_at,research_state,intent,author_name,title,body,image_url,gematria_claim,reactions,created_at")
    .eq("author_user_id", userId).eq("origin", DISCUSSION_ORIGIN).eq("target_type", place.type).eq("target_id", place.id).eq("status", "pending")
    .is("deleted_at", null).is("thread_hidden_at", null).order("created_at", { ascending: false }).limit(50);
  if (error || !Array.isArray(data)) return [];
  return data.filter(row => row.status === "pending" && row.research_state !== LIKE_ANCHOR)
    .map(row => roomRow({ ...row, status: "approved" }, place)).filter(Boolean).map(row => ({ ...row, author: publicSpeakerName(row.author), waiting: true, likes: 0 }));
}

// The same words sent twice within a day are ONE record: the database answers with the first one. When that one stands in another place, nothing was added here,
// and the writer hears it instead of "sent". An answer that did not arrive says nothing.
export async function landedElsewhere(id, place, client) {
  try {
    const { data, error } = await client.from("research_contributions").select("target_type,target_id").eq("id", id).maybeSingle();
    return !error && !!data && !(data.target_type === place.type && String(data.target_id) === place.id);
  } catch { return false; }
}

// What the reader is writing now survives a refresh on this device, for this account and this place only, for a week. Text only; a chosen picture is not kept.
const DRAFT = "sod2029:here-draft", WEEK = 7 * 86400000;
const box = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function loadHereDraft(userId, place, { store = box(), now = Date.now() } = {}) {
  try {
    const saved = JSON.parse(store?.getItem(DRAFT) || "null");
    if (!saved) return null;
    if (!(saved.at <= now + 60000 && now - saved.at < WEEK)) { store.removeItem(DRAFT); return null; }
    if (!userId || saved.user !== userId || saved.type !== place?.type || saved.id !== place?.id) return null;
    const fields = emptyHereDraft();
    for (const key of Object.keys(fields)) if (typeof saved.fields?.[key] === "string") fields[key] = saved.fields[key].slice(0, POST_COMMENT_MAX);
    return { kind: hereKind(saved.kind).id, fields };
  } catch { return null; }
}
export function saveHereDraft(userId, place, kind, fields, { store = box(), now = Date.now() } = {}) {
  try {
    if (!userId || !place) return;
    if (!Object.values(fields).some(value => String(value).trim() && value !== fields.method)) { store?.removeItem(DRAFT); return; }
    store?.setItem(DRAFT, JSON.stringify({ user: userId, type: place.type, id: place.id, kind, fields, at: now }));
  } catch { /* the text stays on the screen */ }
}
export function clearHereDraft({ store = box() } = {}) { try { store?.removeItem(DRAFT); } catch { /* nothing kept */ } }

// A member's heart: the community's own named like, on or off; the count and "is it mine" come from the community's own batched summary (communityLikeSummaries).
export async function setMemberLike(id, on, client) {
  const { error } = await client.rpc("toggle_contribution_reaction", { p_id: id, p_emoji: "👍", p_visitor: "community-registered-like:" + (on ? "on" : "off") });
  if (error) throw error;
}

// The exact thread, through the door that belongs to it (communityHierarchy2029.js). Without a subject it is the classic chat, as it always was; a place comment opens in
// קהילת הרמז once that door is open, and in the classic chat, at the same thread, until then.
export const communityThreadHref = (id, subject, options) => discussionHref(id, subject, options);
// The database refuses a number whose page is not public yet. The reader hears it before writing, from the same admission the number page itself reads.
// An answer that did not arrive closes nothing: the server decides at send time.
export async function placeStillClosed(place, client) {
  if (place?.type !== "number") return false;
  try { const { data, error } = await client.rpc("is_number_indexable", { p_value: Number(place.id) }); return !error && data === false; } catch { return false; }
}

export function sendFailure(error) {
  const reason = [error?.message, error?.error, error?.code].filter(Boolean).join(" ");
  return /rate_limited/.test(reason) ? "נשלחו כבר כמה תגובות בשעה האחרונה. אפשר לנסות שוב מאוחר יותר."
    : /client_timeout/.test(reason) ? "השרת לא ענה בזמן. מה שכתבת נשאר כאן."
    : /account_required|AUTH_REQUIRED|42501/.test(reason) ? "צריך להתחבר מחדש כדי לשלוח. מה שכתבת נשאר כאן."
    : /denied|not_public|unavailable|403|503/.test(reason) ? "אי אפשר להוסיף כאן כרגע. מה שכתבת נשאר כאן."
    : "השליחה לא הצליחה. מה שכתבת נשאר כאן, ואפשר לנסות שוב.";
}
