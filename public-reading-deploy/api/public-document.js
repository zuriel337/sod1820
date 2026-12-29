import { legacyArchiveContinuation2029 } from "../../src/lib/legacyArchiveContinuation2029.js";
import { readFile } from "node:fs/promises";
import deploymentConfig from "../vercel.json" with { type: "json" };
import ogHandler from "../../api/og.js";
import { LEGACY_UPLOAD_PREFIX, LEGACY_UPLOAD_CDN_SECONDS, legacyUploadTarget } from "../legacy-upload-redirect.js";
import { isHeichalWorkspacePath, PUBLIC_READING_PROFILE_ID, publicReadingPath, publicReadingContinuation, publicTemporarilyClosed, PUBLIC_TEMPORARILY_CLOSED_RETRY_AFTER } from "../../src/lib/publicReadingRelease2029.js";
import { postsTagContinuation2029 } from "../../src/lib/research/postsTaxonomy2029Route.js";
import { withColdArticleFirst2029 } from "./article-first.js";
import { withRoutePreloads2029 } from "../route-preload.js";
import { FIRST_WORDS_GRACE_MS, firstWordsFacts2029, firstWordsHtml2029, numberWordsInFlight2029, withFirstWords2029, firstWordsGraceMs2029, firstWordsStaticFacts2029, numberAnchorRows2029 } from "../first-words.js";
import { roomIsOpen2029, withRoomOpening2029 } from "../room-opening.js";
import { CANONICAL_ORIGIN, publicReadingOriginAllowed, protectedReviewOrigin, protectedReviewAuthOrigin, publicCandidateOrigin, publicIndexingAllowed, deploymentAuthorized, worldHeichalReviewBuild } from "../authorization.js";

export function requestOrigin(req) {
  const host = req.headers?.host;
  if (typeof host !== "string" || !publicReadingOriginAllowed(`https://${host}`)) return null;
  if (req.headers?.["x-forwarded-proto"] && req.headers["x-forwarded-proto"] !== "https") return null;
  return `https://${host}`;
}

// The existing deployment table is also matched at the document boundary:
// platform literal matching does not decode historical percent-encoded slugs.
// No second address registry and no inferred child/parent mapping.
export function sourceDocumentContinuation(path, search = "") {
  const normalized = value => { try { return decodeURIComponent(value).replace(/\/+$/, ""); } catch { return null; } };
  const key = normalized(path);
  const rule = deploymentConfig.redirects.find(row =>
    (row.destination.includes("?sourceAttachment=") || /\/embed\/?$/.test(row.source))
    && normalized(row.source) === key);
  return rule ? rule.destination + (search ? (rule.destination.includes("?") ? "&" : "?") + search.replace(/^\?/, "") : "") : null;
}

// A collection address of the old site whose name no longer exists as a collection continues, in one permanent step, at the collection that
// holds its posts today. Server side only (an arrival from outside is a document request), so no page pays for it.
// "/category/שיעורי-שמע-סוד-החשמל" was the WordPress archive of the Sod HaChashmal lessons (Search Console knew it up to /page/11). Its posts
// are the "סוד החשמל" collection now (125 public posts, 120 of them imported); the single page "/שיעורי-שמע-סוד-החשמל" is one post that lists
// the lessons, a different document, so it is not the target.
const RETIRED_COLLECTIONS = Object.freeze({ "/category/שיעורי-שמע-סוד-החשמל": "/category/סוד-החשמל" });
export function retiredCollectionContinuation(path, search = "") {
  let key;
  try { key = decodeURIComponent(path).replace(/\/+$/, "").replace(/\/page\/\d{1,4}$/, ""); } catch { return null; }
  const target = Object.hasOwn(RETIRED_COLLECTIONS, key) ? RETIRED_COLLECTIONS[key] : null;
  return target && !search ? encodeURI(target) : null;
}

