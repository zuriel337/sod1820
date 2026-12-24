import { stripHtml } from "../format.js";
import { readChannelSourceOccurrence } from "./contributorFindingsProjection.js";
import { getPublicResearchClient } from "./researchViewMode.js";
import { NOW_PUBLIC_CHANNELS_2029, publicNowMediaHref, publicNowMediaKind, publicNowSourceHref } from "./systemFeedPublicSources2029.js";
import { channelUpdateOccurrenceId } from "./worldContributorSourceLocator.js";
import { fetchCatalogGroupSourceMedia, fetchGroupSourceArrivals, GROUP_SOURCE_CHANNELS, redactGroupText } from "./worldGroupSource.js";
import { ZVI_SOURCE_CONTRIBUTOR_ID } from "./worldZviApprovedFindings2029.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { publicCreditName } from "../publicIdentity.js";

export async function readWorldChannelOccurrence(sourceRef, { at = null, client = getPublicResearchClient(), now = Date.now() } = {}) {
  const id = channelUpdateOccurrenceId(sourceRef);
  if (!id || sourceRef !== `channel_updates:${id}`) return null;

  if (at !== null) {
    const time = Date.parse(at);
    if (!Number.isFinite(time)) return null;
    // A group permalink never falls through to the channel table. The existing
    // public reader supplies the redacted rendition and certifies its occurrences.
    const arrivals = await fetchGroupSourceArrivals({ limit: 40, before: new Date(time + 1).toISOString(), rpc: client.rpc.bind(client) });
    for (const item of arrivals) {
      const event = item.occurrences.find(event => event.sourceRef === sourceRef && Date.parse(event.at) === time);
      if (event) return { ...item, at: event.at, sourceRef, readingKind: "group" };
    }
    return null;
  }

  const row = await readChannelSourceOccurrence(client, id);
  if (!row || row.status !== "live" || worldPreviewMaterialExclusion(row, "source_message")
    || (row.expires_at && !(Date.parse(row.expires_at) > now))) return null;
  const fullText = redactGroupText(stripHtml(String(row.text || "")), { maxLength: 12000 });
  const mediaUrl = publicNowMediaHref(row.image_url);
  const mediaKind = publicNowMediaKind(mediaUrl);
  let media = ["audio", "image", "video"].includes(mediaKind)
    ? { kind: mediaKind, url: mediaUrl, thumbUrl: publicNowMediaHref(row.thumb_url) } : null;
  if (!media && row.contributor_id === ZVI_SOURCE_CONTRIBUTOR_ID && /^storage-object:[0-9a-f-]{36}$/.test(row.image_url || "")) {
    const { byId } = await fetchCatalogGroupSourceMedia({ sources: [row], contributor: { slug: "tzvi-opoc", id: row.contributor_id }, rpc: client.rpc.bind(client) });
    media = byId[id] || null;
  }
  const sourceGroupLabel = GROUP_SOURCE_CHANNELS[row.channel] || NOW_PUBLIC_CHANNELS_2029[row.channel] || null;
  const relatedHref = publicNowSourceHref(row.link_url);
  if (!fullText && !media && !relatedHref) return null;
  const creator = redactGroupText(publicCreditName(stripHtml(String(row.credit || row.speaker || ""))), { maxLength: 160 });
  return { at: row.created_at, sourceRef, fullText, media, sourceGroupLabel, creator, relatedHref,
    attributionPending: !row.contributor_id, readingKind: "published" };
}
