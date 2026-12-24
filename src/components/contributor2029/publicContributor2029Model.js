// Page-local presentation over the canonical readers. No persistence or attribution inference.
import { automaticContributorSlug2029 } from "../../lib/research/contributorProfileAddress2029.js";
import { publicPostHref } from "../../lib/publicPostUrls.js";
import { normalizeWorldAllResearchRow } from "../../lib/research/worldAllResearchProjection.js";
import { orderResearchByPublicStatusTier, researchPublicStatusPresentation } from "../../lib/research/researchObjectPresentation.js";
import { humanContentTitle } from "../../lib/presentation/contentTitle.js";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import { safePublicUrl, approvedReturnHref } from "./contributorLinkPolicy2029.js";
import {
  isOwnSubmittedCipher,
  writerGematriaDiscovery,
  contributorPublicationRecordTime,
  contributorPublicationRecordTimeKind,
} from "../../lib/research/contributorPublicationCatalog.js";
import { publicSpeakerName } from "../../lib/publicIdentity.js";
// Re-exported unchanged: the link-admission helpers now live in the dependency-free contributorLinkPolicy2029.js.
export { safePublicUrl, approvedReturnHref };
export const SECTIONS = Object.freeze([
  ["all", "הכול"], ["writings", "כתבים ומאמרים"], ["sources", "מקורות ועדכונים"],
  ["findings", "ממצאים"], ["topics", "התכנסויות ונושאים"], ["media", "מדיה וגלריות"], ["community", "הודעות, לייקים ותגובות"],
]);
const text = (v) => typeof v === "string" ? v.trim() : "";
const finite = (v) => v !== null && v !== "" && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null;
const blocked = new Set(["private", "person_only", "public_candidate", "draft", "triage", "rejected", "pending"]);
const published = new Set(["approved", "published", "public", "live"]);
const list = (v) => Array.isArray(v) ? v : [];

export function publicContributorAvatar(identity) {
  const choice = identity?.public_avatar;
  if (choice && typeof choice === "object" && choice.enabled === false) return null;
  if (choice && typeof choice === "object" && choice.enabled === true) return safePublicUrl(choice.url);
  return safePublicUrl(identity?.avatar_url);
}

export function readContributorLocation(search, origin, { defaultSection = "all", sections = SECTIONS, returnHref = null } = {}) {
  const params = new URLSearchParams(search);
  return {
    section: sections.some(([key]) => key === params.get("section")) ? params.get("section") : defaultSection,
    item: text(params.get("item")).slice(0, 250),
    sort: ["newest", "oldest", "discussed", "strength"].includes(params.get("sort")) ? params.get("sort") : "newest",
    returnHref: approvedReturnHref(params.get("returnTo"), origin) || approvedReturnHref(returnHref, origin),
  };
}

export function isExactlyAttributed(row, identity) {
  const explicitId = text(row?.contributor_id || row?.meta?.contributor_id || row?.resolved_contributor_id);
  if (explicitId) return explicitId === identity.id;
  const slug = text(row?.contributor_slug || row?.meta?.contributor_slug);
  if (slug) return slug === identity.slug;
  const code = text(row?.contributor_code || row?.meta?.contributor_code);
  if (code) return code === String(identity.code);
  // Only registered aliases, never display-name similarity or content matching.
  return list(identity.wa_names).includes(text(row?.contributor || row?.credit));
}

function publicResearch(row) {
  return row?.privacy_scope === "public" && !blocked.has(text(row.status))
    && row?.meta?.ext?.personal_scope?.scope !== "person_only";
}

const COMMUNITY_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** The community's own address of one message (the same form as communityMessageShareUrl): a root opens its thread; a reply opens its
 * parent's thread focused on the reply. null when an id is not a message id. */
