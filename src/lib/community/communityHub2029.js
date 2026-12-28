// Royal Community hub (337, stage C continuation). A PROJECTION over existing sources only:
// no store, no identity, no like or reply mechanism of its own. Discussion identity stays the
// research_contributions message UUID (communityDiscussion2029.js). Nothing here writes.
import { cipherSubject, findingSubject, sourceSubject, catalogSubject, mailSubject } from "./communityDiscussion2029.js";
import { GROUP_SOURCE_CHANNELS, redactGroupText } from "../research/worldGroupSource.js";
import { publicCreditName, SYSTEM_BYLINE } from "../publicIdentity.js";

// One community. A category is an INTERNAL source filter (the existing public source groups), never a separate space and never a
// second copy of the material: "all" is one chronological stream. Zion's mail belongs to "gilui-yomi" (owner, 19.12.2026).
export const HUB_CATEGORIES = Object.freeze(Object.entries(GROUP_SOURCE_CHANNELS));
export const COMMUNITY_MAIL_READER = "community_mail_arrivals_v1";
const MAIL_BASES = new Set(["verified_webhook", "owner_curated_source_email", "owner_attested_archive"]);
const clean = v => v == null ? "" : String(v).trim();
// The site's own identity (contributor "sod1820" and its merged alias, ledger decision 35dc8055) is always shown as the one public credit (SYSTEM_BYLINE);
// the owner's personal name is never shown in the community (owner decision 19.12). Content of another writer that merely passed
// through that mailbox is never attributed to the system: system-slug MAIL is not admitted at all (mailRowToHubRaw).
export const SYSTEM_SLUGS = Object.freeze(["r-b6ce542a2b0747498aba532c886f6de7", "openweb-u-3kub1womg6wz"]);
export const SYSTEM_CREDIT = SYSTEM_BYLINE;
const PRIVATE_NAME = /yosi\s*viner|יוסי\s*וינר/i;
export function creditFor(slug, name) {
  if (SYSTEM_SLUGS.includes(clean(slug))) return SYSTEM_CREDIT;
  const text = clean(name).replace(/^["'“”״]+|["'“”״]+$/g, "").trim();
  // The owner is never named in public (publicIdentity.js); the stored row is not changed.
  return PRIVATE_NAME.test(text) ? SYSTEM_CREDIT : publicCreditName(text);
}
// Second line over the server reader: re-redacts, keeps the original thread identifiers, and drops any row without the
// server's approved-writer slug and a recognised sender basis. An unknown category keeps the mail in the stream, uncategorised.
export const MAIL_BASIS_LABELS = Object.freeze({
  verified_webhook: "מייל מאומת", owner_curated_source_email: "מייל מארכיון שנבדק",
  owner_attested_archive: "ארכיון היסטורי · הכותב אושר, חתימת השולח לא נבדקה",
});
const MAIL_ID = /^\d{1,12}$/;
export function mailRowToHubRaw(row) {
  if (!row?.id || !MAIL_ID.test(String(row.id)) || !clean(row.contributor_slug) || SYSTEM_SLUGS.includes(clean(row.contributor_slug)) || !MAIL_BASES.has(clean(row.proof_basis))) return null;
  // No value filter: a short reply or an image-only mail (the message is its subject) is still part of the conversation.
  const text = redactGroupText(row.body, { maxLength: 4000 }) || redactGroupText(row.subject, { maxLength: 200 });
  if (!text) return null;
  const category = Object.hasOwn(GROUP_SOURCE_CHANNELS, clean(row.category)) ? clean(row.category) : null;
  const ref = id => "inbound_emails:" + id;
  return {
    kind: "mail_message", mailProof: true, visibility: "public", sourceRef: ref(row.id),
    parentRef: row.parent_id != null && MAIL_ID.test(String(row.parent_id)) ? ref(row.parent_id) : null,
    threadKey: /^[0-9a-f]{32}$/.test(clean(row.thread_key)) ? clean(row.thread_key) : null,
    title: redactGroupText(row.subject, { maxLength: 200 }), text, credit: creditFor(row.contributor_slug, row.contributor_name) || clean(row.contributor_slug), creatorSlug: clean(row.contributor_slug),
    source: category ? GROUP_SOURCE_CHANNELS[category] : "מייל", category, arrivalAt: row.created_at,
    proofBasis: clean(row.proof_basis), forwardedBy: row.forwarded_by_name ? creditFor(null, row.forwarded_by_name) : null,
  };
}
export async function fetchCommunityMailArrivals({ limit = 20, before = null, rpc } = {}) {
  const call = rpc || (await import("../supabase.js")).supabase.rpc.bind((await import("../supabase.js")).supabase);
  const { data, error } = await call(COMMUNITY_MAIL_READER, { p_limit: Math.min(40, Math.max(1, Number(limit) || 20)), p_before: before });
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map(mailRowToHubRaw).filter(Boolean).map(hubItem).filter(Boolean);
}

export const HUB_KINDS = Object.freeze({
  group_message: "הודעת קבוצה", channel_update: "עדכון ערוץ", mail_message: "מייל", recording: "הקלטה",
  transcript: "תמלול", owner_material: "חומר שהוכנס", finding: "ממצא", cipher: "צופן", post: "פוסט",
});
export const HUB_FILTERS = Object.freeze([
  ["all", "הכול"], ["groups", "קבוצות"], ["channels", "ערוצים"], ["mail", "מיילים"],
  ["recordings", "הקלטות ותמלולים"], ["mine", "החומר שלי"],
]);
const FILTER_KINDS = Object.freeze({
  groups: ["group_message"], channels: ["channel_update"], mail: ["mail_message"],
  recordings: ["recording", "transcript"], mine: ["owner_material"],
});
const VISIBILITY = new Set(["public", "members", "admin"]);

// Source, credit and privacy travel with the item. A row without a source reference is not shown at all.
export function hubItem(raw) {
  if (!raw || typeof raw.sourceRef !== "string" || !raw.sourceRef || !HUB_KINDS[raw.kind]) return null;
  // Owner decisions 6d29b53a / 295ba439 / 7a384e3a: on a group source row, status "private" is the operational
  // research_first intake state, not privacy. The server proof (groupProof) is what admits it; only a real hold hides it.
  const proven = raw.kind === "group_message" && raw.groupProof === true;
  if (raw.state === "held" && raw.kind !== "mail_message") return null;
  if (raw.state === "private" && !proven && raw.kind !== "mail_message") return null;
  // Owner decision 19.12.2026: research emails of already-approved writers appear in the public community, in the same
  // stream and threads as group messages, without per-mail approval. The authority is the SERVER proof (mailProof ===
  // true: approved writer + verified sender, produced by the public reader), never the client. An explicit privacy
  // exclusion always wins; an old "held" no longer blocks a proven approved-writer mail. Anything else stays admin-only.
  const mailKind = raw.kind === "mail_message";
  const mailProven = mailKind && raw.mailProof === true && raw.mailExcluded !== true;
  const visibility = mailKind ? (mailProven && raw.visibility === "public" ? "public" : "admin") : VISIBILITY.has(raw.visibility) ? raw.visibility : "admin"; // unknown = most restrictive
  return Object.freeze({
    id: raw.kind + ":" + raw.sourceRef, kind: raw.kind, sourceRef: raw.sourceRef,
    title: String(raw.title || "").trim(), text: String(raw.text || ""), credit: creditFor(raw.creatorSlug, raw.credit),
    source: String(raw.source || "").trim(), arrivalAt: Number.isFinite(Date.parse(raw.arrivalAt)) ? new Date(raw.arrivalAt).toISOString() : null,
    visibility, threadKey: raw.threadKey || null, parentRef: raw.parentRef || null, lang: raw.lang || "he",
    subject: raw.subject || null, mediaRef: raw.mediaRef || null,
    // Two separate axes: the community shows every proven, authorized group writer; "worldFeed" only marks the
    // four writers admitted to the general world stream, and is not a community filter.
    worldFeed: raw.worldFeedWriter === true,
    category: Object.hasOwn(GROUP_SOURCE_CHANNELS, raw.category || "") ? raw.category : null,
    proofBasis: mailKind && MAIL_BASES.has(raw.proofBasis) ? raw.proofBasis : null,
    forwardedBy: mailKind && raw.forwardedBy ? String(raw.forwardedBy).trim() : null,
    mail: mailKind ? Object.freeze({ proof: mailProven, excluded: raw.mailExcluded === true, legacyHeld: raw.state === "held", parentProven: Boolean(raw.parentRef), projection: raw.mailProjection || null }) : null,
  });
}

// Public path of an email (same stream and threads as groups): the server must prove an approved writer and a
// verified sender, and there must be no explicit privacy exclusion. Returns blockers (empty = shown publicly).
export function mailPublicPath(item) {
  if (!item || item.kind !== "mail_message" || !item.mail) return ["not-mail"];
  const blockers = [];
  if (item.mail.excluded) blockers.push("privacy-excluded");
  else if (!item.mail.proof) blockers.push("not-approved-writer");
  return blockers;
}
export const MAIL_BLOCKERS = Object.freeze({
  "not-approved-writer": "כותב שאינו ברשימת המאושרים או שולח לא מאומת", "privacy-excluded": "החרגת פרטיות מפורשת", "not-mail": "אינו מייל",
});

// Mail threads are grouped only by a proven parent reference, never by subject line or sender.
export function threadMails(items) {
  const byRef = new Map(items.filter(i => i.kind === "mail_message").map(i => [i.sourceRef, i]));
  const rootOf = item => {
    // The server's opaque thread key also groups replies whose parent is not in the mailbox; otherwise only a proven parent links.
    if (item.threadKey) return "thread:" + item.threadKey;
    const seen = new Set();
    let cur = item;
    while (cur.parentRef && byRef.has(cur.parentRef) && !seen.has(cur.sourceRef)) { seen.add(cur.sourceRef); cur = byRef.get(cur.parentRef); }
    return cur.sourceRef;
  };
  const threads = new Map();
  for (const item of byRef.values()) {
    const root = rootOf(item);
    (threads.get(root) || threads.set(root, []).get(root)).push(item);
  }
  return [...threads.entries()].map(([root, mails]) => ({ root, mails: mails.sort((a, b) => Date.parse(a.arrivalAt) - Date.parse(b.arrivalAt)) }));
}

// viewer: { admin: boolean, member: boolean }. Permissions only narrow; the server remains authoritative.
export function hubVisible(items, viewer = {}) {
  const level = viewer.admin ? 3 : viewer.member ? 2 : 1;
  const need = { public: 1, members: 2, admin: 3 };
  return items.filter(i => need[i.visibility] <= level);
}

export function selectHub(items, { filter = "all", query = "", viewer = {}, category = null } = {}) {
  const kinds = FILTER_KINDS[filter];
  const term = query.trim().toLowerCase();
  const seen = new Map();
  for (const item of hubVisible(items, viewer)) {
    if (kinds && !kinds.includes(item.kind)) continue;
    if (category && item.category !== category) continue; // internal source filter; the same item, never a copy
    if (term && ![item.title, item.text, item.credit, item.source].some(s => s.toLowerCase().includes(term))) continue;
    seen.set(item.id, item);
  }
  return [...seen.values()].sort((a, b) => (Date.parse(b.arrivalAt) || 0) - (Date.parse(a.arrivalAt) || 0) || a.id.localeCompare(b.id));
}

// Manual add to the reality stream: the stream entry REFERENCES the existing item. Identity is the
// source reference (or the media reference), so the same item can never enter twice, and nothing is
// re-uploaded. This is a dry run: the committed write is a separate, approved server step.
export function streamCandidate(item, existing = []) {
  if (!item) return { ok: false, reason: "no-item" };
  if (item.kind === "mail_message") return { ok: false, reason: "mail-needs-review" };
  if (item.visibility !== "public") return { ok: false, reason: "not-public" };
  if (item.kind === "owner_material" && !item.credit) return { ok: false, reason: "credit-missing" };
  if (!item.sourceRef) return { ok: false, reason: "no-source" };
  const taken = existing.some(e => e.sourceRef === item.sourceRef || (item.mediaRef && e.mediaRef === item.mediaRef));
  if (taken) return { ok: false, reason: "already-in-stream" };
  return { ok: true, entry: Object.freeze({ sourceRef: item.sourceRef, mediaRef: item.mediaRef, kind: item.kind, credit: item.credit, source: item.source, upload: false }) };
}
export const STREAM_REASONS = Object.freeze({
  "not-public": "הפריט אינו ציבורי", "mail-needs-review": "מייל נכנס לזרם רק אחרי בדיקה ידנית", "credit-missing": "חסר קרדיט",
  "already-in-stream": "כבר בזרם — אין הוספה כפולה", "no-source": "אין מקור", "no-item": "לא נבחר פריט",
});

// One discussion identity per item, on every surface. Reuses the existing subject builders.
export function discussionSubject(item) {
  if (!item) return null;
  if (item.kind === "finding") return findingSubject(item.subject);
  if (item.kind === "cipher") return item.subject ? cipherSubject(item.subject.id, item.subject.slug) : null;
  if (item.kind === "channel_update") return sourceSubject(item.subject) || catalogSubject(item.subject);
  if (item.kind === "mail_message") return item.mail?.proof && item.visibility === "public" ? mailSubject(item.sourceRef) : null;
  return null; // other kinds show their thread only through an existing, proven root
}

// Preparation for the "כאן" panel: which context the user is in, as data. The panel itself is not changed here.
export function hereContext(pathname = "/", search = "") {
  const params = new URLSearchParams(search);
  const seg = pathname.split("/").filter(Boolean);
  const base = { scope: "site", surface: seg[0] || "home", filter: "all", subjectRef: null };
  if (seg[0] === "post" && seg[1]) return { ...base, scope: "post", subjectRef: "post:" + decodeURIComponent(seg[1]), filter: "channels" };
  if (seg[0] === "world" && params.get("finding")) return { ...base, scope: "finding", subjectRef: "finding:" + params.get("finding") };
  if (seg[0] === "community") return { ...base, scope: "community", filter: params.get("group") ? "groups" : "all" };
  if (seg[0] === "codes" || seg[0] === "els") return { ...base, scope: "cipher", subjectRef: seg[1] ? "cipher:" + seg[1] : null };
  return base;
}
