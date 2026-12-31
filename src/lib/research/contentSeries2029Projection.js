import { stripHtml } from "../format.js";
import { getPublicResearchClient } from "./researchViewMode.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";
import { publicPostHref } from "../publicPostUrls.js";
import { PROVEN_POST_SOURCE_UPDATES } from "./postSourceUpdates2029.js";

const clean = (value) => value == null ? "" : String(value).trim();

// Adopted from 780db978a9dce428aef31d9b68cf5437170b1677; shared exact compatibility descriptors keep Home/World and Follow in step.
import { CONTENT_SERIES_2029, contentSeriesAdmissionFilter, contentSeriesByKey, contentSubSeriesByKey, contentSeriesExclusionReason } from "./contentSeries2029Identity.js";
import { publicCreditName } from "../publicIdentity.js";
export { CONTENT_SERIES_2029, contentSeriesMembershipFilter } from "./contentSeries2029Identity.js";

function isSuppressedPost(row) {
  return hasSuppressedPublicPostTag(row);
}

// Home entrances to a series' future content families: exact links to existing category pages, or a non-link "coming soon".
// Never membership, never a selector; a malformed entry is dropped.
export function seriesHomeFamilies2029(spec) {
  const seen = new Set();
  return (Array.isArray(spec?.families) ? spec.families : []).flatMap(family => {
    const key = clean(family?.key), label = clean(family?.label), category = clean(family?.category);
    if (!key || !label || seen.has(key)) return [];
    seen.add(key);
    return [{ key, label, note: clean(family.note), category: category || null,
      href: category ? `/2029/posts?category=${encodeURIComponent(category)}` : null }];
  });
}

// Home sample of a series. It is returned ONLY when the owner declared an explicit approval and an exact source Post
// reference; anything else yields null (no sample is shown, never a placeholder). The sample links to its source Post
// and never creates series membership.
export function seriesHomeTeaser2029(spec) {
  const teaser = spec?.teaser;
  if (!teaser || teaser.approval?.status !== "approved" || !clean(teaser.approval?.decisionRef)) return null;
  const text = clean(teaser.text), highlight = clean(teaser.highlight), sourceRef = clean(teaser.sourceRef);
  const post = teaser.sourcePost;
  if (!text || !highlight || !text.includes(highlight) || !/^posts:[1-9]\d*$/.test(sourceRef)
    || String(post?.id) !== sourceRef.slice("posts:".length) || !clean(post?.slug)) return null;
  // The tile block must be the Post's own, internally consistent quote: single Latin letters with positive integer values that
  // add up to the stated total, which the highlight names. Anything else hides the sample (never a wrong number).
  const tiles = Array.isArray(teaser.tiles) ? teaser.tiles : [];
  const total = Number(teaser.total);
  const tilesValid = tiles.length > 0 && tiles.every(tile => Array.isArray(tile) && /^[A-Za-z]$/.test(tile[0]) && Number.isInteger(tile[1]) && tile[1] > 0)
    && Number.isInteger(total) && tiles.reduce((sum, tile) => sum + tile[1], 0) === total && highlight.includes(String(total));
  if (!tilesValid) return null;
  const href = publicPostHref(post);
  if (!href) return null;
  return { text, highlight, sourceRef, href, sourceTitle: clean(teaser.sourceTitle), methodNote: clean(teaser.methodNote),
    step: clean(teaser.step), tiles: tiles.map(([letter, value]) => ({ letter, value })), total,
    decisionRef: clean(teaser.approval.decisionRef) };
}

const publishedFirst = (a, b) => {
  const dateOrder = (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0);
  if (dateOrder) return dateOrder;
  if (a.kind === "post" && b.kind === "post") {
    const numericOrder = Number(a.id) - Number(b.id);
    if (Number.isFinite(numericOrder) && numericOrder) return numericOrder;
  } else if (a.kind === "post" || b.kind === "post") return a.kind === "post" ? -1 : 1;
  return clean(a.sourceRef).localeCompare(clean(b.sourceRef));
};
const occurrence = item => ({ sourceRef: item.sourceRef, kind: item.kind, href: item.href,
  title: item.title, credit: item.credit || item.author || null, publishedAt: item.publishedAt });

