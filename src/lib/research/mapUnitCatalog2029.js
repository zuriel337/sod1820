import { publicPostUnitHref } from "../publicPostUrls.js";
import { canonicalPostCategories } from "../postCategoryIdentity.js";
import { contentSeriesKeysForPost } from "./contentSeries2029Identity.js";
import { mapFlightSeriesBasis, mapLeadId, mapTimelinePostIds, mapUnitReading } from "./mapUnitReading2029.js";
import { sharsharId, sharsharSourceIds } from "./electionsUnitTimelinePreview2029.js";
import { orderedByActivity, PROVEN_POST_SOURCE_UPDATES, unitActivityAt, unitStationsFor } from "./postSourceUpdates2029.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";
import { getPublicResearchClient } from "./researchViewMode.js";
import { FZ1073_FLIGHT_REGION, FZ1073_FLIGHT_UNIT, FZ1073_POST_ID, FZ1073_SLUG } from "./postSpecialReadings2029.js";
import { mapUnitEvidenceInput, readMapUnitEvidence, reviewedMapPostIds, reviewedMapUnits } from "./worldMapUnitEvidence2029.js";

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
  const ids = all ? [...new Set([...Object.keys(PROVEN_POST_SOURCE_UPDATES).map(Number), ...reviewedMapPostIds])] : mapTimelinePostIds;
  const entries = await Promise.all(ids.map(async id => {
    const proofs = PROVEN_POST_SOURCE_UPDATES[id];
    const editorial = mapUnitReading(id);
    const slug = id === FZ1073_POST_ID ? FZ1073_SLUG : editorial?.slug || proofs?.[0]?.sourceSlug;
    let query = client.from("posts").select(all ? fields + ",content" : fields)
      .eq("id", id).eq("home_hidden", false).or(publicPostOnlyFilter());
    if (slug) query = query.eq("slug", slug);
    if (!all) query.like("content", '%id="' + editorial.key + '"%');
    const { data, error } = await query.abortSignal(signal).maybeSingle();
    if (error) throw error;
    if (!data || hasSuppressedPublicPostTag(data) || ["gpt-draft", "web"].includes(data.source)) return [];
    if (!all) return proofs.filter(proof => proof.targetId === editorial.key).map(proof => mapRow(data, proof));

    const source = new DOMParser().parseFromString(data.content || "", "text/html");
    const flight = id === FZ1073_POST_ID ? flightRow(data, source) : null;
    if (!flight && !contentSeriesKeysForPost(data).includes("reality-map")) return [];
    const supplied = (await reviewedMapUnits(data, source)).map(row => {
      if (row.key === FZ1073_FLIGHT_UNIT && flight) return { ...row, ...flight, companionReading: false };
      return { ...row, postId: id, postTitle: data.title, publishedAt: data.date,
        cover: data.image_url || data.thumb_url || null, proposed: flight?.proposed };
    });
    if (!proofs) return supplied.length ? supplied : flight ? [flight] : [];
    const counts = new Map();
    for (const node of source.querySelectorAll("[id]")) counts.set(node.id, (counts.get(node.id) || 0) + 1);
    const aliases = Number(id) === mapLeadId && counts.get(sharsharId) === 1 ? sharsharSourceIds : [];
    // A station is not a map unit: it rides on its parent's row (`stations`, `activityAt`) and never moves or re-dates it.
    const saved = proofs.filter(proof => !proof.parentUnitId && counts.get(proof.targetId) === 1 && !aliases.includes(proof.targetId)).map(proof => {
      const row = mapRow(data, proof);
      if (!row) return row;
      const stations = unitStationsFor(id, proof.targetId).filter(station => counts.get(station.targetId) === 1)
        .map(station => ({ key: station.targetId, label: station.label, at: station.updatedAt, href: publicPostUnitHref(data, station.targetId) }));
      return { ...row, ...(stations.length ? { stations, activityAt: unitActivityAt(id, proof.targetId) } : {}),
        evidenceInput: mapUnitEvidenceInput(row.key, source.getElementById(row.key)) };
    });
    return [...saved, ...supplied];
  }));
  const rows = orderedByActivity(entries.flat().filter(Boolean), (row) => row.activityAt || row.updatedAt);
  return all ? readMapUnitEvidence(client, rows, signal).catch(() => rows) : rows;
}

const treasuryChoices = [
  { value: 718, lead: "source-region-october-718", count: 1 },
  { value: 611, lead: "mafteach-lagan", companion: "mafteach-source-611", count: 2 },
  { value: 1258, lead: "mafteach-lagan", companion: "mafteach-source-1258", count: 2 },
  { value: 3148, lead: "mafteach-lagan", companion: "mafteach-source-3148", count: 2 },
  { value: 878, lead: "olam-hafuch-878", count: 2 },
  { value: 898, lead: "birkat-outer-inner", count: 1 },
];

/** The numbers a reviewed map unit explains. A record asks here first, so it reads the map only when its number is there. */
export const MAP_NUMBERS_2029 = Object.freeze(treasuryChoices.map(({ value }) => value));

// Use the same exact-source and public calculation readers as the series.
// A related publication contributes an occurrence, not a second calculation or a series membership.
export async function readTreasuryPostCalculations(signal) {
  const client = getPublicResearchClient();
  const { data, error } = await client.from("posts").select(fields + ",content")
    .in("id", [FZ1073_POST_ID, 5018, 5078, 5084]).eq("home_hidden", false).or(publicPostOnlyFilter()).abortSignal(signal);
  if (error) throw error;
  const posts = (data || []).filter(post => !hasSuppressedPublicPostTag(post) && !["gpt-draft", "web"].includes(post.source)
    && (post.id === 5078 || contentSeriesKeysForPost(post).includes("reality-map")));
  const reviewed = (await Promise.all(posts.map(async post => {
    const source = new DOMParser().parseFromString(post.content || "", "text/html");
    const units = await reviewedMapUnits(post, source);
    return units.map(row => ({ ...row, postId: post.id }));
  }))).flat();
  const requested = new Set(treasuryChoices.flatMap(({ lead, companion }) => companion ? [lead, companion] : [lead]));
  const checked = await readMapUnitEvidence(client, reviewed.filter(row => requested.has(row.key)), signal);
  const byKey = new Map(checked.map(row => [row.key, row]));
  const identity = calculation => `${calculation.id}:${calculation.method}`;
  return treasuryChoices.flatMap(({ value, lead, companion, count }) => {
    const row = byKey.get(lead);
    const calculations = row?.evidence?.calculations.filter(item => item.value === value) || [];
    if (calculations.length !== count || (value === 718 && !row.evidence.credit)) return [];
    const related = byKey.get(companion);
    const relatedIdentities = new Set(related?.evidence?.calculations.map(identity));
    const sources = related && calculations.every(item => relatedIdentities.has(identity(item))) ? [row, related] : [row];
    return [{ value, calculations, sources }];
  });
}
