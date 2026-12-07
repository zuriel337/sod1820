// One identity rule for the whole Home (ZURIEL 7.12.2026, "מניעת כפילויות"): a card that a section already showed is not shown again by a later section,
// whatever its source (the updates list, the reality map, the videos, the featured post, the stream, the series rows, the Dimension Five row).
// Identity = the Post (its address slug and its numeric id), the video (its YouTube id), the gallery item (its id) and the finding (its event key).
// A picture alone is NOT an identity: one cover image may serve different posts. Pure functions, no reader, no store, no ranking: a section keeps its own data and
// only asks "was this already shown?". Order is the page order; the caller claims what a section really shows by default, never what it holds back.
import { postAddressSlug } from "../publicPostUrls.js";

/** The gallery item the Home's inline player shows (HomeStreamVideo2029). The stream must not list it again. */
export const HOME_STREAM_VIDEO_GALLERY_ID = "b83221ae-53bc-59f4-8cb6-158c852db7af";

const YT = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|i\.ytimg\.com\/vi\/)([A-Za-z0-9_-]{6,20})/;
const GALLERY = /^gallery:([a-f0-9-]{36})$/i;
const POST_ID = /^post:([1-9]\d{0,11})$/;

function slugOf(href) {
  if (typeof href !== "string" || !/^\/(?!\/)/.test(href)) return null;
  return postAddressSlug(href.split("#")[0].split("?")[0]) || null;
}

/** Every identity key a card answers to. The value may be a feed row, a series item, a video model, a post card or a plain object; missing fields are skipped. */
export function homeIdentityKeys(value) {
  const keys = new Set();
  const add = (kind, id) => { if (id != null && String(id).trim()) keys.add(`${kind}:${String(id).trim()}`); };
  const take = source => {
    if (!source || typeof source !== "object") return;
    for (const href of [source.href, source.postHref, source.sourceUpdate?.targetHref]) add("post", slugOf(href));
    if (typeof source.slug === "string" && source.slug) add("post", source.slug);
    for (const ref of [source.id, source.sourceRef, ...(Array.isArray(source.sourceRefs) ? source.sourceRefs : [])]) {
      if (typeof ref === "number" && Number.isSafeInteger(ref) && ref > 0) { add("postid", ref); continue; }
      if (typeof ref !== "string") continue;
      const post = POST_ID.exec(ref);
      if (post) add("postid", post[1]);
      const gallery = GALLERY.exec(ref);
      if (gallery) add("gallery", gallery[1].toLowerCase());
      const video = /^video:(.+)$/.exec(ref);
      if (video) add("video", video[1]);
    }
    if (typeof source.yt === "string" && source.yt) add("video", source.yt);
    for (const url of [source.href, source.videoUrl, source.video]) { const match = typeof url === "string" ? YT.exec(url) : null; if (match) add("video", match[1]); }
    if (source.sourceUpdate?.eventKey) add("finding", source.sourceUpdate.eventKey);
    if (source.eventKey) add("finding", source.eventKey);
    if (source.galleryId) add("gallery", String(source.galleryId).toLowerCase());
  };
  take(value);
  take(value?.item);
  take(value?.sourcePost);
  take(value?.post);
  return [...keys];
}

/** The page's running record of what was shown: `claim(list)` adds every card's keys, `fresh(list)` keeps the cards none of whose keys was claimed. */
export function createHomeShown() {
  const keys = new Set();
  return {
    has: value => homeIdentityKeys(value).some(key => keys.has(key)),
    claim(list) { for (const value of Array.isArray(list) ? list : [list]) for (const key of homeIdentityKeys(value)) keys.add(key); return this; },
    fresh: list => (Array.isArray(list) ? list : []).filter(value => !homeIdentityKeys(value).some(key => keys.has(key))),
    snapshot: () => new Set(keys),
    get size() { return keys.size; },
  };
}

/** Cards of `list` that no card of `shown` answers to; the first `limit` of them (all when no limit). */
export function withoutShown(list, shown, limit = Infinity) {
  const taken = new Set((Array.isArray(shown) ? shown : []).flatMap(homeIdentityKeys));
  return (Array.isArray(list) ? list : []).filter(value => !homeIdentityKeys(value).some(key => taken.has(key))).slice(0, limit);
}

/** The slugs among a card list, for the components that exclude by address (the Dimension Five row, the standalone list). */
export const shownSlugs = list => new Set((Array.isArray(list) ? list : []).flatMap(homeIdentityKeys).filter(key => key.startsWith("post:")).map(key => key.slice(5)));
