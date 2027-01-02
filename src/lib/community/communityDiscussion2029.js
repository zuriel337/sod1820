// Stage C is a projection of research_contributions. Subject identity selects
// roots only. All descendants and reactions still belong to the message UUID.
import { PLACE_WRITE } from "./placeContributionPolicy2029.js";
import { cipherWriteOpen } from "./cipherCommentGate2029.js";
import { groupRowEligible, mailRowEligible, REALITY } from "./communityGroupStream2029.js";
import { COMMUNITY_THREAD_UUID as UUID } from "./communityThreadFocus.js";
import { fetchCommunityMessagePath, fetchCommunityReply, fetchCommunityThread, publishCommunityMessage } from "./communityArchive.js";
import { RESEARCH_VERIFIED_PUBLIC_STATUSES } from "../research/researchObjectPresentation.js";
import { normalizePostCommunityComment, POST_COMMENT_MAX, POST_COMMENT_ORIGIN } from "../../components/experience2029/postComments2029.js";
import { addContribution } from "../contributions.js";
import { appendMessageQuote, appendMessageText } from "./messageFormatting.js";
import { publicSpeakerName } from "../publicIdentity.js";

const valid = id => typeof id === "string" && UUID.test(id);
const subject = (type, id, extra) => valid(id) ? { type, id, ...extra } : null;
const sourceId = ref => typeof ref === "string" && ref.startsWith("channel_updates:") ? ref.slice("channel_updates:".length) : null;
const kinds = new Set(["channel_update", "research_object", "els", "inbound_email"]);
const mailId = id => typeof id === "string" && /^\d{1,12}$/.test(id);

