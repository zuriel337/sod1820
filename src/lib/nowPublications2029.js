import { BRAND_LOCKUP_NAV_2029 } from "./brandAssets2029.js";
// "Now" publications window: pure presentation projection over the EXISTING system feed rows
// (useSystemFeed2029 -> feedRows). No network, store, ranking or second reader.
// One publication is ONE row: identity comes from feed row ids / sourceRefs (see mergeSystemFeedItems);
// the same row model feeds the compact Now list, its filters and its detail. Similar wording never merges rows.
// Series, source/channel, content family and media type stay SEPARATE dimensions (CONTENT-AUDIENCES-HYBRID-NOW).
import { resolveUnitMessage, featuredCentralWithUnit } from "./research/postSemanticDesign2029.js";
import { realityMapPreviewEnabled } from "./research/realityMap2029.js";
import { publicAuthorName, SYSTEM_BYLINE } from "./publicIdentity.js";
import { contentSeriesByKey, contentSeriesKeysForPost } from "./research/contentSeries2029Identity.js";
import { PROVEN_POST_SOURCE_UPDATES } from "./research/postSourceUpdates2029.js";
import { publicPostUnitHref } from "./publicPostUrls.js";
import { publicStorageMedia } from "./mediaEgressGuard.js";
import { GROUP_SOURCE_CHANNELS, groupWriterPinListed } from "./research/worldGroupSource.js";
import { plainWhatsappText } from "./community/whatsappFormatting2029.js";

// Public name of the shared series is "מסרים"; the historical source titles and the series key stay untouched.
export const NOW_SERIES_PUBLIC_LABEL = Object.freeze({ "messages-from-righteous": "מסרים" });
export const nowSeriesLabel = (key, fallback = "") => NOW_SERIES_PUBLIC_LABEL[key] || fallback;

// Exact public category names (compatibility evidence, never inferred from wording).
const MESSAGE_CATEGORIES = Object.freeze(["מסרים", "רמזים מצדיקים"]);
const HINT_CATEGORIES = Object.freeze(["רמזי הגאולה", "רמזים חזקים"]);
const HINT_CHANNELS = Object.freeze(["reality-code"]);
const VIDEO_CATEGORY = "וידאו";

// Hierarchy (ZURIEL / GPT 5.11.2026): the public source path first, then messages (including Or HaGeula),
// then the reality stream; "all" and the remaining lenses follow. Lens = presentation only; rows are never re-ranked.
export const NOW_PRIMARY_LENSES = Object.freeze(["sources", "messages", "reality"]);
export const NOW_LENSES = Object.freeze([
  // "all" is first: the window opens on it (ZURIEL 6.11.2026; NOW-CENTRAL-HANDOFF-20261103 lists הכול first), so the active chip is
  // always visible without scrolling the chip row on a phone. The primary lenses keep their relative order.
  Object.freeze({ id: "all", label: "הכול" }),
  Object.freeze({ id: "sources", label: "מקורות ציבוריים" }),
  Object.freeze({ id: "messages", label: "מסרים ואור הגאולה" }),
  Object.freeze({ id: "reality", label: "זרם המציאות" }),
  Object.freeze({ id: "series", label: "סדרות" }),
  Object.freeze({ id: "hints", label: "רמזי גאולה וקוד המציאות" }),
]);
const MESSAGE_CHANNELS = Object.freeze(["or-geula"]);
export const NOW_MEDIA = Object.freeze([
  Object.freeze({ id: "video", label: "וידאו" }),
  Object.freeze({ id: "image", label: "תמונה" }),
  Object.freeze({ id: "text", label: "טקסט" }),
]);

// Presentation-only colour family of a row / lens chip (never ranking, never a claim): drives CSS hue only.
export const NOW_LENS_TONE = Object.freeze({ all: "sky", sources: "ember", messages: "gold", reality: "teal", series: "violet", hints: "rose" });
// ZURIEL 11.11.2026 (Royal, second pass): one clear hue per KIND of publication, from the same approved tone set — a public group source
// (unchecked) is turquoise, Or HaGeula / messages gold, a series violet, hints rose, the site's own Posts sky. Presentation only, never a claim.
const toneOf = (lenses, unverified) => unverified ? "teal" : lenses.has("messages") ? "gold" : lenses.has("hints") ? "rose"
  : lenses.has("series") ? "violet" : lenses.has("reality") ? "teal" : "sky";

// Source logos (small webp copies of the approved logos: Or HaGeula = the broadcast logo, ELS = Bible-cipher research, site = the crown).
// A logo only names WHERE a row comes from; it never claims verification. Unverified group sources get none. The series session adds
// per-series logos here only when the series is OURS and ZURIEL approved its logo; no logo is the default.
export const NOW_SOURCE_LOGOS = Object.freeze({
  "or-geula": Object.freeze({ src: "/brand/2029/source-logos/or-geula.webp", label: "אור הגאולה" }),
  els: Object.freeze({ src: "/brand/2029/source-logos/els.webp", label: "הצופן התנכי" }),
  site: Object.freeze({ src: BRAND_LOCKUP_NAV_2029.src, label: BRAND_LOCKUP_NAV_2029.alt }),
});
// OUR logos mark OUR material only (ZURIEL 6.11.2026): Or HaGeula channel, ELS findings, and posts whose public byline is the system
// identity. A named human writer or a third-party series (e.g. מה קורה הבורא, מימד חמש, סוד החשמל) never gets a site logo: default is none.
// 16.11.2026 (ZURIEL): the reality-map series and the reality stream ("זרם המציאות", the site's own gallery updates) are OURS too, so they carry our logo.
const logoKeyOf = ({ unverified, isChannel, channel, kind, isPost, isGallery, author, seriesKey }) => {
  if (unverified) return null;
  if (isGallery || (isPost && seriesKey === REALITY_MAP_LATEST_KEY)) return "site";
  if (isChannel && channel === "site-news") return "site";
  // Or HaGeula: no picture of theirs at all, not even the round logo (ZURIEL 19.11.2026); the row shows its glyph and its name.
  if (isChannel && channel === "or-geula") return null;
  if (kind === "finding" || kind === "convergence") return "els";
  if (isPost && !seriesKey && publicAuthorName(author) === SYSTEM_BYLINE) return "site";
  return null;
};

