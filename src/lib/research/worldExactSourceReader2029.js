import { readChannelSourceOccurrences } from "./contributorFindingsProjection.js";
import { getPublicResearchClient } from "./researchViewMode.js";
import { channelUpdateOccurrenceId } from "./worldContributorSourceLocator.js";
import { publicStorageMedia } from "../mediaEgressGuard.js";
import { fetchCatalogGroupSourceMedia, redactGroupText } from "./worldGroupSource.js";
import { stripHtml } from "../format.js";
import { ZVI_SOURCE_CONTRIBUTOR_ID } from "./worldZviApprovedFindings2029.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { publicPostHref } from "../publicPostUrls.js";
import { fetchGallerySourceContext, fetchPublicWorldPostSource } from "./entityHubProjection.js";
import { galleryItemSourceHref2029 } from "./topicSourceContext.js";
import { publicCreditName } from "../publicIdentity.js";

function publicationExcluded(row) {
  return row.status !== "live" || (row.expires_at && !(Date.parse(row.expires_at) > Date.now()))
    || worldPreviewMaterialExclusion(row, "source_message");
}

function projectSource(row, groupMedia) {
  if (publicationExcluded(row)) return { state: "access_filtered" };
  const text = redactGroupText(stripHtml(row.text || ""), { maxLength: 12000 });
  const media = publicStorageMedia(row.image_url) || publicStorageMedia(row.thumb_url)
    || (groupMedia ? { kind: groupMedia.kind, href: groupMedia.url } : null);
  const hasStoredMedia = Boolean(row.image_url || row.thumb_url);
  // A stored external link is only presented through the same site/link policy as the source body.
  const link = redactGroupText(row.link_url);
  const href = /^https?:\/\/[^\s]+$/.test(link) ? link : null;
  const attribution = redactGroupText(publicCreditName(row.credit || row.speaker));
  return {
    state: text || media || href ? "ready" : hasStoredMedia ? "media_unavailable" : "missing_content",
    source: {
      ref: `channel_updates:${row.id}`, text, media, href, attribution,
      createdAt: row.created_at, mediaUnavailable: hasStoredMedia && !media,
    },
  };
}

// The same exact row reader is used by the writer's source catalog. The
// privileged probe returns reasons only, and never supplies display data.
export async function readWorldExactSources(refs, { client = getPublicResearchClient(), adminClient = null } = {}) {
  const ids = [...new Set(refs.map(channelUpdateOccurrenceId).filter(Boolean))];
  const results = new Map();
  for (let offset = 0; offset < ids.length; offset += 20) {
    const chunk = ids.slice(offset, offset + 20);
    let rows;
    try { rows = await readChannelSourceOccurrences(client, chunk); }
    catch (error) {
      chunk.forEach((id) => results.set(`channel_updates:${id}`, { state: "read_failed" }));
      continue;
    }
    const group = typeof client.rpc === "function" ? await fetchCatalogGroupSourceMedia({
      sources: rows.filter((row) => !publicationExcluded(row)),
      contributor: { id: ZVI_SOURCE_CONTRIBUTOR_ID, slug: "tzvi-opoc" },
      rpc: client.rpc.bind(client),
    }) : null;
    const byId = new Map(rows.map((row) => [row.id, row]));
    const unresolved = chunk.filter((id) => !byId.has(id));
    let adminRows = null;
    if (adminClient && unresolved.length) {
      try {
        const { data, error } = await adminClient.from("channel_updates").select("id").in("id", unresolved);
        if (!error) adminRows = new Set(data.map((row) => row.id));
      }
      catch { /* Public result remains the same when the administrator probe fails. */ }
    }
    for (const id of chunk) {
      const row = byId.get(id);
      const state = adminRows?.has(id) ? "access_filtered" : adminRows ? "missing_record" : "no_public_row";
      results.set(`channel_updates:${id}`, row ? projectSource(row, group?.byId[id]) : { state });
    }
  }
  await Promise.all(refs.filter((ref) => !channelUpdateOccurrenceId(ref)).map(async (ref) => {
    const post = /^posts:([1-9]\d*)$/.exec(ref);
    const gallery = /^gallery_images:([a-f0-9-]{36})$/i.exec(ref);
    if (!post && !gallery) return;
    try {
      if (post) {
        const row = await fetchPublicWorldPostSource({ postId: Number(post[1]), includeContent: false, client });
        results.set(ref, row ? { state: "ready", source: { ref, destination: publicPostHref(row), createdAt: row.date } }
          : { state: "no_public_row" });
      } else {
        const context = await fetchGallerySourceContext({ imageIds: [gallery[1]], client });
        const targets = new Set(context.items.map((item) => galleryItemSourceHref2029(item, gallery[1])).filter(Boolean));
        const destination = targets.size === 1 ? [...targets][0] : null;
        results.set(ref, destination ? { state: "ready", source: { ref, destination } } : { state: "no_public_row" });
      }
    } catch { results.set(ref, { state: "read_failed" }); }
  }));
  return results;
}
