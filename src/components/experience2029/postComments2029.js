// A reading projection of the existing WordPress archive, keyed by posts.wp_id.
// This adapter does not create a conversation or change comment identity.
import { publicSpeakerName } from "../../lib/publicIdentity.js";

const clean = (value) => value == null ? "" : String(value).trim();
const NAMED_ENTITIES = Object.freeze({
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", laquo: "«", raquo: "»",
});

export function archiveCommentText(value) {
  return String(value ?? "")
    .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<br\b[^>]*>|<\/(?:p|div|li|blockquote|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, token) => {
      if (token[0] !== "#") return NAMED_ENTITIES[token.toLowerCase()] ?? entity;
      const point = token[1]?.toLowerCase() === "x" ? parseInt(token.slice(2), 16) : Number(token.slice(1));
      return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
        ? String.fromCodePoint(point) : "";
    })
    .replace(/\r\n?/g, "\n")
    .replace(/[\t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function publicPostCommentArchiveId(projection) {
  if (!projection?.post || projection.draft || projection.privateStage || projection.previewSnapshot) return null;
  const wpId = projection.post.wp_id;
  return /^[1-9]\d*$/.test(clean(wpId)) && Number.isSafeInteger(Number(wpId)) ? wpId : null;
}

export async function readPostCommentArchive(postWpId, reader) {
  if (!/^[1-9]\d*$/.test(clean(postWpId)) || !Number.isSafeInteger(Number(postWpId))) return [];
  const rows = await reader(postWpId);
  return (Array.isArray(rows) ? rows : [])
    .filter((row) => row && Number(row.post_wp_id) === Number(postWpId))
    .map((row) => {
      const date = clean(row.date);
      const parentId = clean(row.parent_wp_id);
      return {
        id: clean(row.wp_id),
        parentId: parentId && parentId !== "0" ? parentId : null,
        author: publicSpeakerName(archiveCommentText(row.author_name)),
        text: archiveCommentText(row.content),
        date: date && Number.isFinite(Date.parse(date)) ? date : null,
      };
    });
}

// ── New comments (ZURIEL 25.11.2026): ONE record in research_contributions, keyed by the canonical 2029 post id (posts.id); the WordPress id only joins the archive.
// The same row is the Community message (origin "community_2029", so the existing feed shows it) and the post comment (target_type "post"). No second table.
export const POST_COMMENT_ORIGIN = "community_2029";
export const POST_COMMENT_MAX = 6000;
export function publicPostCommentPostId(projection) {
  if (!projection?.post || projection.draft || projection.privateStage || projection.previewSnapshot) return null;
  const id = projection.post.id;
  return /^[1-9]\d*$/.test(clean(id)) && Number.isSafeInteger(Number(id)) ? Number(id) : null;
}
// A row of the community reader (RLS: approved, or the viewer's own). Hidden / rejected / deleted / empty rows never reach the page.
export function normalizePostCommunityComment(row, ownUserId = null) {
  if (!row || typeof row !== "object" || !row.id) return null;
  if (["hidden", "rejected"].includes(row.status) || row.deleted_at || row.thread_hidden_at) return null;
  const text = archiveCommentText(row.body);
  if (!text) return null;
  const date = Number.isFinite(Date.parse(row.created_at)) ? row.created_at : null;
  return { id: `c:${row.id}`, parentId: row.parent_id ? `c:${row.parent_id}` : null, author: publicSpeakerName(clean(row.author_name)), text, date,
    pending: row.status === "pending" && Boolean(ownUserId) && row.author_user_id === ownUserId, source: "community",
    // Who wrote it (ZURIEL 29.11.2026): a registered writer's name opens their person card through the community's own link (communityPersonHref).
    authorKey: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean(row.author_user_id)) ? `user:${clean(row.author_user_id)}` : null };
}
// The community's own person address (the same as communityPersonHref for a "user:<uuid>" key), built here so the Post's comments do not pull the
// community navigation module into a shared chunk (Speed Law: measured +48 B gzip on the entry when imported, 29.11.2026).
export const postCommentAuthorHref = authorKey => /^user:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(authorKey || "")
  ? `/community/chat?${new URLSearchParams({ member: authorKey })}` : null;
export async function readPostCommunityComments(postId, client, ownUserId = null) {
  if (!Number.isSafeInteger(Number(postId)) || Number(postId) < 1 || !client) return [];
  return readCommunityComments("post", postId, client, ownUserId);
}

// The number page's comment room (ZURIEL 24.12.2026) reads the same community record, keyed to the number. Read only here.
export async function readNumberCommunityComments(number, client, ownUserId = null) {
  if (!Number.isSafeInteger(Number(number)) || Number(number) < 1 || !client) return [];
  return readCommunityComments("number", Number(number), client, ownUserId);
}

export async function readCipherCommunityComments(cipherId, client) {
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(cipherId || "") || !client) return [];
  return readCommunityComments("els", cipherId, client);
}

// Members an admin verified by hand: ids only (public RPC, ZURIEL 6.12.2026). One call per read; a missing RPC (PGRST202 / 404, SQL not applied yet) or any error means no mark.
export async function readVerifiedCommunityIds(client) {
  try {
    const { data, error } = await client.rpc("community_verified_user_ids_v1");
    if (error || !Array.isArray(data)) return new Set();   // error.code === "PGRST202" while the function does not exist yet
    return new Set(data.filter(id => typeof id === "string" && id));
  } catch { return new Set(); }
}
async function readCommunityComments(targetType, targetId, client, ownUserId) {
  let query = client.from("research_contributions")
    .select("id,parent_id,author_name,author_user_id,body,status,created_at,deleted_at,thread_hidden_at")
    .eq("target_type", targetType).eq("target_id", String(targetId)).eq("origin", targetType === "els" ? "els" : POST_COMMENT_ORIGIN);
  if (targetType === "els") query = query.eq("status", "approved");
  const { data, error } = await query.order("created_at", { ascending: true }).limit(200);
  if (error) throw error;
  const rows = (data || []).map(row => normalizePostCommunityComment(row, ownUserId)).filter(Boolean);
  if (!rows.some(row => row.authorKey)) return rows;
  const verified = await readVerifiedCommunityIds(client);
  return verified.size ? rows.map(row => (row.authorKey && verified.has(row.authorKey.slice(5)) ? { ...row, verified: true } : row)) : rows;
}
// Old and new together, oldest first; an id appears once.
export function mergePostComments(archive = [], community = []) {
  const seen = new Set(), out = [];
  for (const row of [...archive, ...community]) { if (!row?.id || seen.has(row.id)) continue; seen.add(row.id); out.push(row); }
  return out.sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0));
}
