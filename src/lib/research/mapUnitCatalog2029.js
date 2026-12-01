import { publicPostUnitHref } from "../publicPostUrls.js";
import { canonicalPostCategories } from "../postCategoryIdentity.js";
import { contentSeriesKeysForPost } from "./contentSeries2029Identity.js";
import { mapFlightSeriesBasis, mapLeadId, mapTimelinePostIds, mapUnitReading } from "./mapUnitReading2029.js";
import { sharsharId, sharsharSourceIds } from "./electionsUnitTimelinePreview2029.js";
import { orderedSourceUpdates, PROVEN_POST_SOURCE_UPDATES } from "./postSourceUpdates2029.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";
import { getPublicResearchClient } from "./researchViewMode.js";
import { FZ1073_FLIGHT_REGION, FZ1073_FLIGHT_UNIT, FZ1073_POST_ID, FZ1073_SLUG } from "./postSpecialReadings2029.js";
import { mapUnitEvidenceInput, readMapUnitEvidence } from "./worldMapUnitEvidence2029.js";

const fields = "id,title,slug,tags,categories,source,link,wp_id,image_url,thumb_url,date";

function mapRow(post, proof) {
  if (!post || proof.sourceSlug !== post.slug || hasSuppressedPublicPostTag(post)
    || ["gpt-draft", "web"].includes(post.source) || !contentSeriesKeysForPost(post).includes("reality-map")) return null;
  const unit = mapUnitReading(post.id, proof.targetId);
  const href = publicPostUnitHref(post, proof.targetId);
  return href && { ...proof, ...unit, key: proof.targetId, label: unit?.label || proof.label, href,
    postId: Number(post.id), postTitle: post.title, publishedAt: post.date, categories: canonicalPostCategories(post.categories),
    cover: post.image_url || post.thumb_url || null };
}

function flightRow(post, source) {
  const basis = mapFlightSeriesBasis(post, { previewEnabled: import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true" });
  if (!basis || hasSuppressedPublicPostTag(post) || ["gpt-draft", "web"].includes(post.source)) return null;
  const headings = [...source.querySelectorAll("h1,h2,h3,h4,h5,h6")];
  if (headings.filter((heading) => heading.textContent.trim() === FZ1073_FLIGHT_REGION.heading).length !== 1) return null;
  const href = publicPostUnitHref(post, FZ1073_FLIGHT_UNIT);
  return href ? {
    key: FZ1073_FLIGHT_UNIT, label: FZ1073_FLIGHT_REGION.label, postId: FZ1073_POST_ID, postTitle: post.title,
    publishedAt: post.date, href, cover: post.image_url || post.thumb_url || null, proposed: basis === "preview_acceptance_exception",
  } : null;
}

// Home and the post rail need only the reviewed pair. Reserve the bounded source-body read for the full World timeline.
export async function readMapTimeline(signal, { all = false } = {}) {
  const client = getPublicResearchClient();
  const ids = all ? [...Object.keys(PROVEN_POST_SOURCE_UPDATES).map(Number), FZ1073_POST_ID] : mapTimelinePostIds;
  const entries = await Promise.all(ids.map(async id => {
    const proofs = PROVEN_POST_SOURCE_UPDATES[id];
    const editorial = mapUnitReading(id);
    const slug = id === FZ1073_POST_ID ? FZ1073_SLUG : editorial?.slug || proofs?.[0]?.sourceSlug;
    if (!slug) return [];
    const query = client.from("posts").select(all ? fields + ",content" : fields)
      .eq("id", id).eq("slug", slug).eq("home_hidden", false).or(publicPostOnlyFilter());
    if (!all) query.like("content", '%id="' + editorial.key + '"%');
    const { data, error } = await query.abortSignal(signal).maybeSingle();
    if (error) throw error;
    if (!data) return [];
    if (!all) return proofs.filter(proof => proof.targetId === editorial.key).map(proof => mapRow(data, proof));

    const source = new DOMParser().parseFromString(data.content || "", "text/html");
    if (id === FZ1073_POST_ID) return [flightRow(data, source)];
    const counts = new Map();
    for (const node of source.querySelectorAll("[id]")) counts.set(node.id, (counts.get(node.id) || 0) + 1);
    const aliases = Number(id) === mapLeadId && counts.get(sharsharId) === 1 ? sharsharSourceIds : [];
    return proofs.filter(proof => counts.get(proof.targetId) === 1 && !aliases.includes(proof.targetId)).map(proof => {
      const row = mapRow(data, proof);
      return row && { ...row, evidenceInput: mapUnitEvidenceInput(row.key, source.getElementById(row.key)) };
    });
  }));
  const rows = orderedSourceUpdates(entries.flat().filter(Boolean));
  return all ? readMapUnitEvidence(client, rows, signal).catch(() => rows) : rows;
}
