// Extra public Now lenses over EXISTING sources, admitted only on opening Now.
// No Legacy WhatsApp endpoint, private intake, model, RPC, writer or new store.
import { resolveOrGeulaTitle } from "../orGeulaSourceTitle2029.js";
import { stripHtml } from "../format.js";
import { publicStorageMedia } from "../mediaEgressGuard.js";
import { redactGroupText } from "./worldGroupSource.js";
import { gallerySourceHref2029 } from "./topicSourceContext.js";
import { CONTENT_SERIES_2029 } from "./contentSeries2029Identity.js";
import { fetchApprovedContentSeriesSources2029, fetchContentSeriesCatalog2029 } from "./contentSeries2029Projection.js";

const GILUI_YOMI_CARD_ID = "ad270354-41ab-4d4d-8bf5-030e0452406d";
const GILUI_YOMI_ROOT_ID = "2c22eafe-5847-4c31-a510-2abfd1fa3291";
const GILUI_YOMI_SOURCE_REFS = Object.freeze([
  "60ee7dd1-f2c2-42b0-8a36-89a4fa9190e4", "8c30a12a-57da-49a8-a454-748c674fc6b0",
  "8594a16e-b68d-4d5c-a7ed-491a76097eb7", "9ae687a5-69f6-4196-8884-35395c0b1b1a",
  "82ff208e-20b5-47b4-a572-d62db931b234", "ac57bf9c-d19e-421d-83f8-15351664189c",
].map(id => `channel_updates:${id}`));