// ── Places of the site (ZURIEL 24.12.2026, one comment system for the whole palace; packages 12, 14, 18) ─────────────────────────────
// A PLACE is a public page (a number, a post, a topic, a book, a journey or one of its stations), not one source message: its room holds many threads, rows keep
// target_type/target_id, and every public comment reaches the community through the same research_contributions row, one identity, one thread, shared likes.
// Three separate questions, never one:
//   known(target)       RECOGNITION: is this a subject the readers may look up? (read only)
//   mayAnchor(target)   an invisible like-holding row may be created only for a SOURCE MESSAGE; a place has none (its likes sit on the real comments)
//   placeWritable(type) WRITING into a place is allowed only where this table says so, and the server guard must exist first (see PLACE_WRITE)
// Adding a place type to PLACE_ID therefore grants nothing but reading. The server is the real boundary (transport worker + the proposed row guard); this table
// only keeps an honest client from offering what the server will refuse.
const slugId = id => typeof id === "string" && /^[^/\\?#\s,()"\u0000-\u001f]{1,200}$/.test(id);
const PLACE_ID = Object.freeze({
  __proto__: null,   // a type named "constructor" or "toString" must never resolve to an inherited function
  number: id => typeof id === "string" && /^[1-9]\d{0,6}$/.test(id),
  post: id => typeof id === "string" && /^[1-9]\d{0,9}$/.test(id),
  topic: slugId,
  book: slugId,
  // slug, or slug#station_key (the shape the journeys package fixed); `#` is allowed nowhere else. Replace by parseJourneyCommentTarget once it is in main.
  journey: id => typeof id === "string" && id.split("#").length < 3 && id.split("#").every(slugId),
});
export const PLACE_TYPES = Object.freeze(Object.keys(PLACE_ID));
export const placeSubject = (type, id) => PLACE_ID[type]?.(String(id)) ? { type, id: String(id) } : null;
// Writing: every type is OFF until its server guard is applied and verified (transport.js allowlist + supabase/proposed/.../place-comment-guard). Flipping one is a reviewed commit.
export { PLACE_WRITE };   // the one table, shared with the public gateway (placeContributionPolicy2029.js)
export const placeWritable = type => PLACE_WRITE[type] === true;
const isPlace = target => Boolean(PLACE_ID[target?.type]);
const known = target => isPlace(target) ? PLACE_ID[target.type](target.id) === true
  : kinds.has(target?.type) && (target.type === "inbound_email" ? mailId(target.id) : valid(target.id));
const mayAnchor = target => !isPlace(target) && known(target);

export function findingSubject(row) {
  if (row?.humanGateVerified !== true || !RESEARCH_VERIFIED_PUBLIC_STATUSES.includes(row.publicationState)
      || !row.findingRef || !row.sourceRef || (row.findingHref ?? row.href) !== "/world?finding=" + row.id) return null;
  return subject("research_object", row.id);
}

export function sourceSubject(item) {
  if (mailRowEligible(item)) return mailSubject(item.sourceRef);
  const id = sourceId(item?.sourceRef);
  if (!valid(id)) return null;
  if (groupRowEligible(item)) return subject("channel_update", id, { group:item.sourceGroup.key });
  if (item.channel === REALITY && Number.isFinite(Date.parse(item.arrivalAt))
      && item.sourceKind === "channel_update" && item.publicState === "published_channel_update"
      && item.id === "channel:" + id && (!item.expiresAt || Date.parse(item.expiresAt) > Date.now()))
    return subject("channel_update", id, { group:item.channel });
  return null;
}

// The writer's public catalogue has already discarded non-public rows. Only
// its exact primary occurrence can open a discussion, never a sibling or author.
export function catalogSubject(item) {
  const id = sourceId(item?.sourceRef);
  if (!valid(id) || !["live","approved","published","public","on"].includes(item.publicationState)
      || !item.href?.startsWith("/world?")) return null;
  const refs = new URLSearchParams(item.href.split("?")[1].split("#")[0]).getAll("sourceRef");
  return refs.length === 1 && refs[0] === item.sourceRef ? subject("channel_update",id) : null;
}

// A proven approved-writer mail (public reader community_mail_arrivals_v1) is discussed through the SAME records as every other
// item: research_contributions rows with target_type "inbound_email" and the mail id. No new store; the server reader and
// add_contribution already take any target type. Only a "inbound_emails:<uuid>" source reference opens a subject.
export function mailSubject(ref) {
  const id = typeof ref === "string" && ref.startsWith("inbound_emails:") ? ref.slice("inbound_emails:".length) : null;
  return mailId(id) ? { type: "inbound_email", id } : null; // the mail id is a bigint kept as text in research_contributions.target_id
}

export function cipherSubject(id, slug) {
  return subject("els", id, { slug });
}

export async function readPublicCipherTarget(id, slug, options) {
  if (!valid(id) || typeof slug !== "string" || !slug || slug.length > 250) return null;
  const { fetchPublicLibraryItem2029 } = await import("../research/publicLibraryContinuity2029.js");
  const item = await fetchPublicLibraryItem2029("codes",slug,options);
  return item?.tier === "library" && item.sourceKind === "published_saved_cipher" && item.id === id
    && item.slug === slug && item.sourceRef === "els_records:" + id ? item : null;
}

// Gilui Yomi has one deliberately mapped historical chat. Never manufacture
// a second thread from its title, the author's name or the displayed text.
export function mappedRoot(target, items) {
  if (target?.type !== "channel_update" || !known(target)) return null;
  const matches = items.filter(t => t?.sourceKind === "community_thread"
    && t.publicState === "published_community_thread" && t.sourceGroup?.key === "gilui-yomi"
    && Array.isArray(t.sourceRefs) && t.sourceRefs.includes("channel_updates:" + target.id));
  if (!matches.length) return null;
  const id = matches[0].id?.split(":")[1];
  if (matches.length !== 1 || !valid(id) || matches[0].id !== "community:" + id
      || matches[0].href !== "/community/chat?thread=" + id) throw Error("ambiguous public thread");
  return id;
}

export async function resolveDiscussion(target, client, signal) {
  if (!known(target)) throw Error("unknown subject");
  if (target.type !== "channel_update" || (target.group && target.group !== "gilui-yomi")) return target;
  const { fetchSystemFeedPublicSources2029 } = await import("../research/systemFeedPublicSources2029.js");
  const { items } = await fetchSystemFeedPublicSources2029({client,signal});
  const root = mappedRoot(target, items);
  // Do not offer another root if the public mapping is temporarily missing.
  return { ...target, root, allowNew: false };
}

// A like needs a root row (research_contributions holds every reaction). For a message with no comment yet the server returns, or creates,
// ONE invisible technical anchor (research_state "like_anchor", community_like_anchor_v1, signed-in accounts only) or, when a real root already
// exists, that root ({anchor:false}). The like itself is the existing toggle. Until the function exists in the database the result is {missing:true}.
// "client" must be the signed-in session client: the anonymous public reader carries no account.
export const LIKE_ANCHOR = "like_anchor";
export const DISCUSSION_ORIGIN = POST_COMMENT_ORIGIN;
export async function ensureLikeAnchor(target, client) {
  if (!mayAnchor(target) || target.root) throw Error("unknown subject");
  const {data,error} = await client.rpc("community_like_anchor_v1",{p_target_type:target.type,p_target_id:target.id});
  if (error?.code === "PGRST202") return {missing:true};
  if (error || !valid(data?.id)) throw error || Error("anchor unavailable");
  return {id:data.id,anchor:data.anchor === true};
}

// One click: make sure the like-holding row exists, then record the member's like with the existing named-like toggle (idempotent "on").
export async function likeFirstMessage(target, client) {
  const held = await ensureLikeAnchor(target,client);
  if (held.missing) return held;
  const {error} = await client.rpc("toggle_contribution_reaction",{p_id:held.id,p_emoji:"👍",p_visitor:"community-registered-like:on"});
  if (error) throw error;
  return held;
}

// After the first real comment is published as a root: move the anchor's likes onto that same root. Best effort, idempotent; a failure
// leaves the anchor in place and is retried the next time the discussion opens (the anchor is never shown as a message).
export async function mergeLikeAnchor(target, client) {
  if (!mayAnchor(target) || target.root) return false;
  try {
    const {data,error} = await client.rpc("community_anchor_merge_v1",{p_target_type:target.type,p_target_id:target.id});
    return !error && data === true;
  } catch { return false; }
}

// The anchor exists only to hold likes. Its row is read for the like control, never rendered as a message and never as a deleted one.
export async function readDiscussionAnchor(target, client) {
  if (!mayAnchor(target) || target.root) return null;
  const {data,error} = await client.from("research_contributions").select("id,reactions,origin,target_type,target_id,parent_id,research_state,status,deleted_at,thread_hidden_at")
    .eq("origin",POST_COMMENT_ORIGIN).eq("research_state",LIKE_ANCHOR).eq("target_type",target.type).eq("target_id",target.id)
    .eq("status","approved").is("parent_id",null).is("deleted_at",null).is("thread_hidden_at",null).limit(1);
  if (error || !Array.isArray(data)) return null;
  const row = data[0];
  return row && visible(row) && row.research_state === LIKE_ANCHOR && row.origin === POST_COMMENT_ORIGIN && row.target_type === target.type
    && row.target_id === target.id && row.parent_id === null ? {id:row.id,reactions:row.reactions && typeof row.reactions === "object" ? row.reactions : {}} : null;
}

const visible = row => valid(row?.id) && row.status === "approved" && row.deleted_at === null && row.thread_hidden_at === null;
const fields = "id,parent_id,origin,target_type,target_id,status,deleted_at,thread_hidden_at,research_state";
function approved(client, target, origin) {
  return client.from("research_contributions")
    .select(fields + (origin === "els" ? ",body,author_name,author_user_id,created_at" : ""))
    .eq("origin",origin).eq("target_type",target.type).eq("status","approved")
    .is("deleted_at",null).is("thread_hidden_at",null);
}

export const ROOT_PAGE = 10;
export async function readDiscussionRoots(target, client, offset = 0) {
  if (!known(target)) throw Error("unknown subject");
  if (target.root && !valid(target.root)) throw Error("invalid linked thread");
  if (target.root) return { ids:[target.root], more:false };
  const { data, error } = await approved(client,target,POST_COMMENT_ORIGIN)
    .eq("target_id",target.id).is("parent_id",null).neq("research_state",LIKE_ANCHOR)
    .order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+ROOT_PAGE);
  if (error || !Array.isArray(data)) throw error || Error("discussion unavailable");
  const rows = data.slice(0,ROOT_PAGE).filter(row => visible(row) && row.research_state !== LIKE_ANCHOR && row.origin === POST_COMMENT_ORIGIN
    && row.target_type === target.type && row.target_id === target.id && row.parent_id === null);
  return { ids:[...new Set(rows.map(row => row.id))], more:data.length > ROOT_PAGE };
}