// Exact source identity deduplicates. Media source occurrences can group by
// asset; two authored Posts remain separate even when they share a video.
export function mergeContentSeriesItems(postItems = [], sourceItems = []) {
  const items = [], byRef = new Map(), byAsset = new Map();
  for (const item of [...postItems, ...sourceItems]) {
    if (!item?.sourceRef) continue;
    const matches = [...new Set([byRef.get(item.sourceRef),
      item.kind !== "post" && item.assetKey && byAsset.get(item.assetKey)].filter(Boolean))];
    let target = matches[0];
    if (!target) {
      target = { ...item, sourceOccurrences: [] };
      items.push(target);
    }
    for (const duplicate of matches.slice(1)) {
      for (const source of duplicate.sourceOccurrences) {
        if (!target.sourceOccurrences.some(existing => existing.sourceRef === source.sourceRef)) target.sourceOccurrences.push(source);
      }
      items.splice(items.indexOf(duplicate), 1);
      for (const [ref, value] of byRef) if (value === duplicate) byRef.set(ref, target);
      for (const [key, value] of byAsset) if (value === duplicate) byAsset.set(key, target);
    }
    for (const source of item.sourceOccurrences || [occurrence(item)]) {
      if (!target.sourceOccurrences.some(existing => existing.sourceRef === source.sourceRef)) target.sourceOccurrences.push(source);
    }
    byRef.set(item.sourceRef, target);
    if (item.kind !== "post" && item.assetKey) { target.assetKey = item.assetKey; byAsset.set(item.assetKey, target); }
  }
  return items.sort(publishedFirst);
}

// Project only a Human-Gated occurrence declared by the existing series owner.
// This does not use topics, the channel name or video series_keys as admission.
export async function projectApprovedContentSeriesSource(row, asset, seriesKey, { now = Date.now() } = {}) {
  const spec = contentSeriesByKey(seriesKey);
  const approval = spec?.approvedSources?.find(item => item.sourceRef === `channel_updates:${row?.id}`);
  if (!approval || row.channel !== approval.channel || row.status !== "live" || row.page_only !== false
    || row.expires_at && (!Number.isFinite(Date.parse(row.expires_at)) || Date.parse(row.expires_at) <= now)
    || !Number.isFinite(Date.parse(row.created_at || ""))) return null;
  // Reuse the public media policy only after exact series/source admission.
  // A static import here would make Home eagerly import the deferred Now reader.
  const { publicNowMediaHref } = await import("./systemFeedPublicSources2029.js");
  const media = publicNowMediaHref(row.image_url);
  if (!media || asset?.public_id !== approval.publicAssetId || publicNowMediaHref(asset.media_url) !== media
    || !clean(asset.asset_key)) return null;
  const exactPlacement = asset.primary_source_type === "channel_update" && asset.primary_source_id === row.id;
  if (!exactPlacement) return null;
  const title = stripHtml(clean(row.seo_title || row.text));
  if (!title) return null;
  return {
    id: approval.sourceRef, sourceRef: approval.sourceRef, kind: "channel_update", title,
    excerpt: stripHtml(clean(row.text)) || null, author: publicCreditName(stripHtml(clean(row.speaker))) || null,
    credit: publicCreditName(stripHtml(clean(row.credit))) || null, channel: row.channel,
    publishedAt: row.created_at, updatedAt: row.created_at,
    imageUrl: publicNowMediaHref(row.thumb_url) || publicNowMediaHref(asset.thumb_url || asset.poster_url),
    href: `/video/${asset.public_id}`, assetKey: asset.asset_key,
    // Exact public media object (same policy as imageUrl) so a reader can play it on selection.
    mediaUrl: media,
    decisionRef: approval.decisionRef,
  };
}

function canceled(signal) {
  if (signal?.aborted) throw new DOMException("Series reading canceled", "AbortError");
}

