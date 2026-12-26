// קהילת הרמז · the feed of the same chat, over the same threads (ZURIEL 26.12.2026, 337).
// It is a PAGE READER with the shape of fetchCommunityArchivePage ({ rows, count, nextOffset, postLinks? }), so the chat's own component renders it unchanged:
// the same rows, the same replies, likes, pictures, shares and thread opening. It reads the ROOTS that were written in a place of the site (a number, a post, a topic,
// a book, a journey) from research_contributions, public client only. It owns no thread, no reply, no like and no store; a reply is still a research_contributions row under
// its root and opens through the chat's existing readers. Each row carries `postLink` {href,title,label}: the source it was written at.
import { PUBLIC_LAUNCH_READ_ONLY_PREVIEW } from "../publicLaunch2029.js";
import { getPublicResearchClient } from "../research/researchViewMode.js";
import { supabase } from "../supabase.js";
import { COMMUNITY_PAGE_SIZE, normalizeCommunityRow } from "./communityArchive.js";
import { PLACE_TYPES } from "./communityDiscussion2029.js";
import { POST_COMMENT_ORIGIN } from "../../components/experience2029/postComments2029.js";
import { publicPostHref } from "../publicPostUrls.js";
import { publicPostOnlyFilter } from "../research/publicPostBoundary.js";
import { publicSpeakerName } from "../publicIdentity.js";
import { placeSource } from "./communityRecent2029.js";

const client = () => PUBLIC_LAUNCH_READ_ONLY_PREVIEW ? getPublicResearchClient() : supabase;
const FIELDS = "id,parent_id,author_name,author_user_id,title,body,reactions,origin,target_type,target_id,created_at,edited_at,author_contributor_id,contributor:contributors!research_contributions_author_contributor_id_fkey(id,user_id,display_name,avatar_url)";
const KINDS = Object.freeze({ __proto__: null, number: "דף המספר", post: "הפוסט", topic: "הנושא", book: "הספר", journey: "המסע" });

// The source a place row was written at. A post is resolved by one batched read of the public posts (the same boundary the chat uses for its post links).
export async function placeLinks(rows, { client: reader = client() } = {}) {
  const wanted = rows.filter(row => row.targetType && row.targetId && !row.parentId);
  const postIds = [...new Set(wanted.filter(row => row.targetType === "post" && /^[1-9]\d{0,9}$/.test(String(row.targetId))).map(row => Number(row.targetId)))];
  const posts = new Map();
  if (postIds.length) {
    try {
      const { data } = await reader.from("posts").select("id,slug,title,source,wp_id,link").in("id", postIds).or(publicPostOnlyFilter());
      for (const post of data || []) posts.set(String(post.id), post);
    } catch { /* the rows still show, without their source link */ }
  }
  return rows.map(row => {
    if (!row.targetType || row.parentId || !KINDS[row.targetType]) return row;
    const post = row.targetType === "post" ? posts.get(String(row.targetId)) : null;
    const slug = post ? publicPostHref(post) : null;
    const place = placeSource(row.targetType, row.targetId, null);
    const href = row.targetType === "post" ? slug : place.href;
    if (!href) return row;
    return { ...row, postLink: { href, title: post ? String(post.title || "").trim() || KINDS.post : place.label.replace(/^דף המספר /, ""), label: KINDS[row.targetType] } };
  });
}

export async function fetchRemezArchivePage({ deferPostLinks = false, offset = 0, limit = COMMUNITY_PAGE_SIZE, sort = "newest", client: reader = client() } = {}) {
  const safeOffset = Math.max(0, Math.trunc(offset));
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
  const { data, error, count } = await reader.from("research_contributions").select(FIELDS, { count: safeOffset === 0 ? "exact" : undefined })
    .eq("origin", POST_COMMENT_ORIGIN).in("target_type", PLACE_TYPES).eq("status", "approved").is("deleted_at", null).is("thread_hidden_at", null).is("parent_id", null)
    .not("body", "is", null).neq("body", "")
    .order("created_at", { ascending: sort === "oldest" }).order("id", { ascending: sort === "oldest" })
    .range(safeOffset, safeOffset + safeLimit - 1);
  if (error || !Array.isArray(data)) throw error || Error("remez feed unavailable");
  // the chat's own normaliser already resolves the credit; it is passed through the public identity once more here, so no stored name can reach a row unresolved.
  const rows = data.map(row => { const shown = normalizeCommunityRow(row); return { ...shown, authorName: publicSpeakerName(shown.authorName) }; }).filter(row => row.body);
  const result = { count: count ?? null, nextOffset: safeOffset + data.length };
  return deferPostLinks ? { ...result, rows, postLinks: placeLinks(rows, { client: reader }) } : { ...result, rows: await placeLinks(rows, { client: reader }) };
}