const DIMENSION_FIVE_KEY = "dimension-five";
const VIDEO_URL = /\.(?:mp4|webm|mov|m4v)(?:[?#].*)?$/i;
// Audio is recognised by the shared public-media rule (kind from the canonical path), so only admitted public storage audio plays here.
const isPublicAudio = url => publicStorageMedia(url)?.kind === "audio";
// Raw media addresses are storage plumbing, never reading text.
const RAW_MEDIA_URL = /(?:https?:)?\/\/[^\s<>"'\])]+\.(?:mp4|webm|mov|m4v)(?:\?[^\s<>"'\])]*)?/gi;

/** Reading text with raw video/storage addresses removed (the source row itself is never rewritten). */
export function cleanNowText(value) {
  return String(value == null ? "" : value)
    .replace(RAW_MEDIA_URL, " ")
    .replace(/[ \t ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/^[\s\-–—·•:|]+|[\s\-–—·•:|]+$/g, "")
    .trim();
}

/** Short visual title: first words only, cut at a word boundary. Full text stays in the detail. */
export function shortNowTitle(value, max = 84) {
  // Addresses belong to the detail, not the one-line title.
  const text = cleanNowText(value).replace(/(?:https?:\/\/|www\.)\S+|\[(?:קישור|מספר|דוא״ל)\]/gi, " ").replace(/[ \t]+/g, " ").trim().split("\n").map(line => line.trim()).filter(Boolean)[0] || "";
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.55 ? cut.slice(0, space) : cut).replace(/[\s,.;:!?\-–—]+$/g, "")}…`;
}

const list = value => Array.isArray(value) ? value : [];
const clean = value => value == null ? "" : String(value).trim();
const hasAny = (values, wanted) => list(values).some(value => wanted.includes(value));

/**
 * The words of the message itself (not only a headline). Since ZURIEL 25.12.2026 the community's own messages are shown whole too, including unverified group
 * arrivals (their text is already redacted when the row is built); each is still labelled unverified. The excerpt is the message up to 1,200 characters.
 * When the short title is just the beginning of the text, the text replaces it (`excerptIsLead`) instead of repeating it.
 */
export function nowExcerpt({ title, fullText, summary }) {
  const body = (fullText || summary || "").replace(/\s+/g, " ").trim();
  if (!body || body === title) return { excerpt: "", excerptIsLead: false };
  const stem = title.replace(/[…\s]+$/g, "");
  const lead = body.startsWith(stem) && body.length > stem.length;
  return { excerpt: body.slice(0, 1200), excerptIsLead: lead };
}

/**
 * The opened row (ZURIEL 25.12.2026: the message was shown twice). Its words stand ONCE: a headline that is a line of its own, and the rest under it. When the message
 * has no such line (it opens with a sentence, a number or a gematria), there is no headline and the whole message is the body, where its numbers can be pressed.
 */
export function nowOpenedText(model) {
  const full = model?.fullText || "", title = model?.title || "";
  if (!full) return { headline: title, body: "" };
  const plain = plainWhatsappText(full).replace(/\s+/g, " ").trim(), stem = title.replace(/[…\s]+$/g, "");
  if (stem && !plain.startsWith(stem)) return { headline: title, body: full };
  const cut = full.indexOf("\n"), first = plainWhatsappText(cut < 0 ? full : full.slice(0, cut)).trim();
  if (first.length <= 90 && /[א-ת]/.test(first) && !/\d|https?:/.test(first)) return { headline: first, body: cut < 0 ? "" : full.slice(cut + 1) };
  return { headline: "", body: full };
}

/** Compact, filterable model for one feed row (see feedRows). */
export function nowRowModel(row) {
  const item = row?.item || {};
  const categories = list(item.categories), tags = list(item.tags);
  const isGroup = item.sourceKind === "group_message", isPost = item.sourceKind === "post";
  const isDiscussion = item.sourceKind === "community_thread";
  const isGallery = item.sourceKind === "gallery_update", isChannel = item.sourceKind === "channel_update";
  const media = item.mediaHref || item.mediaUrl || item.media?.url || null;
  // Or HaGeula rows in the LIST stay without their pictures (ZURIEL 19.11.2026: no thumbnail, no poster, no picture preview), in "עכשיו" and
  // on Home (both read this model). When the reader OPENS the row, its picture or video is shown right here, without leaving the page
  // (ZURIEL 30.11.2026, superseding the 19.11 "no image" for the opened row; 24.11.2026 already played its video in place): the image, the
  // on-demand player and a YouTube/Vimeo card in its words. Audio is not a picture and stays.
  const textOnly = isChannel && item.channel === "or-geula";
  const href = row?.href || null;
  const groupMediaKind = isGroup ? item.media?.kind : null; // a group source declares its own media kind
  const video = groupMediaKind === "video" || (!groupMediaKind && Boolean(media && VIDEO_URL.test(media))) || /^\/video\/[^/]+\/?$/.test(href || "")
    || (isPost && categories.includes(VIDEO_CATEGORY));
  const audio = !video && (groupMediaKind ? groupMediaKind === "audio" : Boolean(media && isPublicAudio(media)));
  const image = !video && !audio && (groupMediaKind ? groupMediaKind === "image" : Boolean(media || isGallery));
  // the post id lets an explicit series admission (an approved Post id, e.g. the first reality-map post) count, exactly as it does in the catalog: the same rule, one source
  const postId = isPost ? Number(/^post:(\d+)$/.exec(String(item.id || ""))?.[1]) || undefined : undefined;
  const seriesKey = item.seriesKey || (isPost ? contentSeriesKeysForPost({ id: postId, categories, tags, author: item.author })[0] || null : null);
  const seriesLabel = seriesKey ? nowSeriesLabel(seriesKey, item.seriesLabel || contentSeriesByKey(seriesKey)?.label || "") : "";
  // A Post edit is not automatically a proven NEW unit. In the owner's flagship
  // only, the public modified timestamp is an ordinary edit signal for "עכשיו".
  // Never re-date its publication or move an older unit's verified addedAt.
  const publishedOrProvenAt = Date.parse(row?.at || "") || 0;
  const editedAt = isPost && seriesKey === REALITY_MAP_LATEST_KEY ? Date.parse(item.sourceUpdatedAt || "") || 0 : 0;
  const postEdited = editedAt > Math.max(publishedOrProvenAt, latestRegisteredUpdate(row?.id));
  // A public group source is labelled by its GROUP (the source); the writer stays in the byline.
  const hasGroupSource = isGroup || isDiscussion;
  const groupLabel = hasGroupSource ? clean(item.sourceGroupLabel) : "";
  // The site's own stored source name (sod1820) is shown as its one public credit.
  const creator = /^sod ?1820$/i.test(item.creator || "") ? SYSTEM_BYLINE : item.creator;
  const sourceName = hasGroupSource ? (groupLabel || creator || "מקור ציבורי")
    : isChannel ? (item.sourceLabel || creator || "")
    : isGallery ? (item.sourceLabel || "זרם המציאות")
    : isPost ? (item.sourceLabel === "פוסט מקור באתר" ? "" : item.sourceLabel || "") || creator || ""
    : (creator || "");
  const unverified = isGroup;
  // The SOURCE of the row by a stable key (ZURIEL 11.11.2026: one source picker is the primary control). A group is its group (Zvi stays the
  // writer, never the source); a channel is its channel; a series Post is its series; any other Post is "פרסומי האתר". Series, category,
  // source and Post identity stay separate: this key never reads a category.
  const groupKey = hasGroupSource ? clean(item.sourceGroup?.key) || "" : "";
  // A channel that is also a public source group («הגילוי היומי»: channel and group gilui-yomi) is ONE source in the picker (ZURIEL 19.11.2026).
  const sourceKey = hasGroupSource ? `group:${groupKey || "neutral"}` : isChannel && item.channel ? (GROUP_SOURCE_CHANNELS[item.channel] ? `group:${item.channel}` : `channel:${item.channel}`)
    : isPost && seriesKey ? `series:${seriesKey}` : isPost ? "site:posts" : isGallery ? "site:reality" : row?.kind === "finding" || row?.kind === "convergence" ? "site:els" : "site:other";
  const typeLabel = unverified ? "מקור · טרם נבדק"
    : isDiscussion ? "לדיון בקהילה"
    : row?.kind === "convergence" ? "התכנסות" : row?.kind === "finding" ? "ממצא"
    : postEdited ? "פוסט · נערך" : item.sourceUpdate ? "עדכון מקור" : video ? "סרטון" : audio ? "הקלטה" : image ? "תמונה" : isPost ? "פוסט" : "עדכון";
  const lenses = new Set(["all"]);
  if (seriesKey) lenses.add("series");
  if (isGroup) lenses.add("sources");
  if (seriesKey === "messages-from-righteous" || hasAny(categories, MESSAGE_CATEGORIES) || (isChannel && MESSAGE_CHANNELS.includes(item.channel))) lenses.add("messages");
  if (isGallery || (isChannel && HINT_CHANNELS.includes(item.channel))) lenses.add("reality");
  if (hasAny(categories, HINT_CATEGORIES) || (isChannel && HINT_CHANNELS.includes(item.channel))) lenses.add("hints");
  // The unit's MAIN MESSAGE (ZURIEL 12.11.2026, section 4) is the central caption of its update here: the same canonical unit record the
  // Post reads, never a copy. Preview-only today (the choice is browser-local and there is no canonical store yet).
  const mainMessage = realityMapPreviewEnabled() && item.sourceUpdate ? resolveUnitMessage(String(item.sourceUpdate.sourceRef || "").replace(/^posts:/, ""), item.sourceUpdate.targetId) : null;
  const fullText = cleanNowText(mainMessage || item.fullText);
  const summary = cleanNowText(mainMessage || item.summary);
  const publication = isChannel ? item.publication : null;
  const title = publication?.seo?.title || shortNowTitle(plainWhatsappText((postEdited ? item.sourcePostTitle || item.label : row?.title) || item.label)) || (video ? "סרטון" : image ? "תמונה" : "עדכון");
  const byline = [seriesLabel, sourceName, isGroup ? creator : ""].filter((part, index, all) => part && all.indexOf(part) === index);
  // Two pin kinds, one order (ZURIEL 11.11.2026): the owner's own pin (the Home featured item) leads; a writer pin follows it; then everything
  // else by time. A writer pin exists ONLY on a public group arrival (already proved by the server: group proof, verified number, approved
  // writer) whose writer is listed for its group (GROUP_WRITER_PINS_2029 — שחר יצחק קנדרו and יניב לוי in «הגילוי היומי») and that has a
  // real end time. A group arrival is never an owner pin; a writer pin on anything else is ignored.
  const writerPin = isGroup && item.pinned === true && item.pinKind === "writer" && typeof item.pinUntil === "string"
    && Number.isFinite(Date.parse(item.pinUntil)) && groupWriterPinListed(item.sourceGroup?.key, item.creatorSlug);
  const pinKind = writerPin ? "writer" : item.pinned === true && !isGroup && item.pinKind !== "writer" ? "owner" : null;
  return {
    id: row?.id, row, item, title, byline, typeLabel, unverified, mainMessage,
    tone: toneOf(lenses, unverified),
    // Pinned by the owner (the Home featured item): stays first in "עכשיו" whatever its time; how pinning is governed is to be set in the contracts.
    // A writer pin (pinKind "writer") stays at the top too, under the owner's pin, until its pinUntil. It keeps the row's source status
    // ("מקור · טרם נבדק"): a pin changes the order only, never what the row is.
    pinned: Boolean(pinKind), pinKind,
    // A blinking dot attached to the title marks an update the owner flagged (the Home featured Post update). Its label is the accessible name.
    dot: typeof item.liveDot === "string" && item.liveDot ? item.liveDot : null,
    logo: NOW_SOURCE_LOGOS[logoKeyOf({ unverified, isChannel, channel: item.channel, kind: row?.kind, isPost, isGallery, author: item.author, seriesKey })] || null,
    at: postEdited ? new Date(editedAt).toISOString() : row?.at || null,
    href: postEdited && item.postHref ? item.postHref : href, seriesKey, seriesLabel, sourceName, sourceKey,
    pinUntil: pinKind && typeof item.pinUntil === "string" ? item.pinUntil : null,
    central: pinKind === "owner" && item.central && Array.isArray(item.central.groups)
      // Re-read at model time: a main message saved after the feed was built still reaches the pinned card (same canonical unit record).
      ? (realityMapPreviewEnabled() ? featuredCentralWithUnit(item.central.postId, item.central) : null) || item.central
      : null,
    media: video ? "video" : audio ? "audio" : image ? "image" : "text", video, audio, image,
    textOnly,
    thumb: textOnly ? null : [!video && !audio && media, item.thumbUrl, item.imageUrl].find(url => /^https:\/\//.test(url || "")) || null,
    groupLabel, creatorHref: isGroup ? item.creatorHref || null : null,
    mediaHref: media, lenses,
    // A "מימד חמש" Post plays its own video inside the opened row (ZURIEL 30.11.2026), through the series player's reader, on request.
    inlineSeriesPostId: isPost && seriesKey === DIMENSION_FIVE_KEY && postId != null ? String(postId) : null,
    fullText, summary: summary && summary !== title ? summary : "",
    // A caption or a URL cannot displace the source title. The complete message is still in the opened row.
    ...nowExcerpt({ unverified, title, fullText: publication?.seo?.title && (fullText.startsWith(title) || /^https?:\/\/\S+$/i.test(fullText)) ? "" : plainWhatsappText(fullText), summary: plainWhatsappText(summary) }),
    // Unverified source rows stay two lines without a text excerpt; a group source WITH media still shows its preview.
    previewKind: textOnly || (unverified && !(isGroup && (video || image))) ? null : video ? "video" : audio ? null : (image || media) ? "image" : null,
    // Almost every row opens in place (ZURIEL 11.11.2026): its full text when the item carries it, otherwise the approved summary (a Post's excerpt),
    // otherwise its media. A row with nothing to show stays a plain link — never an empty panel, never an invented continuation.
    canExpand: !isDiscussion && Boolean(fullText || summary || media || (isPost && seriesKey === DIMENSION_FIVE_KEY && postId != null)),
    // "עודכן": the publication itself received an update (a proven Post source update, or the owner's pinned update). "חדש" stays row.isNew.
    // A writer pin is not an update of the publication, so it never says "עודכן".
    updated: Boolean(item.sourceUpdate || pinKind === "owner" || postEdited),
  };
}

// ZURIEL 25.11.2026 (D2, approved): the public stream has NO pin priority. The 12.11 "last pin on top" order (and the 11.11 owner-over-writer order
// before it) is removed from the stream: rows are in time order only. `pinned`/`pinKind`/`pinUntil` stay on a model for the domains that still use
// them, but nothing here reads them to order or hold a row.
// Groups hidden from "עכשיו" (ZURIEL 19.11.2026: «כי לה׳ המלוכה — גימטריות»): no source chip and none of its rows here. Presentation only:
// the group's rows, admission and the world reader stay as they are, and removing the key restores it.
export const NOW_HIDDEN_GROUPS = Object.freeze(["ki-la-hamelucha-gematria"]);
const hiddenInNow = model => typeof model?.sourceKey === "string" && model.sourceKey.startsWith("group:") && NOW_HIDDEN_GROUPS.includes(model.sourceKey.slice(6));
const sortedNowModels = (rows, now) => list(rows).filter(row => row?.id && row.title)
  .map(nowRowModel).filter(model => !hiddenInNow(model)).map(model => model.pinned && model.pinUntil && !(now < Date.parse(model.pinUntil)) ? { ...model, pinned: false, pinKind: null, pinUntil: null, central: null, dot: null } : model)
  .sort((a, b) => (Date.parse(b.at || 0) - Date.parse(a.at || 0)) || String(a.id).localeCompare(String(b.id)));

// ZURIEL 16.11.2026: the NEWEST publication of the flagship series מפת המציאות always leads the stream (below an explicit, time-bounded owner/writer pin) and shows
// a dot that BLINKS until THIS viewer enters the update (ZURIEL 16.11.2026) and then stays as a still dot marking the latest update, until a newer reality-map publication
// replaces it. "Entered" is the existing per-browser seen state (the same one that clears "חדש"): no new store. It is a presentation of the series, not a pin: `pinned` is untouched.
export const REALITY_MAP_LATEST_KEY = "reality-map";
const postIdOfRowId = id => { const n = Number(/^post:(\d+)$/.exec(String(id || ""))?.[1]); return Number.isSafeInteger(n) ? n : null; };
// the newest REGISTERED update of the Post (a unit added to its body); 0 when it has none
const newestRegisteredEntry = id => { const postId = postIdOfRowId(id); const entries = postId == null ? [] : (PROVEN_POST_SOURCE_UPDATES[postId] || []); return entries.reduce((best, entry) => ((Date.parse(entry.updatedAt || "") || 0) > (Date.parse(best?.updatedAt || "") || 0) ? entry : best), null); };
const latestRegisteredUpdate = id => Date.parse(newestRegisteredEntry(id)?.updatedAt || "") || 0;
const registeredUpdateHref = (href, targetId) => (href?.startsWith("/") && !href.startsWith("//") && publicPostUnitHref(href, targetId)) || href;
// When the publication (or its latest proven update) happened: the later of the row's own time and the newest registered update of that Post.
const seriesUpdateTime = model => Math.max(Date.parse(model?.at || "") || 0, latestRegisteredUpdate(model?.id));
// The seen key of the series-latest mark: per Post and per registered update, so a NEW unit makes the dot blink again for everyone who saw the previous one.
export const seriesLatestSeenKey = id => `series-latest:${id}:${latestRegisteredUpdate(id)}`;
// The same choice and the same face for series members read elsewhere (the Home's series catalog, before the shared feed arrives; ZURIEL
// 17.11.2026): the member with the latest of its publication and its newest registered update, shown as that update when it is newer.
export function seriesLatestMember2029(members) {
  const time = member => seriesUpdateTime({ id: `post:${member?.id}`, at: member?.publishedAt });
  return list(members).filter(member => member?.id != null).slice().sort((a, b) => time(b) - time(a) || String(a.id).localeCompare(String(b.id)))[0] || null;
}
export function seriesLatestFace2029(member) {
  if (!member) return null;
  const entry = newestRegisteredEntry(`post:${member.id}`);
  if (!entry?.label || !((Date.parse(entry.updatedAt || "") || 0) > (Date.parse(member.publishedAt || "") || 0))) return { title: member.title, postTitle: null, at: member.publishedAt, href: member.href };
  const href = registeredUpdateHref(member.href, entry.targetId);
  return { title: entry.label, postTitle: member.title, at: entry.updatedAt, href, summary: entry.summary || null };
}
// ZURIEL 7.12.2026 (live acceptance): the newest thing in the map leads, by ITS OWN time. A Post with a newer registered unit/station (a proven addition) is shown AS that update
// (its name, its real time, a link straight to it, the Post's title as context) even when the Post itself was published long ago and fell out of the six-row window. The choice and
// the face are the shared feed's own (nowPublications2029: seriesLatestMember2029 / seriesLatestFace2029), so the card, the living Home and "עכשיו" agree. The Post that was first
// by publication date stays in the list, once, as history; the list keeps its length.
export function mapItemsByActivity(items, extra = []) {
  const own = Array.isArray(items) ? items : [];
  const key = item => item.sourceRef || item.id;
  const candidates = [...own, ...(Array.isArray(extra) ? extra : [])].filter((item, index, all) => all.findIndex(other => key(other) === key(item)) === index);
  const member = seriesLatestMember2029(candidates);
  const face = member ? seriesLatestFace2029({ id: member.id, title: member.title, publishedAt: member.publishedAt, href: member.href }) : null;
  if (!member || !face?.postTitle) return own;
  const lead = { ...member, title: face.title, href: face.href, publishedAt: face.at, contextTitle: face.postTitle, excerpt: face.summary || null };
  return [lead, ...own.filter(item => key(item) !== key(member))].slice(0, Math.max(own.length, 1));
}

const nowModelsCore = (rows, now = Date.now(), seen = {}) => {
  const models = sortedNowModels(rows, now);
  const latest = models.filter(model => model.seriesKey === REALITY_MAP_LATEST_KEY && !model.pinned)
    .sort((a, b) => seriesUpdateTime(b) - seriesUpdateTime(a) || String(a.id).localeCompare(String(b.id)))[0];
  if (!latest) return models;
  const blinking = !(seen && seen[seriesLatestSeenKey(latest.id)]);
  // ZURIEL 25.11.2026 (D2, approved): the newest reality-map publication NO LONGER leads the stream (the 16.11 priority is removed). It keeps its mark
  // ("עדכון חדש" while this viewer has not entered it, then "העדכון האחרון") and keeps its face; it sits at its own time like every other row.
  // When the newest thing is a REGISTERED UNIT of the Post (newer than the row's own time), the row is shown AS that update — its name, its time, a link
  // straight to it, and the Post's own title as the context line. Same model for "עכשיו" and the Home strip (one projection, no copy).
  const entry = newestRegisteredEntry(latest.id);
  const asUpdate = entry && entry.label && (Date.parse(entry.updatedAt || "") || 0) > (Date.parse(latest.at || "") || 0)
    ? { title: entry.label, postTitle: latest.title, excerpt: entry.summary || (latest.title ? `בפוסט: ${latest.title}` : ""), excerptIsLead: false, at: entry.updatedAt,
        ...(entry.summary ? { fullText: entry.summary, summary: entry.summary } : {}),
        href: registeredUpdateHref(latest.href, entry.targetId) } : {};
  return models.map(model => model === latest ? { ...latest, ...asUpdate, seriesLatest: true, seriesLatestBlinking: blinking } : model)
    .sort((a, b) => (Date.parse(b.at || 0) - Date.parse(a.at || 0)) || String(a.id).localeCompare(String(b.id)));
};

/**
 * A channel announcement ("פוסט חדש") is a destination only when the post it names is a PUBLISHED post the same window already holds
 * (ZURIEL 25.12.2026, rule 3: a draft is not a destination). The link of an announcement is URL syntax, not publication proof; the loaded
 * post rows are published by construction (status filter at the reader). No match → the row stays a readable message without a link.
 * Fails closed: an announcement of a post older than the loaded posts also loses its link, and keeps its text.
 */
const POST_PATH = /^\/post\/([^/?#]+)\/?(?:[?#].*)?$/;
const postSlug = href => { const m = POST_PATH.exec(href || ""); if (!m) return null; try { return decodeURIComponent(m[1]); } catch { return m[1]; } };
export function withPublishedPostLinks(models) {
  // A published post is addressed as /post/<slug> (new) or /<slug> (an older post at its own root path): both name the same slug.
  const lastSegment = href => { const path = String(href || "").split(/[?#]/)[0].replace(/\/+$/, ""); const part = path.slice(path.lastIndexOf("/") + 1); try { return decodeURIComponent(part); } catch { return part; } };
  const published = new Set(models.filter(model => model.item?.sourceKind === "post").map(model => lastSegment(model.href)).filter(Boolean));
  return models.map(model => {
    if (model.item?.sourceKind !== "channel_update" || model.item.publication) return model;
    const slug = postSlug(model.href);
    return slug && !published.has(slug) ? { ...model, href: null, postUnproven: true } : model;
  });
}
export const nowModels = (rows, now = Date.now(), seen = {}) => withPublishedPostLinks(nowModelsCore(rows, now, seen));

/** Primary lenses with at least one row; "all" is always available. */
export function availableNowLenses(models) {
  const all = list(models);
  return NOW_LENSES.filter(lens => lens.id === "all" || all.some(model => model.lenses.has(lens.id)));
}

/**
 * The window opens on "all" (ZURIEL 6.11.2026; NOW-CENTRAL-HANDOFF-20261103: time order in "הכול"). This replaces the 5.11 default
 * that opened on the first populated primary lens, which showed only the public group sources. NOW_PRIMARY_LENSES remains the
 * order of the primary chips; it no longer picks the opening lens.
 */
export function defaultNowLens(_models) {
  return "all";
}

/**
 * Entries per lens among the rows ALREADY LOADED in the window. This counts loaded entries only: it is not site activity, not a
 * site-wide total and not an audience size (traffic_intelligence_law: activity != audience; no multiplier, no floor).
 */
export function nowLensCounts(models) {
  const all = list(models), counts = Object.create(null);
  for (const lens of NOW_LENSES) counts[lens.id] = lens.id === "all" ? all.length : all.filter(model => model.lenses.has(lens.id)).length;
  return counts;
}

/** Secondary choices (series / source / media) derived from the rows that exist, never fixed lists. */
export function nowSecondaryChoices(models) {
  const all = list(models), series = new Map(), sources = new Map(), media = new Set();
  for (const model of all) {
    if (model.seriesKey) series.set(model.seriesKey, model.seriesLabel);
    if (model.sourceName) sources.set(model.sourceName, model.sourceName);
    media.add(model.media);
  }
  return {
    series: [...series].map(([id, label]) => ({ id, label })),
    sources: [...sources].map(([id, label]) => ({ id, label })),
    media: NOW_MEDIA.filter(option => media.has(option.id)),
  };
}

export function filterNowModels(models, { lens = "all", series = "", source = "", media = "" } = {}) {
  return list(models).filter(model => (lens === "all" || model.lenses.has(lens))
    && (!series || model.seriesKey === series) && (!source || model.sourceName === source) && (!media || model.media === media));
}

/**
 * Presentation only (ZURIEL 6.11.2026 "לכווץ"): a run of at least `min` CONSECUTIVE unverified group-source rows from the same source
 * becomes one collapsible entry, so a busy source does not bury the rest of the window. Every row stays its own publication inside the
 * run (same ids, same order, nothing merged, nothing dropped); the input order is never changed.
 * Returns entries: { kind: "row", model } | { kind: "run", id, sourceName, models }.
 */
export function collapseSourceRuns(models, { min = 2 } = {}) {
  const entries = [], all = list(models);
  const flush = run => {
    if (run.length >= min) entries.push({ kind: "run", id: `run:${run[0].id}`, sourceName: run[0].sourceName, models: run });
    else for (const model of run) entries.push({ kind: "row", model });
  };
  let run = [];
  for (const model of all) {
    // A pinned row (a writer pin on a group arrival) is always its own row: folding it into a run would hide the pin.
    const runnable = model.unverified && !model.pinned;
    if (runnable && (!run.length || run[0].sourceName === model.sourceName)) { run.push(model); continue; }
    flush(run); run = [];
    if (runnable) run.push(model); else entries.push({ kind: "row", model });
  }
  flush(run);
  return entries;
}

/** The newest valid time among the rows of a collapsed run (ISO string), or null when none has a usable time. */
export function latestRunAt(models) {
  let best = null;
  for (const model of list(models)) {
    const time = Date.parse(model?.at || "");
    if (Number.isFinite(time) && (best == null || time > best)) best = time;
  }
  return best == null ? null : new Date(best).toISOString();
}

// ── Or HaGeula box (ZURIEL 10.11.2026; widened 11.11.2026) ───────────────────────────────────────────────────────────────────
// Or HaGeula is a SECOND tier: every one of its updates lives in ONE box, so however many arrive they take a single entry and never push a
// first-tier publication (a reality-stream image, a Post, a series, the site's news) out of the window. The only update that stands outside is
// one the owner marked himself (channel_updates.priority above the default → item.ownerFeatured), e.g. a popular video; and a series-approved
// occurrence (item.seriesKey) keeps its series row. Popularity is NEVER inferred from views or shares. The box sits where its newest member sits;
// every member stays its own publication (same id, same order inside). Pure presentation over the loaded rows: one function for Now and Home.
export const RABBI_BOX_LABEL = "אור הגאולה";
export function isOrGeulaBoxModel(model) {
  const item = model?.item;
  return Boolean(model && item?.sourceKind === "channel_update" && item.channel === "or-geula" && !model.unverified && item.ownerFeatured !== true && !item.seriesKey);
}
/** @deprecated name kept for existing callers: the box now holds every Or HaGeula update except the owner's featured one. */
export const isRabbiBoxModel = isOrGeulaBoxModel;

/**
 * Entries of the window: { kind: "row", model } | { kind: "run", ... } (consecutive source rows) | { kind: "box", id, label, models, latest }.
 * Order = the order of `models` (newest first); a box sits where its newest member sits.
 */
export function buildNowEntries(models, { rabbiBox = true, sourceRuns = true } = {}) {
  const all = list(models), entries = [];
  const members = rabbiBox ? all.filter(isRabbiBoxModel) : [];
  let segment = [], boxPlaced = false;
  const flush = () => {
    if (sourceRuns) entries.push(...collapseSourceRuns(segment));
    else for (const model of segment) entries.push({ kind: "row", model });
    segment = [];
  };
  for (const model of all) {
    if (members.length && isRabbiBoxModel(model)) {
      if (boxPlaced) continue;
      flush(); boxPlaced = true;
      entries.push({ kind: "box", id: "box:or-geula-rabbi", label: RABBI_BOX_LABEL, models: members, latest: latestRunAt(members) });
    } else segment.push(model);
  }
  flush();
  return ownFirst(entries);
}

/**
 * What the site itself publishes (a Post, the reality stream, a finding, a series, a channel, the Or HaGeula box) stands above the community's raw group rows (ZURIEL 25.12.2026).
 * Presentation only: a STABLE partition of the same entries, so no row is hidden, merged or re-dated, and each part keeps its own newest-first order.
 */
export function ownFirst(entries) {
  const raw = entry => entry.kind === "run" || (entry.kind === "row" && entry.model?.unverified);
  const list_ = list(entries);
  return [...list_.filter(entry => !raw(entry)), ...list_.filter(raw)];
}

/**
 * The update-of-the-day band: carried by an owner-flagged feed item (`item.band` = { from, days, title, groups: [{ value, phrases, numberOnly }], statement }),
 * shown only while today's date (Asia/Jerusalem) is inside [from, from + days). Pure presentation: no reader, no calculation; outside the window
 * (or without a band, or without a valid group) it is null.
 */
export function nowTodayBand(models, now = Date.now(), timeZone = "Asia/Jerusalem") {
  const band = list(models).map(model => model?.item?.band).find(Boolean);
  if (!band || !Number.isInteger(band.days) || band.days < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(band.from || "")) return null;
  const groups = list(band.groups).filter(group => group && Number.isInteger(group.value) && list(group.phrases).length)
    .map(group => ({ value: group.value, phrases: list(group.phrases).map(String), numberOnly: list(group.numberOnly).map(String) }));
  if (!groups.length) return null;
  const dayIndex = key => { const [y, m, d] = key.split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  let today;
  try { today = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now); } catch { return null; }
  const offset = dayIndex(today) - dayIndex(band.from);
  return offset >= 0 && offset < band.days ? { title: String(band.title || ""), groups, statement: band.statement ? String(band.statement) : null } : null;
}

// ── Source picker (ZURIEL 11.11.2026; PLAN37 NOW decision) ────────────────────────────────────────────────────────────────────
// "הכול" first, then every source by its LATEST update in the window, newest first (ZURIEL 19.11.2026: the source that received the newest
// update stands first, i.e. rightmost in the RTL row; this replaces the fixed kind order of 11.11). A known public group with nothing in the
// window is still listed (an honest empty state, never hidden), after the sources that have rows. Every choice says what KIND of source it
// is. Built from the loaded rows only; a row without a valid time never moves its source forward.
export const NOW_SOURCE_KIND_LABEL = Object.freeze({ group: "קהילה", channel: "ערוץ", series: "סדרה", site: "פרסומי האתר" });
const SITE_SOURCE_LABEL = Object.freeze({ "site:posts": "פרסומי האתר", "site:reality": "זרם המציאות", "site:els": "הצופן התנ״כי", "site:other": "עוד מהאתר" });
const KNOWN_GROUPS = Object.freeze(["torat-haremez"]); // «כי לה׳ המלוכה — גימטריות» hidden from "עכשיו" (ZURIEL 19.11.2026, NOW_HIDDEN_GROUPS)
const KIND_ORDER = Object.freeze(["group", "channel", "series", "site"]);

export function nowSourceChoices(models) {
  const found = new Map();
  for (const model of list(models)) {
    const key = model?.sourceKey;
    if (!key) continue;
    const kind = key.split(":")[0];
    const label = kind === "group" ? (model.groupLabel || GROUP_SOURCE_CHANNELS[key.slice(6)] || "קבוצת מקור")
      : kind === "series" ? (model.seriesLabel || key.slice(7)) : kind === "site" ? SITE_SOURCE_LABEL[key] : (model.sourceName || key.slice(8));
    const entry = found.get(key) || { id: key, kind, kindLabel: NOW_SOURCE_KIND_LABEL[kind], label, count: 0, logo: null, latestAt: 0 };
    entry.count += 1; if (!entry.logo && model.logo) entry.logo = model.logo;
    const at = Date.parse(model.at || "");
    if (Number.isFinite(at) && at > entry.latestAt) entry.latestAt = at;
    found.set(key, entry);
  }
  for (const group of KNOWN_GROUPS) {
    const key = `group:${group}`;
    if (!found.has(key)) found.set(key, { id: key, kind: "group", kindLabel: NOW_SOURCE_KIND_LABEL.group, label: GROUP_SOURCE_CHANNELS[group], count: 0, logo: null, latestAt: 0 });
  }
  const rank = entry => KIND_ORDER.indexOf(entry.kind) * 1000 + (entry.kind === "group" && KNOWN_GROUPS.includes(entry.id.slice(6)) ? KNOWN_GROUPS.indexOf(entry.id.slice(6)) : 100);
  return [...found.values()].sort((a, b) => b.latestAt - a.latestAt || rank(a) - rank(b) || b.count - a.count || a.label.localeCompare(b.label, "he"));
}

export const filterNowBySource = (models, sourceKey = "") => list(models).filter(model => !sourceKey || model.sourceKey === sourceKey);

// ── ZURIEL 25.11.2026 (D1–D11, approved on a branch): ONE set of rows, two views. No second reader, no second sort. ──────────────────────────────
// "The site's own updates": the site's Posts (new ones and substantive updates of an existing Post, which the feed already carries as the Post's
// own row at the time of its edit), the series Posts, the Biblical code (ELS) findings and the site-news channel. A SOURCE is everything else that is
// public: the reality stream, Or HaGeula, writers, groups and the other channels.
export const isSiteSourceKey = key => typeof key === "string"
  && ((key.startsWith("site:") && key !== "site:reality") || key.startsWith("series:") || key === "channel:site-news");
// The rows are bounded AND of a fixed count while loading (the skeleton reserves exactly these), so the arrival of the data moves nothing (CLS <= 0.1).
export const HOME_SITE_LIMIT = 7, HOME_SOURCE_LIMIT = 7, HOME_MERGED_LIMIT = 12;

/**
 * The Home's "עדכונים אחרונים" from the SAME models "עכשיו" uses (already in time order, no pin, no type priority).
 *  - site: the site's own updates, newest first;
 *  - sources: ONE item per public source (its latest), newest first;
 *  - merged: both, de-duplicated by id and in a single newest-first order, at most HOME_MERGED_LIMIT (the phone's one chronological list).
 */
export function homeUpdateColumns(models, { siteLimit = HOME_SITE_LIMIT, sourceLimit = HOME_SOURCE_LIMIT, mergedLimit = HOME_MERGED_LIMIT } = {}) {
  const byTime = (a, b) => (Date.parse(b.at || 0) - Date.parse(a.at || 0)) || String(a.id).localeCompare(String(b.id));
  const all = list(models).filter(model => model?.id && !hiddenInNow(model));
  const site = all.filter(model => isSiteSourceKey(model.sourceKey)).sort(byTime).slice(0, siteLimit);
  const seen = new Set(), sources = [];
  for (const model of all.filter(model => model.sourceKey && !isSiteSourceKey(model.sourceKey)).sort(byTime)) {
    if (seen.has(model.sourceKey)) continue;
    seen.add(model.sourceKey); sources.push(model);
    if (sources.length >= sourceLimit) break;
  }
  const ids = new Set(), merged = [];
  for (const model of [...site, ...sources].sort(byTime)) if (!ids.has(model.id)) { ids.add(model.id); merged.push(model); }
  return { site, sources, merged: merged.slice(0, mergedLimit) };
}

/**
 * "עכשיו" as threads: one thread per source, the source that was updated most recently first; inside a thread the latest update first.
 * Only rows already loaded; an older publication is shown when the reader opens the thread (no history is fetched here).
 */
export function nowSourceThreads(models) {
  const byTime = (a, b) => (Date.parse(b.at || 0) - Date.parse(a.at || 0)) || String(a.id).localeCompare(String(b.id));
  const all = list(models).filter(model => model?.id && model.sourceKey);
  const threads = nowSourceChoices(all).filter(choice => choice.count > 0)
    .map(choice => ({ ...choice, models: all.filter(model => model.sourceKey === choice.id).sort(byTime) }));
  // The site's own sources first, the community's group sources after them; each part keeps the picker's newest-first order (ZURIEL 25.12.2026).
  return [...threads.filter(thread => thread.kind !== "group"), ...threads.filter(thread => thread.kind === "group")];
}

/**
 * The pinned central message (System Frame v2 §10.8 addendum, 11.11.2026): the ONE pinned row that carries an owner message, while its pin
 * window is open (checked again here at render time, so an expired pin never stays on top). Null otherwise.
 */
export function nowPinnedMessage(models, now = Date.now()) {
  const model = list(models).find(item => item?.pinned && item.central);
  if (!model) return null;
  const until = Date.parse(model.pinUntil || "");
  if (!Number.isFinite(until) || now >= until) return null;
  return { model, central: model.central, until: model.pinUntil, href: model.href };
}

/** "עד 14.11 · 10:00" in Israel time: the visible expiry of a pin. */
export function nowPinUntilLabel(until, timeZone = "Asia/Jerusalem") {
  const time = Date.parse(until || "");
  if (!Number.isFinite(time)) return "";
  try {
    const parts = new Intl.DateTimeFormat("he-IL", { timeZone, day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(time);
    const part = type => parts.find(item => item.type === type)?.value || "";
    return `עד ${part("day")}.${part("month")} · ${part("hour")}:${part("minute")}`;
  } catch { return ""; }
}

/** The series page for a model (series key is the existing approved identity). */
export const nowSeriesHref = model => model?.seriesKey ? `/2029/posts?series=${encodeURIComponent(model.seriesKey)}` : null;