export async function fetchApprovedContentSeriesSources2029(seriesKey, {
  client = getPublicResearchClient(), signal, now = Date.now(),
} = {}) {
  const spec = contentSeriesByKey(seriesKey);
  canceled(signal);
  const results = await Promise.all((spec?.approvedSources || []).map(async approval => {
    try {
      canceled(signal);
      const id = approval.sourceRef.slice("channel_updates:".length);
      let sourceQuery = client.from("channel_updates")
        .select("id,channel,status,page_only,expires_at,created_at,text,seo_title,speaker,credit,image_url,thumb_url")
        .eq("id", id).eq("channel", approval.channel).eq("status", "live").eq("page_only", false)
        .or(`expires_at.is.null,expires_at.gt.${new Date(now).toISOString()}`).limit(1);
      if (signal) sourceQuery = sourceQuery.abortSignal(signal);
      const source = await sourceQuery;
      canceled(signal);
      if (source.error) throw source.error;
      const row = source.data?.[0];
      if (!row || row.id !== id || row.channel !== approval.channel || row.status !== "live" || row.page_only !== false
        || row.expires_at && (!Number.isFinite(Date.parse(row.expires_at)) || Date.parse(row.expires_at) <= now)) {
        return { sourceRef: approval.sourceRef, state: "access_filtered", item: null };
      }
      let assetQuery = client.from("video_media_assets_v1")
        .select("public_id,asset_key,media_url,thumb_url,poster_url,primary_source_type,primary_source_id")
        .eq("public_id", approval.publicAssetId).limit(1);
      if (signal) assetQuery = assetQuery.abortSignal(signal);
      const asset = await assetQuery;
      canceled(signal);
      if (asset.error) throw asset.error;
      const item = await projectApprovedContentSeriesSource(row, asset.data?.[0], spec.key, { now });
      canceled(signal);
      return { sourceRef: approval.sourceRef, state: item ? "measured" : "failed", item };
    } catch (error) {
      canceled(signal);
      return { sourceRef: approval.sourceRef, state: error?.code === "42501" ? "access_filtered" : "failed", item: null };
    }
  }));
  canceled(signal);
  return { items: mergeContentSeriesItems([], results.map(result => result.item).filter(Boolean)),
    sourceStates: results.map(({ sourceRef, state }) => ({ sourceRef, state })) };
}

export function projectContentSeriesItems(rows = [], spec = {}) {
  const items = [];
  const excluded = [];
  const seen = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const notAdmitted = contentSeriesExclusionReason(row, spec);
    if (notAdmitted) {
      excluded.push({ id: row?.id == null ? null : String(row.id), reason: notAdmitted });
      continue;
    }
    if (isSuppressedPost(row)) {
      excluded.push({ id: row?.id == null ? null : String(row.id), reason: "draft_or_forum" });
      continue;
    }
    const slug = clean(row?.slug);
    const title = stripHtml(clean(row?.title));
    if (!slug || !title) {
      excluded.push({ id: row?.id == null ? null : String(row.id), reason: !slug ? "no_slug" : "no_title" });
      continue;
    }
    if (seen.has(String(row.id))) continue;
    seen.add(String(row.id));
    items.push({
      id: String(row.id),
      slug,
      title,
      excerpt: stripHtml(clean(row?.excerpt)) || null,
      author: publicCreditName(row?.author) || null,
      imageUrl: clean(row?.thumb_url || row?.image_url) || null,
      // The Post's own cover (not its thumbnail), for a card drawn large: the Home's pinned lead (ZURIEL 17.11.2026).
      coverUrl: clean(row?.image_url) || null,
      publishedAt: row?.date || null,
      updatedAt: row?.modified || row?.date || null,
      categories: Array.isArray(row?.categories) ? row.categories.filter(Boolean).map(String) : [],
      href: publicPostHref(row),
      sourceRef: `posts:${row.id}`,
      kind: "post",
    });
  }
  return { items: items.sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0)), excluded };
}

