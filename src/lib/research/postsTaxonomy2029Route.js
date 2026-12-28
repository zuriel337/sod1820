import { canonicalPostCategories, postCategoryFilterNames } from "../postCategoryIdentity.js";
import { CONTENT_SERIES_2029 } from "./contentSeries2029Identity.js";
import { PUBLIC_POST_SUPPRESSED_TAGS, hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";

const invalid = label => ({ kind: "invalid", key: "", label });
const taxonomyKind = kind => kind === "tag" || kind === "category";

// One name for one tag (Doc 37 DEC-ALIAS-003 and DEC-ALIAS-005): the spelling stored on a Post stays as written, and the list, the details row and the
// address read it under one name. Exact spellings only. מקדש and בית המקדש stay two tags (DEC-ALIAS-004).
export const POST_TAG_ALIASES_2029 = Object.freeze({ "אירן": "איראן", "dna": "DNA", 'תשפ"ז': "תשפ״ז" });
const postTagName = name => Object.hasOwn(POST_TAG_ALIASES_2029, name) ? POST_TAG_ALIASES_2029[name] : name;
const postTagFilterNames = name => [name, ...Object.keys(POST_TAG_ALIASES_2029).filter(alias => POST_TAG_ALIASES_2029[alias] === name)];

// A route label selects existing Post metadata. It does not admit a Topic,
// person, source, series or Follow subject, even when those names coincide.
export function postsTaxonomyScope2029(kind, value) {
  if (!taxonomyKind(kind) || typeof value !== "string") return invalid("בחירה לא תקינה");
  const name = value.trim();
  if (!name || name.length > 160 || /[\u0000-\u001f\u007f]/.test(name)) return invalid(kind === "tag" ? "תגית לא תקינה" : "קטגוריה לא תקינה");
  if (kind === "tag") {
    if (PUBLIC_POST_SUPPRESSED_TAGS.includes(name)) return invalid("התגית אינה זמינה");
    const key = postTagName(name);
    return { kind, key, label: key };
  }
  const key = canonicalPostCategories([name])[0];
  const series = CONTENT_SERIES_2029.find(spec => spec.membership.some(member => member.field === "categories" && member.value === key));
  // The entrance /category/וידאו and its results stay. The wording is for readers (no maintenance wording): it names the category and does not claim to be the list of all videos.
  const legacyVideo = key === "וידאו";
  return { kind, key,
    label: legacyVideo ? "וידאו" : key,
    compatibilityNote: legacyVideo
      ? "הפוסטים שבקטגוריה וידאו. סרטונים מופיעים גם בפוסטים אחרים."
      : series ? "זו קטגוריה של פוסטים. רשימת הסדרה מציגה רק פריטים ששיוכם לסדרה הוגדר." : null,
    seriesLink: series ? { href: `/2029/posts?series=${encodeURIComponent(series.key)}`, label: `לסדרת ${series.label}` } : null,
    sourceLink: legacyVideo ? { href: "/or-geula", label: "לסרטוני אור הגאולה במקור" } : null,
    mediaLinks: legacyVideo ? [{ href: "/2029/posts?media=video", label: "לפוסטים עם וידאו" }, { href: "/2029/posts?media=video&view=videos", label: "לכל הסרטונים" }] : null,
  };
}

// Read the pathname, not React Router's already-decoded useParams value. The
// existing taxonomy URL convention maps hyphens to spaces, exactly once; it
// never tries a substring, chat-like word, category or title as a fallback.
// Encoded slashes are valid label characters (e.g. אסונות/תופעות טבע).
export function postsTaxonomyRoute2029(pathname, search = "") {
  if (typeof pathname !== "string") return null;
  const match = pathname.match(/^\/(tag|category)\/([^/?#]+)\/?$/);
  if (!match) return null;
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  if (["tag", "category", "series"].some(key => params.has(key))) return invalid("בחירה לא תקינה");
  let value;
  try { value = decodeURIComponent(match[2]).replace(/-/g, " "); }
  catch { return invalid("כתובת לא תקינה"); }
  return postsTaxonomyScope2029(match[1], value);
}

// The address of another spelling continues to the one name (server redirect and sitemap); null for every other address.
export function postsTagContinuation2029(pathname, search = "") {
  let path;
  try { path = decodeURIComponent(String(pathname)).replace(/\/$/, ""); } catch { return null; }
  const name = path.startsWith("/tag/") ? path.slice(5) : "";
  return Object.hasOwn(POST_TAG_ALIASES_2029, name) ? `/tag/${encodeURIComponent(POST_TAG_ALIASES_2029[name])}${search}` : null;
}

export function postsTaxonomyPage2029(search = "") {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  const values = params.getAll("page");
  if (!values.length) return 1;
  if (values.length !== 1 || !/^\d+$/.test(values[0])) return null;
  const page = Number(values[0]);
  return Number.isSafeInteger(page) && page > 0 && page <= 10000 ? page : null;
}

// Shared client/server query inputs. Re-resolve the owned scope rather than
// trusting caller-provided values, operators, aliases or SQL/PostgREST text.
export function postsTaxonomySelection2029(scope) {
  const resolved = postsTaxonomyScope2029(scope?.kind, scope?.key);
  if (!taxonomyKind(resolved.kind)) return null;
  const values = resolved.kind === "tag" ? postTagFilterNames(resolved.key) : postCategoryFilterNames(resolved.key);
  return {
    kind: resolved.kind, key: resolved.key,
    field: resolved.kind === "tag" ? "tags" : "categories",
    operator: resolved.kind === "tag" && values.length === 1 ? "contains" : "overlaps",
    values,
    arrayLiteral: `{${values.map(value => `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join(",")}}`,
    publicFilter: publicPostOnlyFilter(),
  };
}

export function postMatchesTaxonomy2029(post, scope) {
  const selection = postsTaxonomySelection2029(scope);
  return Boolean(selection && post && !hasSuppressedPublicPostTag(post)
    && Array.isArray(post[selection.field]) && selection.values.some(value => post[selection.field].includes(value)));
}

// A URL/label is not evidence that a public collection exists. The caller reads
// through the anonymous boundary, supplies the exact count, and verifies rows.
// An empty title search needs a separate unfiltered public-membership witness.
// Server integrations use status for the real HTTP response, including crawlers.
export function postsTaxonomyEvidence2029({ scope, posts, total, page = 1, search = "", exists = null, error = null } = {}) {
  const result = (state, status) => ({ state, status });
  if (!postsTaxonomySelection2029(scope)) return result("missing", 404);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000) return result("page-missing", 404);
  if (error || !Number.isSafeInteger(total) || total < 0 || !Array.isArray(posts) || posts.length > 24 || posts.length > total
    || posts.some(post => !postMatchesTaxonomy2029(post, scope))) return result("unavailable", 503);
  if (total > 0) {
    if ((page - 1) * 24 >= total) return result("page-missing", 404);
    return posts.length ? result("ready", 200) : result("unavailable", 503);
  }
  if (!String(search).trim() || exists === false) return result("missing", 404);
  if (exists !== true) return result("unavailable", 503);
  return page > 1 ? result("page-missing", 404) : result("empty", 200);
}

// Used by the route wrapper to preserve the exact taxonomy address and anchor
// while the existing catalog updates q/page. No second history or return store.
export function postsTaxonomyLocation2029(location, params) {
  const search = params.toString();
  return { pathname: location.pathname, search: search ? `?${search}` : "", hash: location.hash || "" };
}