// Keep older ELS comments on their original IDs and reader boundaries. A
// public slug is a read alias only after checking its unique UUID in the library.
export async function readCipherHistory(target, client) {
  if (target?.type !== "els" || !known(target)) return [];
  const aliases = [target.id], slug = target.slug;
  if (typeof slug === "string" && !valid(slug) && /^[^/\\?#\s,()"\u0000-\u001f]{1,200}$/.test(slug)) {
    const { data, error } = await client.from("els_records").select("id,slug")
      .eq("status","published").eq("visibility","public").eq("slug",slug).limit(2);
    if (error) throw error;
    if (data?.length === 1 && data[0].id === target.id && data[0].slug === slug) aliases.push(slug);
  }
  const {data,error} = await approved(client,target,"els").in("target_id",aliases)
    .order("created_at",{ascending:true}).order("id",{ascending:true}).limit(200);
  if (error || !Array.isArray(data)) throw error || Error("history unavailable");
  const byId = new Map(data.filter(r => visible(r) && r.origin === "els" && r.target_type === "els"
    && aliases.includes(r.target_id) && normalizePostCommunityComment(r)).map(r => [r.id,r]));
  return [...byId.values()].filter(row => {
    const path = new Set();
    for (let r = row; r; r = byId.get(r.parent_id)) {
      if (path.has(r.id)) return false;
      path.add(r.id);
      if (r.parent_id === null) return true;
    }
    return false;
  }).map(row => { const c = normalizePostCommunityComment(row); return c ? { ...c, author: publicSpeakerName(c.author) } : c; });
}

export async function readDiscussionRoot(id, client) {
  const row = await fetchCommunityThread(id,{client});
  if (!row || row.id !== id || row.parentId || row.isDeleted || !row.body?.trim()) throw Error("thread unavailable");
  return row;
}

// Recheck the relationship on submit. The normal composer, Auth and transport
// remain authoritative. Never send a second request on failure or mint a mirror.
export async function submitDiscussion(target, { text, parent, root }, client) {
  if (!known(target)) throw Error("unknown subject");
  if (isPlace(target) && !placeWritable(target.type)) throw Error("place writing is not enabled");
  if (target.type === "els" && !cipherWriteOpen()) throw Error("cipher writing is not enabled");
  const body = parent?.quote ? appendMessageText(appendMessageQuote("",parent.quote), text.trim()) : text.trim();
  if (!text.trim() || body.length > POST_COMMENT_MAX) throw Error("invalid message");
  if (parent) {
    if (!valid(parent.id) || !valid(root) || parent.isDeleted) throw Error("invalid parent");
    const path = await fetchCommunityMessagePath(parent.id,{client});
    if (!path || path[0] !== root || path.length >= 30 || new Set(path).size !== path.length) throw Error("thread changed");
    if (target.root) {
      if (target.root !== root) throw Error("wrong thread");
    } else {
      const {data,error} = await approved(client,target,POST_COMMENT_ORIGIN)
        .eq("target_id",target.id).eq("id",root).is("parent_id",null).limit(1);
      const row = data?.[0];
      if (error || !visible(row) || row.research_state === LIKE_ANCHOR || row.id !== root || row.target_id !== target.id
          || row.target_type !== target.type || row.origin !== POST_COMMENT_ORIGIN || row.parent_id !== null) throw Error("wrong subject");
    }
    await readDiscussionRoot(root,client);
    if (path.length > 1) {
      const reply = await fetchCommunityReply(path.at(-2),parent.id,{client});
      if (!reply || reply.isDeleted || !reply.body?.trim()) throw Error("reply unavailable");
    }
    return publishCommunityMessage({body,parentId:parent.id});
  }
  if (target.root || target.allowNew === false) throw Error("reply only");
  // A source message has one discussion; a place holds many conversations.
  if (!isPlace(target) && (await readDiscussionRoots(target,client)).ids.length) throw Error("thread already started");
  return addContribution({intent:"תגובה",origin:POST_COMMENT_ORIGIN,body,targetType:target.type,targetId:target.id});
}

// ── Room projection of ONE record (ZURIEL 25.12.2026, «כאן · קהילה אחת»; 337) ───────────────────────────────────────────────────────
// A contribution that is not a plain comment (a hint, an insight, a source note, a connection, a gematria, a cipher, a picture) is the SAME research_contributions
// row, shown in every place it belongs to, with credit, date and a link to where it was written. The room draws it from this projection; it never stores a copy.
// Display only: whether a kind may be WRITTEN into a place stays with PLACE_WRITE and the server guard, and every kind except «תגובה» reaches the room only
// after approval (add_contribution stores it pending), because the readers below take status = approved only.
// The label names the thing in the reader's words: «רמז» is the label of the stored kind «תצפית», «תובנה» of «חידוש», «תיעוד» of «מקור» («תמונה» when it carries a picture).
export const ROOM_KIND_LABEL = Object.freeze({ __proto__: null, "תצפית": "רמז", "חידוש": "תובנה", "מקור": "תיעוד", "קשר": "קשר", "גימטריה": "גימטריה", "צופן": "צופן",
  "שאלה": "שאלה", "השערה": "השערה", "תיקון": "תיקון" });
export const roomKindLabel = intent => (typeof intent === "string" ? ROOM_KIND_LABEL[intent] : null) || null;

// A picture is shown only when it is a public object of this project's Storage over https: no other host, no credentials, no port, no local or data URL.
const STORAGE_HOST = "linswmnnkjxvweumprav.supabase.co";
export function roomImageUrl(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 2000) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && url.hostname === STORAGE_HOST && !url.username && !url.password && !url.port
      && url.pathname.startsWith("/storage/v1/object/public/") ? url.href : null;
  } catch { return null; }
}
const clip = (value, max) => typeof value === "string" && value.trim() ? Array.from(value.trim()).slice(0, max).join("") : null;
// gematria_claim is {value, claim, method}; only what a reader can read is kept, and a claim without a finite value is not shown as a number.
export function roomGematria(claim) {
  if (!claim || typeof claim !== "object" || Array.isArray(claim)) return null;
  const value = Number(claim.value), line = clip(claim.claim, 300), method = clip(claim.method, 80);
  const shown = Number.isFinite(value) && Number.isInteger(value) && value >= 0 ? value : null;
  return shown === null && !line ? null : { value: shown, claim: line, method };
}
const likesOf = reactions => {
  const r = reactions && typeof reactions === "object" ? reactions : {};
  const legacy = Number(r.likes), added = Number(r.community_likes);
  return (Number.isFinite(legacy) && legacy > 0 ? legacy : 0) + (Array.isArray(r["👍"]) ? r["👍"].length : 0) + (Number.isFinite(added) && added > 0 ? added : 0);
};