// Home option C (ZURIEL 8.11.2026): one row per content family. A family shows the NEWEST series member whose own category is the
// family's category (display grouping of already-admitted members; it never admits, assigns or changes anything). A family with a category
// but no member keeps its link only; a family without a category is a "soon" label. Members shown by no row are returned as `rest`.
export function seriesFamilyRows2029(items, families) {
  const list = (Array.isArray(items) ? items : []).slice().sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));
  const shown = new Set();
  const rows = [], soon = [];
  for (const family of Array.isArray(families) ? families : []) {
    if (!family.href) { soon.push(family); continue; }
    const category = family.category || null;
    const item = category ? list.find(candidate => !shown.has(candidate.sourceRef || candidate.id) && Array.isArray(candidate.categories) && candidate.categories.includes(category)) || null : null;
    if (item) shown.add(item.sourceRef || item.id);
    rows.push({ ...family, item });
  }
  return { rows, soon, rest: list.filter(item => !shown.has(item.sourceRef || item.id)) };
}

export function buildContentSeriesCatalog2029(results = [], { homeOnly = false } = {}) {
  const byKey = new Map((Array.isArray(results) ? results : []).map((result) => [result?.key, result]));
  const series = CONTENT_SERIES_2029.map((spec) => {
    const result = byKey.get(spec.key) || {};
    const projected = projectContentSeriesItems(result.rows, spec);
    const sourceItems = result.sourceItems || [];
    const sourceStates = result.sourceStates || [];
    const items = mergeContentSeriesItems(projected.items, sourceItems);
    const failed = result.failed || sourceStates.some(source => source.state !== "measured");
    const total = result.total != null && Number.isFinite(Number(result.total)) ? Number(result.total) : null;
    return {
      key: spec.key,
      label: spec.label,
      entityKind: "series",
      decisionId: spec.decisionId,
      writerLabel: spec.writerLabel,
      publisherLabel: spec.publisherLabel,
      priorityLane: spec.priorityLane,
      homeTeaser: seriesHomeTeaser2029(spec),
      relationNote: spec.relationNote,
      mappingState: "approved_identity_partial_membership",
      homeOnly,
      total,
      items,
      sourceItems,
      sourceStates,
      sourceTotal: result.sourcesRequested && sourceStates.length && sourceStates.every(source => source.state === "measured") ? sourceItems.length : null,
      sourcesRequested: result.sourcesRequested === true,
      hasApprovedSources: Boolean(spec.approvedSources?.length),
      excluded: projected.excluded,
      readState: !byKey.has(spec.key) ? "not_loaded" : failed ? items.length ? "partial" : "failed"
        : items.length ? "measured" : spec.approvedSources?.length && !result.sourcesRequested ? "not_loaded" : "measured_empty",
    };
  });
  return {
    series,
    byKey: Object.fromEntries(series.map((item) => [item.key, item])),
    note: "One shared Home/World series projection. Series, topic, writer, publisher, post and media remain distinct identities; exact tags/categories are compatibility evidence, not truth authority.",
  };
}

