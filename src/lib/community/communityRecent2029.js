// ONE reader for the latest shares and findings of the community, each with its source and the exact thread (ZURIEL 26.12.2026, 337). For the statistics session and the rest of the palace.
// It builds nothing of its own: the rows are research_contributions (the same ones the room of a place reads), the group, channel and mail arrivals are the stream's own readers
// (communityGroupStream2029.js), and which door a thread opens through is communityHierarchy2029.js. Public reading only: no account, no write, no cache, no new table or RPC.
// A source that does not answer is reported in `failed` and the others are still returned; an empty answer is never presented as success of a failed one.
import { POST_COMMENT_ORIGIN } from "../../components/experience2029/postComments2029.js";
import { PLACE_TYPES, roomRow } from "./communityDiscussion2029.js";
import { publicSpeakerName } from "../publicIdentity.js";
import { publicPostOnlyFilter } from "../research/publicPostBoundary.js";
import { loadStreamPage, sourceKey, sourceReturnHref, STREAM_SOURCES, streamWindow } from "./communityGroupStream2029.js";
import { communityOf, discussionHref } from "./communityHierarchy2029.js";

export const RECENT_LIMIT = 12;
export const RECENT_MAX = 50;
const SELECT = "id,parent_id,origin,target_type,target_id,status,deleted_at,thread_hidden_at,research_state,intent,author_name,title,body,image_url,gematria_claim,reactions,created_at";
const PLACE_LABEL = Object.freeze({ __proto__: null, number: "דף המספר", post: "פוסט", topic: "נושא", book: "ספר", journey: "מסע" });

// Where a place lives. A post needs its slug (resolved by one batched read); a journey has no public route yet, so it carries a label and no link rather than a guessed one.
export function placeSource(type, id, slugs) {
  const label = (PLACE_LABEL[type] || "מקום") + (type === "number" ? " " + id : "");
  const href = type === "number" ? "/number/" + encodeURIComponent(id)
    : type === "topic" ? "/topic/" + encodeURIComponent(id)
    : type === "book" ? "/book/" + encodeURIComponent(id)
    : type === "post" && slugs?.[id] ? "/post/" + encodeURIComponent(slugs[id])
    : null;
  return { kind: "place", type, id, label, href };
}

export function placeShare(row, slugs) {
  const shown = roomRow(row, { type: null, id: null }, null);
  if (!shown || shown.parentId) return null;
  const source = placeSource(row.target_type, row.target_id, slugs);
  return { id: shown.id, kind: "comment", intent: row.intent, text: shown.text, title: shown.title, author: publicSpeakerName(shown.author) || null, at: shown.at, likes: shown.likes, source,
    community: communityOf(row), threadHref: discussionHref(shown.id, row) };
}

const clip = value => typeof value === "string" && value.trim() ? Array.from(value.trim()).slice(0, 600).join("") : null;
export function groupShare(item) {
  const key = sourceKey(item);
  return { id: item.sourceRef, kind: item.sourceKind === "world_finding" ? "finding" : item.sourceKind === "mail_message" ? "mail" : "group", text: clip(item.fullText || item.text),
    author: null, at: item.arrivalAt, source: { kind: "source", type: item.sourceKind, id: item.sourceRef, label: STREAM_SOURCES[key] || "מקור מורשה", href: sourceReturnHref(item) },
    community: communityOf(item), threadHref: null };
}

// The ONE read of the approved root comments of the places (also the stream's discussions space: communityRoyalTour6Live reads its pages through this, with an offset).
export async function readPlaceRows(client, { limit, offset = 0 }) {
  const query = client.from("research_contributions").select(SELECT)
    .eq("origin", POST_COMMENT_ORIGIN).in("target_type", PLACE_TYPES).eq("status", "approved").is("deleted_at", null).is("thread_hidden_at", null).is("parent_id", null)
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  const { data, error } = await (offset > 0 ? query.range(offset, offset + limit - 1) : query.limit(limit));
  if (error || !Array.isArray(data)) throw error || Error("places unavailable");
  const ids = [...new Set(data.filter(row => row.target_type === "post" && /^[1-9]\d{0,9}$/.test(String(row.target_id))).map(row => Number(row.target_id)))];
  let slugs = {}, titles = {};
  if (ids.length) {
    try {   // only posts the public may read (the same boundary as a post page): a hidden post gives neither a link nor a title
      const { data: posts } = await client.from("posts").select("id,slug,title,source,wp_id,link").in("id", ids).or(publicPostOnlyFilter());
      for (const post of posts || []) if (post?.slug) { slugs[String(post.id)] = post.slug; if (typeof post.title === "string" && post.title.trim()) titles[String(post.id)] = post.title.trim(); }
    } catch { slugs = {}; titles = {}; }
  }
  return { rows: data, slugs, titles };
}

async function readPlaces(client, limit) {
  const { rows, slugs } = await readPlaceRows(client, { limit });
  return rows.map(row => placeShare(row, slugs)).filter(Boolean);
}

// One of the stream's two readers (groups, mail) may fail while the other answers: the rows are returned and the source is still reported as partial.
async function readGroups(client) {
  const page = await loadStreamPage(client, {}, "");
  const { rows, failed } = streamWindow(page, "");
  if (failed && !rows.length) throw Error("groups unavailable");
  return Object.assign(rows.map(groupShare), { partial: failed });
}

// includes: which sources to read. Newest first, at most `limit` (never above RECENT_MAX). `readers` replaces a source's reader (tests only).
export async function readRecentShares(client, { limit = RECENT_LIMIT, includes = ["places", "groups"], readers: override } = {}) {
  const size = Math.max(1, Math.min(RECENT_MAX, Math.trunc(Number(limit)) || RECENT_LIMIT));
  const readers = { places: () => readPlaces(client, size), groups: () => readGroups(client), ...override };
  const names = includes.filter(name => Object.hasOwn(readers, name));
  const settled = await Promise.allSettled(names.map(name => readers[name]()));
  const failed = names.filter((name, index) => settled[index].status === "rejected" || settled[index].value?.partial === true);
  const seen = new Set(), items = [];
  for (const part of settled) if (part.status === "fulfilled") for (const item of part.value) if (item.id && !seen.has(item.id) && Number.isFinite(Date.parse(item.at))) { seen.add(item.id); items.push(item); }
  items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return { items: items.slice(0, size), failed };
}