export function mergeProductionDocumentMetadata(document, metadata, { noindex = false } = {}) {
  let head = metadata.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  if (!head) throw new Error("public_metadata_unavailable");
  head = head.replace(/<meta\b[^>]*http-equiv=["']refresh["'][^>]*>/gi, "");
  if (noindex) head = head.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi, "")
    + '<meta name="robots" content="noindex, nofollow, noarchive"/>';
  const clean = document.replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\b[^>]*(?:name=["'](?:description|robots|twitter:[^"']+)["']|property=["'](?:og:[^"']+|article:[^"']+)["'])[^>]*>/gi, "")
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, "");
  return clean.replace(/<\/head>/i, head + "</head>");
}

// A file address under /assets/ (build output: hashed scripts, styles, fonts, images). The platform serves every file that exists
// in this deployment before any rewrite runs, so a request for such an address that reaches this function is a miss: typically a
// tab that still holds the previous deployment's HTML and asks for a chunk this deployment no longer carries. The answer for a
// file is a plain not-found (a few bytes, no-store, noindex), never the 2029 not-found document: HTML is the wrong type for a
// script, style or font, and every miss would run the metadata reader and render the whole ~11 KB shell for nothing. Only /assets/
// paths whose last segment has a file extension qualify; /assets, /assets/ and extension-less addresses are ordinary unknown
// routes and keep the document answer.
const ASSET_FILE_PATH = /^\/assets\/.*\.[A-Za-z0-9]{1,16}$/;
function missingAssetFile(path) {
  try { return ASSET_FILE_PATH.test(decodeURIComponent(path)); } catch { return false; }
}

// POST_DOCUMENT_CDN_CACHE (ZURIEL 17.11.2026, experiment). A public Post document is the same bytes for every reader: this handler
// reads no cookie, no Authorization header and no account; the metadata owner reads the Post with the anonymous key only, and only
// a public, unsuppressed Post is admitted. So the platform's own CDN (Vercel) may keep that document near the reader for a short,
// bounded time. Browsers keep `Cache-Control: no-store` exactly as before (service worker, back/forward and reload unchanged); only
// the CDN reads Vercel-CDN-Cache-Control. Freshness: up to FRESH seconds; after that the next reader still gets the kept copy once
// while the CDN refreshes it in the background (STALE bounds how long an unrequested copy may be used that way). Each copy is tagged
// with the Post id, so one Post (or all Post documents) can be refreshed at once by tag. A deployment never serves another
// deployment's copy. Anything that is not exactly "an admitted public Post, 200, no query string, its own address" keeps no-store.
export const POST_DOCUMENT_CDN_CACHE = Object.freeze({ version: "post-cdn-v1", freshSeconds: 300, staleSeconds: 60, tag: "post-document" });
// The edge gate (post-document-freshness.js, in the Routing Middleware) sends a Post that changed in the last 20 minutes, or every Post while
// it cannot confirm its list of changes, to the origin with this reserved parameter and header. Such a request is never answered from a kept
// copy (its address differs) and its answer is never kept; the parameter is removed before anything else reads the address.
export const POST_DOCUMENT_FRESH_PARAM = "__sod_fresh";
export const POST_DOCUMENT_FRESH_HEADER = "x-sod-doc-fresh";
export function withoutFreshParam(search) {
  if (!search || !search.includes(POST_DOCUMENT_FRESH_PARAM)) return search || "";
  const kept = search.replace(/^\?/, "").split("&").filter(part => part.split("=")[0] !== POST_DOCUMENT_FRESH_PARAM);
  return kept.length ? "?" + kept.join("&") : "";
}
// The article-first step must have reached a final answer: a "warming" document (a cold instance still loading the renderer) or a
// "failed" one is served as before but never kept, so the CDN never holds a slower copy than the next request would get.
export const POST_DOCUMENT_CDN_FINAL_ARTICLE_STATES = Object.freeze(["served", "served-new", "not-eligible", "off", "not-proven", "new-guarded"]);
export function postDocumentCdnCacheable({ method, status, state, temporarilyClosed = false, search = "", originalDocument, post, articleFirst, fresh = false, path = "" } = {}) {
  return !fresh && !String(path).includes(".") && POST_DOCUMENT_CDN_FINAL_ARTICLE_STATES.includes(articleFirst) && (method === "GET" || method === "HEAD") && status === 200 && (state === "public" || state === "post-lookup") && !temporarilyClosed
    && originalDocument === true && !search && post != null && /^[0-9A-Za-z_-]{1,64}$/.test(String(post.id ?? ""));
}
export function postDocumentCdnHeaders(post, policy = POST_DOCUMENT_CDN_CACHE) {
  return {
    "Vercel-CDN-Cache-Control": `max-age=${policy.freshSeconds}, stale-while-revalidate=${policy.staleSeconds}`,
    "Vercel-Cache-Tag": `${policy.tag},${policy.tag}-${post.id}`,
    "X-Sod-Document-Cache": policy.version,
  };
}

// PAGE_DOCUMENT_CDN_CACHE (ZURIEL 17.11.2026, experiment, branch and protected Preview only). The Home and the community chat are the two
// addresses read again most (Vercel observability 16.11: about 19% of all document requests, about 89% of them a repeat within the hour in
// the same region). Without a query string their documents are the same bytes for every reader, exactly as a Post's (this handler reads no
// cookie, no Authorization header and no account), and for these two addresses the metadata owner reads nothing at all: no Post, no site
// flag, no community row (only a query string makes it read). So nothing outside a deployment can change them, and the platform keeps
// every deployment's copies apart: a release or a rollback never serves another deployment's copy. They are kept the same way as Post
// documents, under their own tag (a purge by tag stays possible), refreshed in the background after FRESH seconds and used while refreshing
// for up to STALE seconds without a request. Only these two exact addresses; anything else on them (a query string, another status, a
// closed state, another method, the function's own address) keeps no-store.
export const PAGE_DOCUMENT_CDN_CACHE = Object.freeze({ version: "page-cdn-v1", freshSeconds: 300, staleSeconds: 3600, tag: "page-document" });
export const PAGE_DOCUMENT_CDN_PAGES = Object.freeze({ "/": "home", "/community/chat": "community-chat" });
export function pageDocumentCdnCacheable({ method, status, state, temporarilyClosed = false, search = "", originalDocument, post, articleFirst, fresh = false, path = "" } = {}) {
  return !fresh && Object.hasOwn(PAGE_DOCUMENT_CDN_PAGES, path) && (method === "GET" || method === "HEAD") && status === 200 && state === "public"
    && !temporarilyClosed && originalDocument === true && !search && post == null && articleFirst === "not-eligible";
}
export function pageDocumentCdnHeaders(path, policy = PAGE_DOCUMENT_CDN_CACHE) {
  return {
    "Vercel-CDN-Cache-Control": `max-age=${policy.freshSeconds}, stale-while-revalidate=${policy.staleSeconds}`,
    "Vercel-Cache-Tag": `${policy.tag},${policy.tag}-${PAGE_DOCUMENT_CDN_PAGES[path]}`,
    "X-Sod-Document-Cache": policy.version,
  };
}

// NUMBER_DOCUMENT_CDN_CACHE (S-62, stage 2, STAGED AND OFF: nothing is kept until ZURIEL switches NUMBER_DOCUMENT_CDN_ENABLED on, after the
// stage 1 measurement). The extension of the two classes above to /number/<number or phrase>. It is the same document for every reader (the handler
// reads no cookie, header or account), but unlike the Post, the Home and the chat it is built from live rows, so three more conditions apply:
//  - only a document that carries its first words ("served") is kept: a document that went out without them (a read that missed its deadline, or
//    no public row) is never kept, so a slow moment cannot become the kept answer;
//  - the bound is the one the first words already have per instance (5 minutes fresh, then used once while it refreshes); a number or phrase that
//    is hidden leaves the kept copy within FRESH + STALE, and a purge by tag (number-document) is possible at any time;
//  - measured 26.11.2026 (quiet hour 07:00-08:00 UTC) the repeat rate of these addresses within an hour is 1-2%, and a crawl walks distinct
//    addresses, so the saving is small; it is staged for the day the measurement shows repeats, not as the first step.
export const NUMBER_DOCUMENT_CDN_ENABLED = false;
export const NUMBER_DOCUMENT_CDN_CACHE = Object.freeze({ version: "number-cdn-v1", freshSeconds: 300, staleSeconds: 60, tag: "number-document" });
export function numberDocumentCdnCacheable({ method, status, state, temporarilyClosed = false, search = "", originalDocument, post, fresh = false, path = "", wordsState } = {}, enabled = NUMBER_DOCUMENT_CDN_ENABLED) {
  return enabled === true && !fresh && /^\/number\/[^/]+$/.test(path) && (method === "GET" || method === "HEAD") && status === 200 && state === "public"
    && !temporarilyClosed && originalDocument === true && !search && post == null && wordsState === "served";
}
export function numberDocumentCdnHeaders(path, policy = NUMBER_DOCUMENT_CDN_CACHE) {
  return {
    "Vercel-CDN-Cache-Control": `max-age=${policy.freshSeconds}, stale-while-revalidate=${policy.staleSeconds}`,
    "Vercel-Cache-Tag": `${policy.tag},${policy.tag}-${/^\/number\/\d+$/.test(path) ? "number" : "phrase"}`,
    "X-Sod-Document-Cache": policy.version,
  };
}

// This file is immutable for the life of this deployment instance. Failed
// reads can be retried, and no post content or metadata is kept here.
let builtDocument;
function readBuiltDocument() {
  return builtDocument ??= readFile(new URL("../.generated/2029.html", import.meta.url), "utf8").catch(error => {
    builtDocument = null;
    throw error;
  });
}

// Dependency injection remains a local synthetic test seam. Hosted admission
// uses only the exact generated protected-review receipt; no request selects it.
export function publicReadingDocumentHandler({ authorized = deploymentAuthorized, indexable = publicIndexingAllowed,
  readDocument = readBuiltDocument,
  metadataHandler = ogHandler, articleFirst = withColdArticleFirst2029,
  // A caller that replaces the metadata owner (a local synthetic test seam) gets no live reader unless it names one.
  firstWords = metadataHandler === ogHandler ? firstWordsFacts2029 : async () => null,
  roomOpen = metadataHandler === ogHandler ? roomIsOpen2029 : async () => false } = {}) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
    if (!authorized()) return res.status(503).send("Public reading deployment is not activated.");
    const origin = requestOrigin(req);
    if (!origin) return res.status(421).send("unavailable origin");
    if (!["GET", "HEAD"].includes(req.method)) {
      res.setHeader("Allow", "GET, HEAD");
      return res.status(405).send("method not allowed");
    }
    const original = typeof req.url === "string" && req.url.startsWith("/") && !req.url.startsWith("//")
      ? new URL(req.url, origin) : null;
    const query = { ...(req.query || {}) };
    const fresh = Boolean(original?.searchParams.has(POST_DOCUMENT_FRESH_PARAM) || query[POST_DOCUMENT_FRESH_PARAM] != null
      || String(req.headers?.[POST_DOCUMENT_FRESH_HEADER] || "") === "1");
    // The original bytes of the query are kept (see the continuation below); only the reserved pair is cut out, and only when present.
    const originalSearch = original ? withoutFreshParam(original.search) : "";
    delete query[POST_DOCUMENT_FRESH_PARAM];
    const originalDocument = original && !original.pathname.startsWith("/api/");
    const path = originalDocument ? original.pathname : query.path ?? "/";
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")
      || /[\\\u0000-\u001f\u007f#?]/.test(path)) return res.status(400).send("invalid path");
    try {
      const decoded = decodeURIComponent(path);
      if (/[\\\u0000-\u001f\u007f]/.test(decoded) || decoded.startsWith("//")) return res.status(400).send("invalid path");
    } catch { return res.status(400).send("invalid path"); }
    if (missingAssetFile(path)) {
      // After the activation, origin, method and path guards above; before any document, metadata or data work.
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.status(404).send(req.method === "HEAD" ? "" : "Asset not found.");
    }
    if (path.startsWith(LEGACY_UPLOAD_PREFIX)) {
      // S-56: an old WordPress image address goes to its stored public copy in one permanent hop (legacy-upload-redirect.js). Any other
      // address continues exactly as before (the same not-found document). The allow list is read only here, never for an ordinary document;
      // each redirect is confirmed against the live public Posts. Privacy before cache (ZURIEL 25.11.2026): the browser never keeps the
      // redirect (no-store, so a later publication change is never bypassed by a remembered 308); only the platform CDN keeps it, for the
      // same short window as a Post document (LEGACY_UPLOAD_CDN_SECONDS), with no stale serving.
      const target = await legacyUploadTarget(path).catch(() => null);
      if (target) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Vercel-CDN-Cache-Control", `max-age=${LEGACY_UPLOAD_CDN_SECONDS}`);
        res.setHeader("Location", target);
        return res.status(308).send(req.method === "HEAD" ? "" : "Moved permanently.");
      }
    }
    if (/^\/(?:audio\/|data\/user\/|wp-content\/plugins\/gallery-images\/style\/)/.test(path)) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");return res.status(404).send(req.method === "HEAD" ? "" : "Public asset not found.");
    }
    if (path === "/wp-json/wp/v2/posts") {
      res.setHeader("Content-Type", "application/json");return res.status(404).send(req.method === "HEAD" ? "" : '{"error":"legacy_wordpress_api_unavailable"}');
    }
    if (origin !== CANONICAL_ORIGIN && origin !== protectedReviewOrigin() && origin !== protectedReviewAuthOrigin() && origin !== publicCandidateOrigin() && originalDocument) {
      // URL.search preserves the original bytes, repeated parameters and the
      // legitimate user key `path`. Never reconstruct it from rewrite query.
      res.setHeader("Location", CANONICAL_ORIGIN + path + originalSearch);
      return res.status(308).send("");
    }
    try {
      const search = originalDocument ? originalSearch : new URLSearchParams(Object.entries(query).filter(([key]) => key !== "path")).toString();
      const heichalShell = worldHeichalReviewBuild() && isHeichalWorkspacePath(path);
      const continuation = sourceDocumentContinuation(path, search) || legacyArchiveContinuation2029(path, search)
        || (!heichalShell && publicReadingContinuation(path, search)) || postsTagContinuation2029(path, search) || retiredCollectionContinuation(path, search);
      if (continuation) {
        const target = new URL(continuation, origin);
        res.setHeader("Location", target.pathname + target.search + target.hash);
        return res.status(308).send("");
      }
      const state = heichalShell ? "closed" : publicReadingPath(path, { search });
      const closed = ["closed", "missing", "service-closed"].includes(state);
      let metadata = "", metadataLocation = null, status = state === "missing" ? 404 : 200;
      // Closed and unknown addresses never invoke unrelated/private readers.
      // /2029/number/<address> never reaches this point: publicReadingContinuation answers it with a 308 above.
      // The Hall is not an account page: the metadata owner reads its live switch and decides title, card and indexing.
      const hall = state === "account" && isHeichalWorkspacePath(path);
      const metadataPath = state === "account" && !hall ? "/login"
        : ({ "/2029": "/", "/2029/posts": "/post", "/2029/gematria": "/gematria",
          "/2029/gematria/viral": "/gematria", "/2029/calculator": "/gematria" })[path] || path;
      let admittedPost = null, admittedWords = null;
      // First words (first-words.js): read beside the metadata, never after it, so the document does not wait longer than it does today
      // for the slower of the two; a closed, unknown or account address reads nothing.
      const wordsRead = state === "public" && originalDocument ? Promise.resolve().then(() => firstWords(metadataPath, { search })).catch(() => null) : Promise.resolve(null);
      // The room of this address and its live switch (room-opening.js), read beside the metadata as well.
      const roomRead = originalDocument && !closed ? Promise.resolve().then(() => roomOpen({ path, search })).catch(() => false) : Promise.resolve(false);
      const metadataRead = metadataHandler({ ...req,
        publicReadingArticleSource: row => { admittedPost = row; },
        publicReadingFirstWords: facts => { admittedWords = facts; },
        // The one read of a number's anchor, shared with the first words (a number document reads number_anchors once).
        publicReadingNumberAnchor: value => numberAnchorRows2029(value),
        publicFoundationPreview: true,
        publicReadingRelease: PUBLIC_READING_PROFILE_ID,
        publicReadingProductionArtifact: true,
        publicReadingSearch: search,
        // The metadata owner serves a few aliases (for example /2029) with another route's metadata; it needs the address that
        // was actually requested to keep home-only site identity off those aliases.
        publicRequestedPath: path,
        query: { ...query, path: metadataPath, crawler: "search" },
      }, { setHeader(name,value) { if (name.toLowerCase() === "location") metadataLocation = value; }, status(code) { if (!closed) status = code; return this; }, send(value) { metadata = String(value); } });
      const templateRead = Promise.resolve().then(readDocument);
      // Redirects and failed metadata can return without using the template.
      void templateRead.catch(() => {});
      await metadataRead;
      if (status === 308 && metadataLocation) {
        const target = new URL(metadataLocation, origin);
        // Only the approved Forum identity reader may emit this continuation.
        // Request headers/query never provide a redirect target or authority.
        if (!/^\/forum\/[0-9a-f-]{36}\/?$/i.test(decodeURIComponent(path))
          || target.origin !== origin || target.pathname !== "/community/chat") throw new Error("invalid_public_source_continuation");
        res.setHeader("Location", target.pathname + target.search + target.hash);
        return res.status(308).send("");
      }
      if (status >= 500) throw new Error("public_source_unavailable");
      // A feature area closed only until it reopens soon is answered 503 + Retry-After and keeps its indexable state.
      const temporarilyClosed = state === "closed" && !heichalShell && publicTemporarilyClosed(path, search);
      const noindex = !originalDocument || !indexable(origin) || (closed && !temporarilyClosed) || (state === "account" && !hall) || status !== 200;
      // An imported Post on the proven list carries its article in this document (article-first.js); anything else is exactly as before.
      const firstDocument = await articleFirst(await templateRead, { path, search, status: temporarilyClosed || closed || state === "account" ? 0 : status, post: admittedPost });
      res.setHeader("X-Sod-Article-First", firstDocument.state);
      // Only a page that is answered 200 and is not a Post document gets first words; any failure leaves the document as it is today.
      const words = status === 200 && !closed && !admittedPost ? withFirstWords2029(firstDocument.html, firstWordsHtml2029(admittedWords || await Promise.race([wordsRead, new Promise(resolve => setTimeout(resolve, firstWordsGraceMs2029(metadataPath), null))]) || numberWordsInFlight2029(metadataPath, search) || firstWordsStaticFacts2029(metadataPath))) : { html: firstDocument.html, state: "not-eligible" };
      res.setHeader("X-Sod-First-Words", words.state);
      // The Home's own code is fetched with its document (route-preload.js); every other document drops the hint list.
      const page = mergeProductionDocumentMetadata(withRoutePreloads2029(words.html, { path, status, search }), metadata, { noindex });
      // The room itself from the first frame, for a room whose switch is open (room-opening.js); any other document is unchanged.
      const open = await Promise.race([roomRead, new Promise(resolve => setTimeout(resolve, FIRST_WORDS_GRACE_MS, false))]);
      const { html, state: roomState } = await withRoomOpening2029(page, { path, status: closed ? 0 : status, search, open });
      res.setHeader("X-Sod-Room-Opening", roomState);
      if (temporarilyClosed) { status = 503; res.setHeader("Retry-After", String(PUBLIC_TEMPORARILY_CLOSED_RETRY_AFTER)); }
      const robots = html.match(/<meta\b[^>]*name=["']robots["'][^>]*content=["']([^"']+)/i)?.[1];
      if (!robots) throw new Error("public_robots_unavailable");
      res.setHeader("X-Robots-Tag", robots);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      if (path.replace(/\/+$/, "") === "/unsubscribe") res.setHeader("Referrer-Policy", "no-referrer");
      const keep = { method: req.method, status, state, temporarilyClosed, search, originalDocument, post: admittedPost, articleFirst: firstDocument.state, fresh, path };
      const cdnHeaders = postDocumentCdnCacheable(keep) ? postDocumentCdnHeaders(admittedPost) : pageDocumentCdnCacheable(keep) ? pageDocumentCdnHeaders(path)
        : numberDocumentCdnCacheable({ ...keep, wordsState: words.state }) ? numberDocumentCdnHeaders(path) : {};
      for (const [name, value] of Object.entries(cdnHeaders)) res.setHeader(name, value);
      return res.status(status).send(req.method === "HEAD" ? "" : html);
    } catch {
      res.setHeader("Retry-After", "60");
      return res.status(503).send(req.method === "HEAD" ? "" : "The page is temporarily unavailable. Please try again.");
    }
  };
}
export default publicReadingDocumentHandler();