export const NOW_PUBLIC_CHANNELS_2029 = Object.freeze({
  "gilui-yomi": "הגילוי היומי", "site-news": "עדכוני האתר", "reality-code": "קוד המציאות",
  "sod-hachashmal": "סוד החשמל", "or-geula": "אור הגאולה",
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const date = value => Number.isFinite(Date.parse(value || "")) ? new Date(value).toISOString() : null;
const text = value => redactGroupText(stripHtml(String(value || "")));
// Text the site's owner published in a public channel (channel_updates) is shown whole: no length cap (ZURIEL, 4.12.2026). The 1200-character
// bound of redactGroupText stays for group sources and approved-series excerpts; privacy redaction of links, e-mails and phones still applies.
const channelText = value => redactGroupText(stripHtml(String(value || "")), { maxLength: Infinity });

// URL syntax is not publication proof: destinations re-enter their existing
// public readers. Unmapped Legacy landings stay readable as text, not fake links.
export function publicNowSourceHref(value) {
  if (!value || /[\\]/.test(value)) return null;
  try {
    const u = new URL(value, "https://sod1820.co.il");
    if (u.origin !== "https://sod1820.co.il" || u.username || u.password
      || [...u.searchParams.keys()].some(k => /token|signed|signature|email|phone|birth|name|return|redirect|next/i.test(k))) return null;
    if (u.pathname === "/" && /^\d+$/.test(u.searchParams.get("p") || "")) return u.pathname + u.search + u.hash;
    if (/^\/(?:post|topic|number)\/[^/]+\/?$/.test(u.pathname) && !/%(?:2f|5c)/i.test(u.pathname)) return u.pathname + u.search + u.hash;
    // Or HaGeula video pages: the 2029 route /or-geula/video/:id exists and the release policy keeps it open. Exact UUID only.
    if (/^\/or-geula\/video\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(u.pathname)) return u.pathname + u.search + u.hash;
    return null;
  } catch { return null; }
}
// The shared public storage media rule (PUBLIC_STORAGE_MEDIA_V1), the same one the public-reading worker uses: an already-public
// object of this project's public buckets, with at most a version/cache key or a media start fragment. Signed, private-bucket,
// rendition and foreign addresses stay out.
export function publicNowMediaHref(value) {
  const media = publicStorageMedia(value);
  return media && !media.rendition ? media.href : null;
}
// The media kind of an admitted address comes from its canonical path, never from a version key (…/original.mp4?v=2 is a video).
export function publicNowMediaKind(value) {
  const media = publicStorageMedia(value);
  return media && !media.rendition ? media.kind : null;
}
export function orGeulaOccurrencePath(id) {
  return typeof id === "string" && UUID.test(id) ? `/or-geula/video/${id.toLowerCase()}` : null;
}

// Used only after admission. The publication owns the URL even when its words are a bare external video link.
function orGeulaPublication(row, body, fallback) {
  const stored = text(row.seo_title);
  const seo = resolveOrGeulaTitle({ seoTitle: stored, text: body });
  return { title: seo.title || stored || fallback, href: orGeulaOccurrencePath(row.id), seo };
}

export function publicChannelToSystemItem(row, { now = Date.now() } = {}) {
  if (!UUID.test(row?.id || "") || !NOW_PUBLIC_CHANNELS_2029[row.channel] || row.status !== "live" || row.page_only !== false
    || row.expires_at && (!date(row.expires_at) || Date.parse(row.expires_at) <= now)) return null;
  const body = channelText(row.text), at = date(row.created_at), mediaHref = publicNowMediaHref(row.image_url);
  if (!at || !body && !mediaHref) return null;
  const label = body || `${publicNowMediaKind(mediaHref) === "video" ? "סרטון" : publicNowMediaKind(mediaHref) === "audio" ? "הקלטה" : "תמונה"} · ${NOW_PUBLIC_CHANNELS_2029[row.channel]}`;
  const publication = row.channel === "or-geula" ? orGeulaPublication(row, body, label.slice(0, 160)) : null;
  return { id: `channel:${row.id}`, kind: "source", sourceKind: "channel_update", channel: row.channel,
    sourceLabel: NOW_PUBLIC_CHANNELS_2029[row.channel], label: publication?.title || label.slice(0, 160), fullText: body, mediaHref, thumbUrl: publicNowMediaHref(row.thumb_url),
    fullTextTruncated: false, expiresAt: row.expires_at,
    creator: NOW_PUBLIC_CHANNELS_2029[row.channel], at, arrivalAt: at, recordedAt: at,
    sourceRef: `channel_updates:${row.id}`, publicState: "published_channel_update",
    ...(publication && { publication }), href: publication?.href || publicNowSourceHref(row.link_url), researchCount: 0, numbers: [],
    // The owner's own mark (channel_updates.priority above the default 50): the one update of a second-tier channel that stands on its own.
    ownerFeatured: Number.isFinite(Number(row.priority)) && Number(row.priority) > 50 };
}
async function giluiYomiThreadItem(row, { api, now, signal }) {
  if (row.id !== GILUI_YOMI_CARD_ID) return publicChannelToSystemItem(row, { now });
  if (row.channel !== "gilui-yomi" || row.link_url !== `/community/chat?thread=${GILUI_YOMI_ROOT_ID}`) return null;
  const update = publicChannelToSystemItem(row, { now });
  if (!update) return null;
  const { fetchCommunityThread } = await import("../community/communityArchive.js");
  const root = await fetchCommunityThread(GILUI_YOMI_ROOT_ID, { client: api, signal });
  if (!root || root.origin !== "community_2029" || root.isDeleted || !root.body?.trim()) return null;
  const title = text(root?.title);
  if (!title) return null;
  return {
    ...update, id: `community:${root.id}`, sourceKind: "community_thread",
    sourceGroupLabel: NOW_PUBLIC_CHANNELS_2029["gilui-yomi"],
    sourceGroup: { key: "gilui-yomi", label: NOW_PUBLIC_CHANNELS_2029["gilui-yomi"] },
    sourceRefs: [update.sourceRef, ...GILUI_YOMI_SOURCE_REFS],
    label: title, fullText: "", summary: update.fullText, href: row.link_url,
    publicState: "published_community_thread", ownerFeatured: false,
  };
}

export function publicGalleryToSystemItem(row) {
  if (!UUID.test(row?.id || "") || row.source !== "update" || row.min_tier == null || Number(row.min_tier) !== 0 || Number(row.published) !== 1 || row.curator_hidden === true) return null;
  const label = text(row.name || row.description), at = date(row.stream_at) || date(row.created_at);
  if (!label || !at) return null;
  return { id: `gallery:${row.id}`, kind: "source", sourceKind: "gallery_update", sourceLabel: "זרם המציאות",
    label: label.slice(0, 160), fullText: text(row.description || row.name), mediaHref: publicNowMediaHref(row.image_url), creator: "זרם המציאות", at,
    arrivalAt: at, streamAddedAt: date(row.stream_at), recordedAt: date(row.created_at), occurredAt: date(row.occurred_at),
    primaryValue: Number.isSafeInteger(row.primary_value) ? row.primary_value : null,
    relatedValues: Array.isArray(row.all_values) ? row.all_values.filter(Number.isSafeInteger) : [],
    sourceRef: `gallery_images:${row.id}`, publicState: "published_gallery_update",
    href: gallerySourceHref2029(Number(row.wp_gallery_id), row.id), researchCount: 0, numbers: [] };
}
// A Human-Gated series occurrence already declared by the series owner (contentSeries2029Identity.approvedSources).
// Same channel row id => same Now identity: the exact video/public representation enriches, never duplicates.
export function approvedSeriesToSystemItem(item, spec) {
  const id = String(item?.sourceRef || "").slice("channel_updates:".length);
  const at = date(item?.publishedAt);
  if (!UUID.test(id) || !at || !item.title || !NOW_PUBLIC_CHANNELS_2029[item.channel]) return null;
  const body = text(item.excerpt);
  const publication = item.channel === "or-geula" ? orGeulaPublication({ id, seo_title: item.title }, body, text(item.title)) : null;
  return { id: `channel:${id}`, kind: "source", sourceKind: "channel_update", channel: item.channel,
    sourceLabel: NOW_PUBLIC_CHANNELS_2029[item.channel], label: publication?.title || text(item.title).slice(0, 160), fullText: body,
    fullTextTruncated: body.length === 1200, mediaHref: publicNowMediaHref(item.mediaUrl), thumbUrl: publicNowMediaHref(item.imageUrl),
    creator: NOW_PUBLIC_CHANNELS_2029[item.channel], at, arrivalAt: at, recordedAt: at, sourceRef: item.sourceRef,
    ...(publication && { publication }),
    publicState: "published_channel_update", href: typeof item.href === "string" && /^\/video\/[0-9a-f]{32}$/i.test(item.href) ? item.href : null,
    seriesKey: spec.key, seriesLabel: spec.label, researchCount: 0, numbers: [] };
}
// Latest public Posts of each approved series, read through the SAME series reader as Home/World, so a series
// is represented in Now even when its newest Post is older than the shared stream's recent window.
// Membership is the series owner's exact projection (never author/channel inference); posts only.
export function seriesCatalogToSystemItems(catalog) {
  return (Array.isArray(catalog?.series) ? catalog.series : []).flatMap(series => (Array.isArray(series.items) ? series.items : [])
    .filter(item => item?.kind === "post" && item.id != null && item.title && /^\/[^/]/.test(item.href || "") && date(item.publishedAt))
    .map(item => ({ id: `post:${item.id}`, kind: "source", sourceKind: "post", sourceLabel: "פוסט מקור באתר",
      label: text(item.title).slice(0, 160), summary: text(item.excerpt).slice(0, 240) || null,
      creator: item.author || series.writerLabel || series.publisherLabel || "יצירה באתר", author: item.author || "",
      at: date(item.publishedAt), arrivalAt: date(item.publishedAt), sourcePublishedAt: date(item.publishedAt), sourceRef: item.sourceRef, href: item.href,
      sourceUpdatedAt: date(item.updatedAt), postHref: item.href,
      thumbUrl: /^https:\/\//.test(item.imageUrl || "") ? item.imageUrl : null,
      seriesKey: series.key, seriesLabel: series.label, researchCount: 0, numbers: [], publicState: "published_source_representation" })));
}
// A cipher published in the library is a site update (ZURIEL 2.12.2026: "אם פרסמתי צופן חדש זה מופיע בעדכונים אחרונים בדף הבית וכמובן בתוך עכשיו"): the same predicate as the library and the
// ciphers counter (status published, visibility public, not hidden from the Home), linked to its own page. No author name is carried.
// Match the library's publication clock (#1714). Only older records without that clock fall back to creation.
const CIPHER_SLUG = /^(?!\.{1,2}$)(?!.*%(?:2f|5c))[^/\\?#\s\u0000-\u001f\u007f]{1,200}$/i;
export function publicCipherToSystemItem(row) {
  const at = date(row?.library_published_at ?? row?.created_at), title = text(row?.title).trim();
  if (!UUID.test(row?.id || "") || !at || Date.parse(at) > Date.now() || !title || !CIPHER_SLUG.test(row.slug || "")) return null;
  if (row.status !== "published" || row.visibility !== "public" || row.home_hidden === true) return null;
  const thumbUrl = [row.saved_mini, row.image_url].map(publicStorageMedia).find(media => media?.kind === "image" && !media.rendition)?.href || null;
  return { id: `cipher:${row.id}`, kind: "source", sourceKind: "public_cipher", sourceLabel: "צופן בספרייה", label: title.slice(0, 160),
    creator: "ספריית הצפנים", at, arrivalAt: at, recordedAt: at, sourcePublishedAt: at, sourceRef: `els_records:${row.id}`,
    href: `/codes/${encodeURIComponent(row.slug)}`, thumbUrl,
    publicState: "published_cipher", researchCount: 0, numbers: [] };
}
export async function fetchSystemFeedPublicSources2029({ client = null, signal = null, siteUpdatesOnly = false, includeNotices = false } = {}) {
  const api = client || (await import("./researchViewMode.js")).getPublicResearchClient();
  const read = async query => { if (signal) query = query.abortSignal(signal); const { data, error } = await query; if (error) throw error; return Array.isArray(data) ? data : []; };
  const now = Date.now(), keys = siteUpdatesOnly ? [] : Object.keys(NOW_PUBLIC_CHANNELS_2029);
  // Only the compact ticker opts in. Keep its failure independent of the gallery.
  const weekly = siteUpdatesOnly && includeNotices;
  const since = new Date(now - 7 * 86400000).toISOString();
  // The two dated examples and the family story may fall outside the recent window.
  // Revalidate them with the World reader's public predicates, without loading article HTML.
  const history = weekly ? read(api.from("posts").select("id,slug,title,link,wp_id,date,source,home_hidden,tags")
    .in("id",[5107,5112,5164]).eq("home_hidden",false).not("tags","cs","{טיוטה}").not("tags","cs","{פורום}")
    .in("source",["wordpress","SOD1820","sod1820","source_document","ai","uploaded_file"]).limit(3))
    .then(async rows => {
      const {postRowToWorldUpdate} = await import("./worldDiscoveryStream.js");
      return rows.map(row => postRowToWorldUpdate(row)).filter(item => item?.postHref && Date.parse(item.sourcePublishedAt) <= now);
    }).catch(() => []) : [];
  const findings = weekly ? read(api.from("research_objects")
    .select("id,statement,value,created_at,status,privacy_scope,source_ref,engine_verified,person:meta->ext->personal_scope->>scope")
    .eq("privacy_scope","public").eq("status","canonical").eq("engine_verified",true)
    .gte("created_at",since).lte("created_at",new Date(now).toISOString())
    .order("created_at",{ascending:false}).limit(40))
    .then(async rows => {
      const {researchRowToWorldUpdate} = await import("./worldDiscoveryStream.js");
      return rows.flatMap(row => {
        if (!UUID.test(row.id) || !row.source_ref || row.person === "person_only" || !row.statement ||
            row.status !== "canonical" || row.privacy_scope !== "public" || row.engine_verified !== true) return [];
        const item = researchRowToWorldUpdate(row);
        return item?.humanGateVerified ? [{...item, label:text(item.label), sourceLabel:"ממצא בעולם",
          href:"/world?finding="+row.id}] : [];
      });
    }).catch(() => []) : [];
  const updates = weekly ? read(api.from("channel_updates")
    .select("id,text,channel,status,page_only,expires_at,created_at,link_url,priority,seo_title")
    .eq("status","live").eq("page_only",false).in("channel",Object.keys(NOW_PUBLIC_CHANNELS_2029))
    .or("ext_msg_id.is.null,ext_msg_id.not.like.haet337:%")
    .gte("created_at",since).lte("created_at",new Date(now).toISOString())
    .or("expires_at.is.null,expires_at.gt."+new Date(now).toISOString())
    .order("created_at",{ascending:false}).limit(40))
    .then(rows => Promise.all(rows.map(row => giluiYomiThreadItem(row,{api,now,signal}))))
    .then(items => items.filter(Boolean)).catch(() => []) : [];
  const notices = weekly
    ? read(api.from("channel_updates")
      .select("id,channel,source,status,page_only,text,link_url,created_at,expires_at,priority")
      .eq("channel", "site-news").eq("source", "admin").eq("status", "live").eq("page_only", false)
      .contains("topics", ["העת הזאת"]).like("ext_msg_id", "haet337:%")
      .gte("created_at", since).lte("created_at", new Date(now).toISOString())
      .or(`expires_at.is.null,expires_at.gt.${new Date(now).toISOString()}`)
      .order("priority", { ascending: false }).order("created_at", { ascending: false })
      .order("id", { ascending: false }).limit(12))
      .then(rows => projectHaetNotices(rows), () => [])
    : [];
  const seriesSpecs = siteUpdatesOnly ? [] : CONTENT_SERIES_2029.filter(spec => spec.approvedSources?.length);
  const seriesRead = Promise.allSettled(seriesSpecs.map(spec => fetchApprovedContentSeriesSources2029(spec.key, { client: api, signal, now })));
  const catalogRead = fetchContentSeriesCatalog2029({ client: api, limitPerSeries: 4, homeOnly: true, signal }).then(catalog => ({ catalog }), error => ({ error }));
  const cipherRead = read(api.from("els_records").select("id,slug,title,image_url,saved_mini:positions->mediaVariants->>mini,library_published_at,created_at,status,visibility,home_hidden")
    .eq("status", "published").eq("visibility", "public").or("home_hidden.is.null,home_hidden.eq.false").not("slug", "is", null)
    .order("library_published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(6)).then(rows => ({ rows }), error => ({ error }));
  let galleryQuery = api.from("gallery_images").select("id,image_url,name,description,source,published,min_tier,curator_hidden,stream_at,created_at,occurred_at,wp_gallery_id,primary_value,all_values")
    .eq("source", "update").eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true)
    .order("stream_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false });
  if (siteUpdatesOnly) galleryQuery = galleryQuery.not("image_url", "is", null).order("id", { ascending: false });
  const results = await Promise.allSettled([
    ...keys.map(channel => read(api.from("channel_updates")
      .select((channel === "or-geula" ? "seo_title," : "") + "id,text,image_url,thumb_url,channel,status,page_only,expires_at,created_at,link_url,priority")
      .eq("status", "live").eq("page_only", false).eq("channel", channel)
      .or(`expires_at.is.null,expires_at.gt.${new Date(now).toISOString()}`)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(12))),
    read(galleryQuery.limit(siteUpdatesOnly ? 40 : 10)),
  ]);
  const seriesResults = await seriesRead;
  const catalogResult = await catalogRead;
  const cipherResult = await cipherRead;
  if (signal?.aborted) throw new DOMException("Now source read canceled", "AbortError");
  const seriesItems = seriesResults.flatMap((r, i) => r.status === "fulfilled" ? r.value.items.map(item => approvedSeriesToSystemItem(item, seriesSpecs[i])).filter(Boolean) : []);
  const sourceStates = results.map((r, i) => ({ source: i < keys.length ? keys[i] : "gallery",
    status: r.status === "rejected" ? String(r.reason?.code) === "42501" ? "access_filtered" : "failed"
      : r.value.length ? "read" : "measured_empty" }));
  const seriesStates = seriesResults.map((r, i) => ({ source: `series:${seriesSpecs[i].key}`,
    status: r.status === "rejected" ? "failed" : r.value.sourceStates.some(state => state.state === "access_filtered") ? "access_filtered"
      : r.value.sourceStates.some(state => state.state !== "measured") ? "failed" : r.value.items.length ? "read" : "measured_empty" }));
  const channelItems = (await Promise.all(results.map(async (result, i) => {
    if (result.status !== "fulfilled") return [];
    if (i >= keys.length) return result.value.map(publicGalleryToSystemItem);
    return Promise.all(result.value.map(row => giluiYomiThreadItem(row, { api, now, signal }).catch(() => {
      if (!signal?.aborted) sourceStates[i] = { source: keys[i], status: "failed" };
      return null;
    })));
  }))).flat().filter(Boolean);
  if (signal?.aborted) throw new DOMException("Now source read canceled", "AbortError");
  // Series-approved occurrences go first: the same channel id keeps ONE row, enriched with its exact video/series.
  const ids = new Set(seriesItems.map(item => item.id));
  const catalogItems = catalogResult.catalog ? seriesCatalogToSystemItems(catalogResult.catalog) : [];
  const catalogState = { source: "series-posts", status: catalogResult.error ? "failed" : catalogResult.catalog.series.some(series => series.readState === "failed") ? "failed" : catalogItems.length ? "read" : "measured_empty" };
  const cipherItems = cipherResult.rows ? cipherResult.rows.map(publicCipherToSystemItem).filter(Boolean) : [];
  const cipherState = { source: "ciphers", status: cipherResult.error ? String(cipherResult.error?.code) === "42501" ? "access_filtered" : "failed" : cipherItems.length ? "read" : "measured_empty" };
  // The frame shares one admitted gallery window. Keep the original ten rows for Now, badges and latest updates.
  const discoveryItems = siteUpdatesOnly ? channelItems : [];
  const recent = siteUpdatesOnly ? discoveryItems.slice(0, 10) : channelItems;
  const [channels, activeNotices, datedPosts, research] = await Promise.all([updates, notices, history, findings]);
  const weeklyItems = [...channels, ...research];
  return { datedPosts, weeklyItems, notices: activeNotices, discoveryItems, items: [...seriesItems, ...recent.filter(item => !ids.has(item.id)), ...catalogItems, ...cipherItems], sourceStates: [...sourceStates, ...seriesStates, catalogState, cipherState] };
}

export function projectHaetNotices(rows, now = Date.now()) {
  const unique = new Map();
  for (const row of rows) {
    if (row?.channel !== "site-news" || row.source !== "admin" || !row.text) continue;
    const item = publicChannelToSystemItem(row, { now });
    if (!item?.fullText || Date.parse(item.at) > now || unique.has(item.id)) continue;
    const deadline = Date.parse(item.at) + 7 * 86400000;
    if (deadline <= now) continue;
    unique.set(item.id, { id: item.id, headline: item.fullText, href: item.href,
      expires: Math.min(deadline, row.expires_at ? Date.parse(row.expires_at) : Infinity) });
  }
  return [...unique.values()];
}