// raw: a research_contributions row. place: the place the room belongs to {type,id}. placeRef(target): the caller's {id,label,href} for the place the row was written in
// (null = none), so this module invents no route. Returns null for a row that must not be shown (not approved, deleted, hidden, a like-holder, another origin).
export function roomRow(raw, place, placeRef) {
  if (!visible(raw) || raw.research_state === LIKE_ANCHOR || raw.origin !== POST_COMMENT_ORIGIN) return null;
  const own = raw.target_type === place?.type && raw.target_id === place?.id;
  const from = !own && typeof placeRef === "function" ? placeRef({ type: raw.target_type, id: raw.target_id, rowId: raw.id }) : null;
  const body = clip(raw.body, POST_COMMENT_MAX) || "";
  const title = clip(raw.title, 200), image = roomImageUrl(raw.image_url), gematria = roomGematria(raw.gematria_claim);
  if (!body && !title && !image && !gematria) return null;
  return { id: raw.id, parentId: valid(raw.parent_id) ? raw.parent_id : null, author: raw.author_name || null, text: body, at: raw.created_at, likes: likesOf(raw.reactions),
    kind: raw.intent === "מקור" && image ? "תמונה" : roomKindLabel(raw.intent), title, image, gematria,
    from: from && typeof from.label === "string" && typeof from.href === "string" ? { id: from.id, label: from.label, href: from.href } : undefined };
}

// The room's reader: approved, undeleted, unhidden rows of one place, newest first, mapped by roomRow. The public research client only (no account is read).
export const ROOM_ROW_LIMIT = 200;
export async function readPlaceRows(place, client, placeRef) {
  if (!placeSubject(place?.type, place?.id)) throw Error("unknown place");
  const { data, error } = await client.from("research_contributions")
    .select(fields + ",intent,author_name,title,body,image_url,gematria_claim,reactions,created_at")
    .eq("origin", POST_COMMENT_ORIGIN).eq("target_type", place.type).eq("target_id", place.id).eq("status", "approved")
    .is("deleted_at", null).is("thread_hidden_at", null)
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(ROOM_ROW_LIMIT);
  if (error || !Array.isArray(data)) throw error || Error("room unavailable");
  return data.map(row => roomRow(row, place, placeRef)).filter(Boolean);
}