export function communityMessageHref2029(id, parentId = null) {
  const own = typeof id === "string" && COMMUNITY_ID.test(id) ? id.toLowerCase() : null;
  if (!own) return null;
  const parent = typeof parentId === "string" && COMMUNITY_ID.test(parentId) ? parentId.toLowerCase() : null;
  const params = new URLSearchParams({ thread: parent || own });
  if (parent) { params.set("reply", own); params.set("path", `${parent},${own}`); }
  return `/community/chat?${params}`;
}

export function buildPublicContributorView(projection, identity) {
  if (!projection || projection.mode !== "public_view" || !identity?.id
    || projection.contributor?.id !== identity.id) throw new Error("public_contributor_contract");
  const availability = projection.availability || {};
  const bySource = new Map();
  let unattributed = false;
  for (const original of list(projection.sourceGroups)) {
    const rows = list(original.rows).filter(publicResearch).filter((row) => {
      const exact = isExactlyAttributed(row, identity);
      if (!exact) unattributed = true;
      return exact;
    });
    const candidateSource = original.source;
    const source = candidateSource && published.has(candidateSource.status)
      && isExactlyAttributed(candidateSource, identity) ? candidateSource : null;
    if (candidateSource && published.has(candidateSource.status) && !source) unattributed = true;
    if (!source && !rows.length) continue;
    const key = original.sourceRef || original.id;
    if (!key) continue;
    const prior = bySource.get(key);
    const allRows = [...new Map([...(prior?.rows || []), ...rows].map((row) => [row.id, row])).values()];
    bySource.set(key, { ...original, source: prior?.source || source, rows: allRows });
  }
  const items = [];
  const sourceGroups = [];
  for (const [key, group] of bySource) {
    const source = group.source;
    const rows = group.rows;
    // A genuine source survives empty/unavailable research; no dummy Finding is made.
    if (source) {
      const safeSource = { text: text(source.text), imageUrl: safePublicUrl(source.imageUrl),
        thumbUrl: safePublicUrl(source.thumbUrl), linkUrl: safePublicUrl(source.linkUrl) };
      const safeGroup = { id: key, sourceRef: key, title: text(group.title) || "מקור ללא כותרת",
        createdAt: group.createdAt, source: safeSource, rows: [], universalFindings: [],
        findingCount: 0, verifiedCount: 0, facets: ["source"], values: [], terms: [],
        lexicalTags: [], lexicalWorlds: [] };
      sourceGroups.push(safeGroup);
      const locator = new URLSearchParams({ view: "sources", source: identity.slug, sourceRef: key });
      items.push({ id: key, type: "sources", title: safeGroup.title, date: group.createdAt,
        summary: safeSource.text, href: `/world?${locator}#source-occurrence-${source.id}`, media: Boolean(safeSource.imageUrl || safeSource.thumbUrl),
        reason: "מקור שנמסר בשם משויך ומאושר של הכותב.", group: safeGroup,
        sourceOnly: availability.research === "ok" && !rows.length,
        findingsUnavailable: availability.research !== "ok" });
    }
    for (const row of rows) {
      const finding = list(group.universalFindings).find((f) => f.subject?.key === row.id);
      items.push({ id: `finding:${row.id}`, type: "findings", title: text(finding?.subject?.label) || text(row.statement) || "ממצא ללא כותרת",
        date: row.created_at, href: null,
        sourceHref: safePublicUrl(source?.linkUrl), value: finite(row.value),
        // The current reader carries confidence, not a Research Strength or quality measure.
        // Nor does it carry a canonical per-Finding destination. Do not invent any of them.
        strength: null, quality: null,
        verification: row?.engine_detail?.verification_state || null,
        // M0-D: the stored public status only (approved / canonical / candidate), labelled by the page; never inferred.
        publicStatus: researchPublicStatusPresentation(row.status)?.status || null,
        reason: "ממצא עם שיוך מפורש לכותב; השיוך אינו אימות של תוכנו." });
    }
  }
  // Contributions are already selected by author_contributor_id by the canonical reader.
  // Its normalized output currently omits post-fragment locators: never manufacture one.
  for (const row of list(projection.contributions)) {
    if (!published.has(row.status)) continue;
    const community = ["community_2029", "openweb"].includes(row.source);
    // The reader does not carry a Post identity: a contribution never becomes an article.
    // A community message is shown as the community shows it (its body, through the community renderer) and opens at its exact place
    // in the community thread (ZURIEL 30.11.2026: one tree). A reply opens its parent's thread focused on the reply.
    const communityHref = community ? communityMessageHref2029(row.sourceId, row.parentId) : null;
    items.push({ id: row.id, type: community ? "community" : "sources", label: community ? "הודעה בקהילה" : "תרומה",
      title: text(row.statement) || "תרומה ללא כותרת",
      communityBody: community && typeof row.body === "string" && row.body.trim() ? row.body : null,
      summary: text(row.secondary), date: row.createdAt, href: communityHref || safePublicUrl(row.href),
      linkLabel: row.convergenceSlug ? "פתיחת הנושא המקושר" : "פתיחת המקור המקושר",
      media: Boolean(safePublicUrl(row.mediaUrl)), mediaUrl: safePublicUrl(row.mediaUrl),
      reason: "תרומה המשויכת לכותב באמצעות זהותו הרשומה." });
  }
  // Only the anonymous, attribution-preserving reader may supply Topics (see loader).
  for (const row of list(projection.topics)) {
    if (!published.has(row.status) || !isExactlyAttributed({ contributor: row.createdBy }, identity)) continue;
    items.push({ id: row.id, type: "topics", title: text(row.statement) || "נושא ללא כותרת",
      summary: text(row.secondary), date: row.approvedAt || row.createdAt, href: safePublicUrl(row.href),
      reason: "נושא עם שיוך מפורש לכותב; קבלתו ופרסומו נפרדים מאימות הממצאים." });
  }
  const unique = [...new Map(items.map((item) => [item.id, item])).values()];
  return {
    noindex: automaticContributorSlug2029(identity.slug),
    profile: { name: publicSpeakerName(text(identity.display_name)) || "כותב", bio: text(identity.bio),
      avatar: publicContributorAvatar(identity), role: ({ researcher: "חוקר", writer: "כותב", rabbi: "רב" })[identity.role]
        || (/[א-ת]/.test(text(identity.role)) && !/בעל האתר|מנהל|triage|admin|@/i.test(identity.role) ? text(identity.role) : "") },
    items: unique, sourceGroups, availability, communityAuthorKey: identity.id,
    // "not_applicable" (e.g. the Media7 public-media reader, which runs only for one source catalogue) is not a missing read:
    // counting it as one marked every other writer page partial and hid its section counts.
    partial: Object.values(availability).some((v) => v !== "ok" && v !== "not_applicable")
      || Object.entries(projection.loadState || {}).some(([key, value]) => key.endsWith("Truncated") && value === true),
    deferred: projection.loadState?.contributionsDeferred === true,
    unattributed,
  };
}