const SERIES_POST_COLUMNS = "id,slug,title,excerpt,author,categories,tags,image_url,thumb_url,date,modified,home_hidden,source,link,wp_id";
async function fetchSeriesPreview(spec, { client, limit, homeOnly, signal, media=false }) {
  const filter = contentSeriesAdmissionFilter(spec);
  if (!client || !filter) return { key: spec.key, rows: [], total: null, failed: true };
  let query = client
    .from("posts")
    .select(media ? SERIES_POST_COLUMNS+",content" : SERIES_POST_COLUMNS, { count: "exact" })
    .or(filter)
    .or(publicPostOnlyFilter());
  if (homeOnly) query = query.eq("home_hidden", false);
  if (signal) query = query.abortSignal(signal);
  const { data, error, count } = await query
    .order("date", { ascending: false, nullsFirst: false })
    .order("id", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return {
    key: spec.key,
    rows: Array.isArray(data) ? data : [],
    total: count != null && Number.isFinite(Number(count)) ? Number(count) : null,
  };
}

// ONE read of the series catalog serves Home and the shared feed's details (ZURIEL 8.11.2026: no duplicate reads, no change of content or
// counts). The default (non-injected) reader always reads the SUPERSET both consumers need (primary SUPERSET_PRIMARY, others SUPERSET_OTHER, newest
// first, window-free) once per minute; each caller then gets its own exact shape from it:
//  - the feed's details: the first `limitPerSeries` rows of every series, exactly as before (no window);
//  - Home (`homeDisplay`): each series' explicit `homeDisplay.limit` inside its `windowDays` (null = no window).
// An injected `client` other than the default public one (tests) keeps the direct, uncached read with the requested limits.
const SUPERSET_PRIMARY = 6, SUPERSET_OTHER = 4, CATALOG_TTL_MS = 60 * 1000;
let sharedCatalogRead = null;
function resetSharedCatalogRead() { sharedCatalogRead = null; }
export { resetSharedCatalogRead as resetSharedCatalogRead2029 };
function supersetLimit(spec) { return spec.priorityLane === "primary" ? SUPERSET_PRIMARY : SUPERSET_OTHER; }
function readSharedCatalogRows(homeOnly) {
  const now = Date.now();
  if (sharedCatalogRead && sharedCatalogRead.homeOnly === homeOnly && now - sharedCatalogRead.at < CATALOG_TTL_MS) return sharedCatalogRead.promise;
  const client = getPublicResearchClient();
  const promise = Promise.all(CONTENT_SERIES_2029.map(spec =>
    fetchSeriesPreview(spec, { client, limit: supersetLimit(spec), homeOnly, signal: null })
      .catch(() => ({ key: spec.key, rows: [], total: null, failed: true }))));
  const entry = { homeOnly, at: now, promise };
  sharedCatalogRead = entry;
  // A read that failed anywhere is never reused.
  promise.then(rows => { if (rows.some(row => row.failed) && sharedCatalogRead === entry) sharedCatalogRead = null; }, () => { if (sharedCatalogRead === entry) sharedCatalogRead = null; });
  return promise;
}

// Pure: the exact shape each consumer gets from the shared superset rows (see above).
export function shapeSharedCatalogRows2029(rows, { homeDisplay = false, limit = 4, primaryLimit = null, now = Date.now() } = {}) {
  return CONTENT_SERIES_2029.map(spec => {
    const read = (Array.isArray(rows) ? rows : []).find(row => row.key === spec.key) || { key: spec.key, rows: [], total: null, failed: true };
    let list = Array.isArray(read.rows) ? read.rows : [];
    if (homeDisplay) {
      const display = spec.homeDisplay || { limit, windowDays: null };
      if (display.windowDays) {
        const since = now - display.windowDays * 24 * 60 * 60 * 1000;
        list = list.filter(row => Number.isFinite(Date.parse(row?.date)) && Date.parse(row.date) >= since);
      }
      list = list.slice(0, display.limit);
    } else {
      const cap = spec.priorityLane === "primary" && Number(primaryLimit) > 0 ? Math.max(limit, Math.min(Math.floor(Number(primaryLimit)), SUPERSET_PRIMARY)) : limit;
      list = list.slice(0, cap);
    }
    return { ...read, rows: list, sourceItems: [], sourceStates: [], sourcesRequested: false };
  });
}

export async function fetchContentSeriesCatalog2029(options = {}) {
  const {
    client = null,
    limitPerSeries = 4,
    homeOnly = false,
    signal,
    sourceSeriesKey = null,
    primaryLimit = null,
    homeDisplay = false,
    now = Date.now(),
  } = options;
  const limit = Math.max(1, Math.min(Number(limitPerSeries) || 4, 12));
  canceled(signal);
  // Only the default public reader (no other injected client, no approved-source read) shares; everything else reads directly as before.
  const shared = (!client || client === getPublicResearchClient()) && !sourceSeriesKey && limit <= SUPERSET_OTHER && !(Number(primaryLimit) > SUPERSET_PRIMARY);
  if (shared) {
    const rows = await readSharedCatalogRows(homeOnly);
    canceled(signal);
    return buildContentSeriesCatalog2029(shapeSharedCatalogRows2029(rows, { homeDisplay, limit, primaryLimit, now }), { homeOnly });
  }
  const direct = client || getPublicResearchClient();
  // The primary series (reality-map) may be read deeper than the others in the SAME single read per series (Home's flagship
  // list). Every other series keeps `limit`; membership, ordering and the public boundary are unchanged.
  const limitFor = spec => spec.priorityLane === "primary" && Number(primaryLimit) > 0 ? Math.max(limit, Math.min(Math.floor(Number(primaryLimit)), 24)) : limit;
  const results = await Promise.all(CONTENT_SERIES_2029.map(async spec => {
    const sourcesRequested = sourceSeriesKey === spec.key && Boolean(spec.approvedSources?.length);
    const [posts, sources] = await Promise.all([
      fetchSeriesPreview(spec, { client: direct, limit: limitFor(spec), homeOnly, signal }).catch(error => {
        if (signal?.aborted) throw error;
        return { key: spec.key, rows: [], total: null, failed: true };
      }),
      sourcesRequested ? fetchApprovedContentSeriesSources2029(spec.key, { client: direct, signal })
        : Promise.resolve({ items: [], sourceStates: [] }),
    ]);
    return { ...posts, sourceItems: sources.items, sourceStates: sources.sourceStates, sourcesRequested };
  }));
  canceled(signal);
  return buildContentSeriesCatalog2029(results, { homeOnly });
}

// The newest members of ONE series, for a surface that lists that series alone (ZURIEL 29.11.2026: the footer's "מימד חמש" row, restored
// from the old footer). The same admission, public boundary, order and projection as the catalog read above (fetchSeriesPreview +
// projectContentSeriesItems): no second membership rule, no new query shape, nothing written.
export async function fetchContentSeriesMembers2029(seriesKey, { media=false, limit = 12, signal = null, client = null } = {}) {
  const spec = CONTENT_SERIES_2029.find(item => item.key === seriesKey);
  if (!spec) return [];
  const read = await fetchSeriesPreview(spec, { client: client || getPublicResearchClient(), limit: Math.max(1, Math.min(Number(limit) || 12, 24)), homeOnly: media, media, signal });
  const items = projectContentSeriesItems(read.rows, spec).items;
  return media ? withKind337(items, read.rows) : items;
}

// The members of one SUB-SERIES (ZURIEL 2.12.2026, "מעבר לכוכבים" inside "מימד חמש"): the parent's own admission filter and public boundary, plus the sub-series' exact tag. Same
// projection, order and bounds as the parent's read; one small read. Never throws: a failure is an empty list.
export async function fetchContentSubSeriesMembers2029(subKey, { media=false, limit = 12, signal = null, client = null } = {}) {
  const sub = contentSubSeriesByKey(subKey);
  const parent = sub ? CONTENT_SERIES_2029.find(item => item.key === sub.parent) : null;
  const filter = parent ? contentSeriesAdmissionFilter(parent) : null;
  const tag = sub?.membership?.find(rule => rule.field === "tags")?.value;
  const reader = client || getPublicResearchClient();
  if (!filter || !tag || !reader) return [];
  let query = reader.from("posts").select(media ? SERIES_POST_COLUMNS+",content" : SERIES_POST_COLUMNS).or(filter).or(publicPostOnlyFilter()).eq("home_hidden", false).contains("tags", [tag]);
  if (signal) query = query.abortSignal(signal);
  const rows = await Promise.resolve(query.order("date", { ascending: false, nullsFirst: false }).order("id", { ascending: true }).limit(Math.max(1, Math.min(Number(limit) || 12, 24))))
    .then(({ data, error }) => (error ? [] : Array.isArray(data) ? data : []), () => []);
  const items = projectContentSeriesItems(rows, parent).items;
  return media ? withKind337(items, rows) : items;
}

// The members of one series that carry a REGISTERED, proven update (a unit or station added to the Post's body). Such a Post can be newer in its own activity than the six
// publications the catalog reads (ZURIEL 7.12.2026, live acceptance: a discovery added to an older Post did not reach the Home's map or the feeds). One bounded read by the
// registered ids (the registry is small), through the same admission filter, public boundary and projection as the catalog; no registered Post: no request. Never throws.
export async function fetchContentSeriesRegisteredMembers2029(seriesKey, { signal = null, client = null } = {}) {
  const spec = CONTENT_SERIES_2029.find(item => item.key === seriesKey);
  const filter = spec ? contentSeriesAdmissionFilter(spec) : null;
  const ids = Object.keys(PROVEN_POST_SOURCE_UPDATES).map(Number).filter(Number.isSafeInteger).slice(0, 24);
  const reader = client || getPublicResearchClient();
  if (!filter || !ids.length || !reader) return [];
  let query = reader.from("posts").select(SERIES_POST_COLUMNS).or(filter).or(publicPostOnlyFilter()).eq("home_hidden", false).in("id", ids);
  if (signal) query = query.abortSignal(signal);
  const rows = await Promise.resolve(query.limit(ids.length)).then(({ data, error }) => (error ? [] : Array.isArray(data) ? data : []), () => []);
  return projectContentSeriesItems(rows, spec).items;
}

// The newest members of each FAMILY of one series (ZURIEL 2.12.2026: the flagship map's family rows must show their newest Post, not an empty note because the Post
// is older than the Home's six-row window). Same admission filter, public boundary, order and projection as the catalog read; one small read per family category
// (`perFamily` rows each), a family without a category is not read. Never throws: a family that fails to read stays as it was (empty).
// `category` (ZURIEL 29.12.2026): the same one read for one category of the series, in place of its families (the reality map under the updates of the Home).
export async function fetchContentSeriesFamilyMembers2029(seriesKey, { signal = null, perFamily = 4, client = null, category = null } = {}) {
  const spec = CONTENT_SERIES_2029.find(item => item.key === seriesKey);
  const filter = spec ? contentSeriesAdmissionFilter(spec) : null;
  const categories = category ? [category] : (spec?.families || []).map(family => family.category).filter(Boolean);
  const reader = client || getPublicResearchClient();
  if (!filter || !categories.length || !reader) return [];
  const each = Math.max(1, Math.min(Number(perFamily) || 4, 8));
  const read = (cats, limit) => {
    let query = reader.from("posts").select(SERIES_POST_COLUMNS).or(filter).or(publicPostOnlyFilter()).eq("home_hidden", false).overlaps("categories", cats);
    if (signal) query = query.abortSignal(signal);
    return Promise.resolve(query.order("date", { ascending: false, nullsFirst: false }).order("id", { ascending: true }).limit(limit))
      .then(({ data, error }) => (error ? [] : Array.isArray(data) ? data : []), () => []);
  };
  // ONE read for all the families (337, 2.12.2026: it was one request per family, three on every Home visit). A family that the shared window did not reach (its newest Post is older than
  // the other families' newest) is read on its own, so a family still shows its own newest Post however old it is: the guarantee is unchanged, the usual cost is one request.
  const rows = await read(categories, each * categories.length * 2);
  const has = category => rows.some(row => Array.isArray(row?.categories) && row.categories.includes(category));
  const missing = category ? [] : categories.filter(category => !has(category));
  const extra = await Promise.all(missing.map(category => read([category], each)));
  const seen = new Set(), all = [];
  for (const row of [...rows, ...extra.flat()]) if (!seen.has(row?.id)) { seen.add(row?.id); all.push(row); }
  return projectContentSeriesItems(all, spec).items;
}

async function withKind337(items, rows) {
 const {dimensionFiveItem2029} = await import('./dimensionFiveSeries2029.js');
 return items.map(item=>({...item,kind337:dimensionFiveItem2029(rows.find(row=>String(row.id)===item.id))?.kind||'article'}));
}