export function selectContributorItems(view, section, requestedSort) {
  const rows = view.items.filter((item) => section === "all" || (section === "media" ? item.media : item.type === section));
  const canDiscuss = rows.some((item) => finite(item.commentCount) !== null);
  const canStrength = section === "findings" && rows.some((item) => finite(item.strength) !== null);
  const sort = requestedSort === "discussed" && !canDiscuss || requestedSort === "strength" && !canStrength ? "newest" : requestedSort;
  const metric = sort === "strength" ? "strength" : sort === "discussed" ? "commentCount" : null;
  rows.sort((a, b) => {
    const av = metric ? finite(a[metric]) : finite(Date.parse(a.date));
    const bv = metric ? finite(b[metric]) : finite(Date.parse(b.date));
    if (av === null || bv === null) return av === bv ? a.id.localeCompare(b.id) : av === null ? 1 : -1;
    return (sort === "oldest" ? av - bv : bv - av) || a.id.localeCompare(b.id);
  });
  // M0-D: Human-Gate verified rows keep their order and come first; public candidates ("טרם אומת") follow in theirs.
  return { rows: orderResearchByPublicStatusTier(rows, (item) => item.publicStatus), sort, canDiscuss, canStrength };
}

// Preserve each source-native identity. A projected Insight is a reference on its
// original contribution, not an additional independent Finding.
export function appendContributorPublicationCatalog(view, catalogue, identity) {
  const items = new Map(view.items.map((item) => [item.id, item]));
  const projected = new Set();
  const canonicalHref = view.canonicalHref;
  const put = (item) => items.set(item.id, item);
  for (const row of catalogue.contributions?.rows || []) {
    if (!["approved", "published"].includes(row.status)) continue;
    if (row.projected_insight_id) projected.add(row.projected_insight_id);
    if (["openweb", "community_2029"].includes(row.origin)) continue;
    const normalized = normalizeWorldAllResearchRow(row, "contribution");
    const id = normalized.id;
    const href = safePublicUrl(normalized.href) || `${canonicalHref}?${new URLSearchParams({ section: "sources", item: id })}`;
    put({ id, sourceRef: `research_contributions:${row.id}`, type: "sources", label: "תרומה",
      title: normalized.statement || "תרומה ללא כותרת", summary: row.body || "", date: row.created_at,
      href, media: Boolean(safePublicUrl(normalized.mediaUrl)), mediaUrl: safePublicUrl(normalized.mediaUrl),
      linkedSourceRefs: [row.projected_insight_id && `insights:${row.projected_insight_id}`].filter(Boolean),
      reason: "תרומה מהאתר הקיים; פרסומה אינו אימות של תוכנה." });
  }
  for (const row of catalogue.posts?.rows || []) {
    if (!row.slug) continue;
    const mediaUrl = safePublicUrl(row.thumb_url || row.image_url);
    put({ id: `post:${row.id}`, sourceRef: `posts:${row.id}`, type: "writings", title: humanContentTitle(row.title, { max: 0 }),
      date: contributorPublicationRecordTime(row), dateKind: contributorPublicationRecordTimeKind(row),
      href: safePublicUrl(publicPostHref(row)), media: Boolean(mediaUrl), mediaUrl,
      reason: row.author === identity.display_name ? "מאמר שהמערכת מייחסת לכותב." : "מאמר בהשתתפות הכותב." });
  }
  for (const row of catalogue.signedPassages?.rows || []) {
    const post = row.table === "posts";
    const id = post ? `post:${row.sourceId}` : row.sourceRef;
    const existing = items.get(id);
    const links = row.links.filter((link) => safePublicUrl(link.href));
    if (!links.length) continue;
    const credits = [...new Set(links.map((link) => link.credit))].join(" · ");
    put({ id, sourceRef: row.sourceRef, type: post ? "writings" : "sources",
      label: post ? "קטע חתום" : "הודעות חתומות",
      title: humanContentTitle(row.title, { max: 0 }) || "פרסום מקור", date: row.date, dateKind: "published",
      href: links[0].href, reason: credits,
      ...existing,
      passageLinks: links, passageSourceLabel: post ? "פוסט באתר" : "עדכון ציבורי",
    });
  }
  for (const row of catalogue.ciphers?.rows || []) {
    const submitted = isOwnSubmittedCipher(row, identity?.user_id);
    if (!row.slug || (!submitted && ((row.status !== "published" && row.self_published !== true) || row.visibility !== "public"))) continue;
    const mediaUrl = safePublicUrl(row.image_url);
    put({ id: `els:${row.id}`, sourceRef: `els_records:${row.id}`,
      type: row.attributionBasis === "source_author_credit" ? "findings" : "sources",
      label: row.attributionBasis === "source_author_credit" ? "צופן שמור" : "צופן שהועלה",
      title: text(row.title || row.search_term), date: row.created_at, href: submitted ? `/code?record=${encodeURIComponent(row.id)}` : `/codes/${encodeURIComponent(row.slug)}`,
      media: Boolean(mediaUrl), mediaUrl, strength: null, quality: null, value: null, verification: null,
      reason: row.attributionBasis === "source_author_credit"
        ? "צופן עם קרדיט מחבר מפורש במקור; חשבון המעלה עשוי להיות שונה. פרסום אינו אימות."
        : "צופן שהועלה מחשבון זה; חשבון המעלה אינו קובע מי המחבר. פרסום אינו אימות." });
  }
  for (const discovery of (catalogue.gematria?.rows || []).map(writerGematriaDiscovery).filter(Boolean)) {
    put({ id: `gematria:${discovery.id}`, sourceRef: `gematria_words:${discovery.id}`, type: "findings", label: "גימטריה",
      title: `${discovery.phrase} = ${discovery.value}${discovery.method !== "רגיל" ? ` (${discovery.method})` : ""}`,
      date: discovery.createdAt, href: numberPageHref(discovery.value), linkLabel: `פתיחת המספר ${discovery.value}`,
      value: discovery.value, strength: null, quality: null, verification: "match",
      reason: "גימטריה ציבורית שאומתה במנוע ומשויכת לכותב בקרדיט המקור; השיוך אינו טענה על משמעותה." });
  }
  for (const row of catalogue.insights?.rows || []) {
    if (!row.is_active || row.space === "private" || projected.has(row.id)) continue;
    put({ id: `insight:${row.id}`, sourceRef: `insights:${row.id}`, type: "findings", label: "חידוש מהאתר הקיים",
      title: text(row.title), date: row.created_at,
      href: `/research?${new URLSearchParams({ tool: "midrash", tab: "community", insight: row.id })}`,
      strength: null, quality: null, value: null, verification: null,
      reason: "חידוש המיוחס לכותב במקור הקיים; לא בוצע כאן אימות חדש." });
  }
  for (const row of catalogue.events?.rows || []) {
    put({ id: `event:${row.id}`, sourceRef: `nodes:${row.id}`, type: "sources", label: "אירוע בציר",
      title: text(row.label), date: row.created_at, href: `/timeline#ev-${row.id}`,
      reason: "אירוע עם שיוך מפורש לכותב בציר הקיים." });
  }
  for (const row of catalogue.topics?.rows || []) {
    if (row.status !== "approved" || !row.slug) continue;
    put({ id: `topic:${row.slug}`, sourceRef: `topic_cards:${row.slug}`, type: "topics",
      title: text(row.title), summary: text(row.subtitle), date: row.approved_at,
      href: `/topic/${encodeURIComponent(row.slug)}`,
      reason: "הקרנת נושא קיימת עם קרדיט יצירה מפורש; אין כאן נושא חדש." });
  }
  for (const row of Array.isArray(identity.media) ? identity.media : []) {
    const url = safePublicUrl(typeof row === "string" ? row : row?.url || row?.src || row?.image_url);
    if (!url || [...items.values()].some((item) => item.mediaUrl === url)) continue;
    put({ id: `media:${url}`, sourceRef: url, type: "media", label: "מדיה וגלריה",
      title: text(row?.title || row?.caption) || "מדיה מדף הכותב", date: row?.created_at || null,
      href: url, media: true, mediaUrl: url, reason: "מדיה שנשמרה בדף הכותב הקיים." });
  }
  return { ...view, items: [...items.values()], publicationCoverage: Object.fromEntries(Object.entries(catalogue)
    .map(([key, value]) => [key, { count: value.complete ? value.rows.length : null, complete: value.complete, availability: value.availability }])),
    // A family read only up to the first screen (deferred: the rest is read on demand) is not missing information.
    partial: view.partial || Object.values(catalogue).some((value) => !value.complete && !value.deferred),
    deferred: view.deferred === true || Object.values(catalogue).some((value) => value.deferred === true) };
}
