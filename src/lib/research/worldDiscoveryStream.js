import { publicPostHref } from "../publicPostUrls.js";
import { fetchTopicCardList } from "./topicConvergence.js";
import { canonicalResearchPublicLabel } from "../presentation/canonicalPresentation.js";
import { stripHtml } from "../format.js";
import { researchSourceOccurrenceKey } from "./sourceBundleProjection.js";
import { fetchGroupSourceArrivals, GROUP_ARRIVALS_CONNECTED } from "./worldGroupSource.js";
import { publicProvenPostSourceUpdate, PROVEN_POST_SOURCE_UPDATES } from "./postSourceUpdates2029.js";
import { RESEARCH_VERIFIED_PUBLIC_STATUSES, researchPublicStatusPresentation } from "./researchObjectPresentation.js";
import { publicCreditName } from "../publicIdentity.js";

const clean = (value) => value == null ? "" : String(value).trim();
export const GROUP_ARRIVALS_AVAILABILITY = Object.freeze({
  state: "not_connected",
  message: "עדכוני תורת הרמז והגילוי היומי אינם זמינים כרגע. מוצגים כאן עדכוני האתר בלבד.",
});

const CONVERGENCE = canonicalResearchPublicLabel("convergence");

function publicPersonForName(name, publicPeople = []) {
  const creator = clean(name);
  if (!creator) return null;
  for (const person of Array.isArray(publicPeople) ? publicPeople : []) {
    const names = [clean(person?.displayName), ...(Array.isArray(person?.aliases) ? person.aliases.map(clean) : [])].filter(Boolean);
    if (names.includes(creator)) return person;
  }
  return null;
}

function publicCreatorLabel(value, publicPeople = []) {
  const creator = clean(value);
  if (!creator) return "מקור ציבורי";
  const lower = creator.toLowerCase();
  if (lower === "ai") return "AI";
  if (lower.startsWith("מנוע")) return creator;
  if (lower === "sod1820" || lower === "sod 1820" || lower === "agent:sod1820") return "SOD1820";

  const person = publicPersonForName(creator, publicPeople);
  if (person) return clean(person.displayName) || "חוקר";
  return "מקור ציבורי";
}

function safeDate(value) {
  const raw = clean(value);
  if (!raw) return null;
  const time = Date.parse(raw);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function finite(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// A public post is a source occurrence, even when no research Finding exists yet.
// Source authorship is display provenance; it never creates a Contributor identity.
export function postRowToWorldUpdate(row, { publicPeople = [] } = {}) {
  if (row?.id == null || !clean(row.slug) || row.home_hidden === true) return null;
  if ((Array.isArray(row.tags) ? row.tags : []).some((tag) => ["טיוטה", "פורום"].includes(clean(tag)))) return null;
  // Ingestion origin is NOT publication authority: published posts may have "ai"
  // or "uploaded_file" origin (including the public Golden airplane post).
  // Only explicit internal draft/import origins remain excluded in this bounded reader.
  if (["gpt-draft", "web"].includes(clean(row.source).toLowerCase())) return null;
  const label = stripHtml(clean(row.title));
  if (!label) return null;
  const author = clean(row.author);
  const person = publicPersonForName(author, publicPeople);
  const summary = stripHtml(clean(row.excerpt));
  const arrivalAt = safeDate(row.date) || safeDate(row.created_at);
  // An audited, public-source fragment revision may be presented as an update.
  // Source publication/arrival and recorded times always remain unchanged.
  // Never query admin-only post_revisions from the public World reader.
  const sourceUpdate = publicProvenPostSourceUpdate(row);
  return {
    id: `post:${row.id}`,
    kind: "source",
    sourceKind: "post",
    sourceLabel: "פוסט מקור באתר",
    label,
    summary: summary ? summary.slice(0, 240) : null,
    creator: person?.displayName || publicCreditName(author) || "יצירה באתר",
    creatorSlug: person?.slug || null,
    // Exact public classification evidence for presentation lenses (Now); never an admission or ranking signal.
    author,
    thumbUrl: /^https:\/\//.test(clean(row.thumb_url || row.image_url)) ? clean(row.thumb_url || row.image_url) : null,
    categories: Array.isArray(row.categories) ? row.categories.map(clean).filter(Boolean) : [],
    tags: Array.isArray(row.tags) ? row.tags.map(clean).filter(Boolean) : [],
    at: sourceUpdate?.at || arrivalAt,
    arrivalAt,
    sourceUpdate,
    sourcePublishedAt: safeDate(row.date),
    recordedAt: safeDate(row.created_at),
    discoveredAt: null,
    sourceUpdatedAt: safeDate(row.modified),
    // Ordinary edits stay distinct from certified source-unit additions.
    // Now may show their edit time, but must link to the full Post, not an older unit.
    postHref: publicPostHref(row),
    researchUpdatedAt: null,
    sourceRef: `posts:${row.id}`,
    href: sourceUpdate?.entryHref || sourceUpdate?.targetHref || publicPostHref(row),
    value: null,
    numbers: [],
    researchCount: 0,
    publicState: "published_source_representation",
  };
}

export function topicRowToWorldUpdate(row, { publicPeople = [] } = {}) {
  if (!row?.id) return null;
  const approvedAt = safeDate(row.approved_at);
  const createdAt = safeDate(row.created_at);
  return {
    id: `topic:${row.id}`,
    kind: "convergence",
    label: clean(row.title) || CONVERGENCE,
    summary: clean(row.subtitle) || null,
    creator: publicCreatorLabel(row.created_by, publicPeople),
    at: approvedAt || createdAt,
    approvedAt,
    createdAt,
    slug: clean(row.slug) || null,
    value: Array.isArray(row.highlight_numbers) && row.highlight_numbers.length
      ? finite(row.highlight_numbers[0])
      : (Array.isArray(row.numbers) && row.numbers.length ? finite(row.numbers[0]) : null),
    numbers: Array.isArray(row.numbers) ? row.numbers.map(finite).filter((value) => value != null) : [],
    sourceRef: `topic_cards:${row.id}`,
    publicState: "approved_public_projection",
  };
}

export function researchRowToWorldUpdate(row, { publicPeople = [] } = {}) {
  if (!row?.id) return null;
  const status = clean(row.status).toLowerCase();
  const governance = researchPublicStatusPresentation(status);
  if (!governance) return null;
  // A candidate is public only in its own public scope (ZURIEL 12.11.2026); it is labelled, never promoted.
  if (!governance.verified && (clean(row.privacy_scope).toLowerCase() !== "public"
    || clean(row?.meta?.ext?.personal_scope?.scope).toLowerCase() === "person_only")) return null;
  const createdAt = safeDate(row.created_at);
  const value = finite(row.value);
  const contributor = clean(row.contributor);
  const person = publicPersonForName(contributor, publicPeople);
  return {
    id: `research:${row.id}`,
    kind: "finding",
    findingKind: clean(row.kind) || "observation",
    label: clean(row.statement) || "ממצא מחקר חדש",
    summary: clean(row.evidence) || null,
    creator: publicCreatorLabel(contributor, publicPeople),
    creatorSlug: person?.slug || null,
    at: createdAt,
    approvedAt: null,
    createdAt,
    slug: null,
    value,
    numbers: value == null ? [] : [value],
    sourceRef: clean(row.source_ref) || `research_objects:${row.id}`,
    publicState: "authorized_research_projection",
    status,
    statusLabel: governance.label,
    humanGateVerified: governance.verified,
    publicTier: governance.tier,
  };
}

// Only World opts in. Keep a verified finding grouped under its original
// occurrence and rank that occurrence by research time, never by a fresh edit.
export function compareWorldProgress(a, b) {
  const tier = (item) => {
    if (item.humanGateVerified === false || item.publicTier > 0) return 2;
    if (item.kind === "convergence" || (item.kind === "finding" && item.humanGateVerified)) return 0;
    return item.kind === "source" && item.researchCount > 0 && item.researchUpdatedAt ? 0 : 1;
  };
  const delta = tier(a) - tier(b);
  if (delta || tier(a) !== 0) return delta;
  const time = (item) => Date.parse(item.kind === "source" ? item.researchUpdatedAt : item.at) || 0;
  return time(b) - time(a) || a.id.localeCompare(b.id);
}

export function buildWorldDiscoveryStream(input = [], { creator = "all", limit = 18, publicPeople = [], prioritizeResearch = false } = {}) {
  const safeCreator = clean(creator);
  const topicRows = Array.isArray(input) ? input : (Array.isArray(input?.topics) ? input.topics : []);
  const researchRows = Array.isArray(input) ? [] : (Array.isArray(input?.research) ? input.research : []);
  const postRows = Array.isArray(input) ? [] : (Array.isArray(input?.posts) ? input.posts : []);
  const groupItems = Array.isArray(input?.groupItems) ? input.groupItems : [];
  const sourceByOccurrence = new Map();
  const sourceItems = [];
  for (const item of [...postRows.map((row) => postRowToWorldUpdate(row, { publicPeople })).filter(Boolean), ...groupItems]) {
    if (item?.kind !== "source" || !item.sourceRef || sourceByOccurrence.has(item.sourceRef)) continue;
    const source = { ...item };
    sourceItems.push(source);
    for (const ref of new Set([item.sourceRef, ...(Array.isArray(item.sourceRefs) ? item.sourceRefs : [])])) {
      if (ref && !sourceByOccurrence.has(ref)) sourceByOccurrence.set(ref, source);
    }
  }
  // Collapse authorized research on the SAME source occurrence; do not multiply arrivals
  // or treat repeated findings as independent sources. Unrelated findings keep their identities.
  const findingItems = researchRows.map((row) => researchRowToWorldUpdate(row, { publicPeople }))
    .filter(Boolean)
    .filter((item) => {
      const source = sourceByOccurrence.get(researchSourceOccurrenceKey(item.sourceRef));
      if (!source) return true;
      if (!item.humanGateVerified) {
        source.unverifiedResearchCount = (source.unverifiedResearchCount || 0) + 1;
        return false;
      }
      source.researchCount += 1;
      if (item.at && (!source.researchUpdatedAt || Date.parse(item.at) > Date.parse(source.researchUpdatedAt))) {
        source.researchUpdatedAt = item.at;
      }
      return false;
    });

  const unverifiedFindings = findingItems.filter((item) => item.humanGateVerified === false);
  const candidates = [
    ...sourceItems,
    ...topicRows.map((row) => topicRowToWorldUpdate(row, { publicPeople })),
    ...findingItems.filter((item) => item.humanGateVerified !== false),
  ].filter(Boolean);

  const max = Math.max(1, Math.min(Number(limit) || 18, 40));
  const byTime = (a, b) => {
    const atA = a.at ? Date.parse(a.at) : 0;
    const atB = b.at ? Date.parse(b.at) : 0;
    return atB - atA || a.id.localeCompare(b.id);
  };
  const order = prioritizeResearch ? (a, b) => compareWorldProgress(a, b) || byTime(a, b) : byTime;
  // Public "טרם אומת" findings form a bounded
  // second tier after it (newest first), so they can never displace a source, Topic or verified finding.
  const items = [
    ...candidates
      .filter((item) => safeCreator === "all" || item.creator === safeCreator)
      .sort(order)
      .slice(0, max),
    ...unverifiedFindings
      .filter((item) => safeCreator === "all" || item.creator === safeCreator)
      .sort(byTime)
      .slice(0, Math.ceil(max / 3)),
  ];

  const creators = [...new Set(candidates.map((item) => item.creator).filter(Boolean))];
  // Creator chips come from every candidate, but the visible list is only the last N. Expose how many of each
  // creator are in the recent window so a chip with 0 is shown as "none in recent", never as an empty library.
  const recentWindow = [...candidates].sort(order).slice(0, max);
  const recentCounts = {};
  for (const item of recentWindow) if (item.creator) recentCounts[item.creator] = (recentCounts[item.creator] || 0) + 1;

  return {
    items,
    // Source movement stays available even when a burst of research fills the mixed window.
    // This is the same bounded public set, not another feed or reader.
    // Public arrival rail shows recently EDITED posts first without rewriting the
    // original publication/arrival timestamp; source identity and chronology remain intact.
    arrivals: sourceItems.filter(item => safeCreator === "all" || item.creator === safeCreator)
      .sort((a, b) => {
        const recent = (item) => item.sourceKind === "post"
          ? Math.max(Date.parse(item.sourceUpdatedAt || "") || 0, Date.parse(item.sourcePublishedAt || "") || 0, Date.parse(item.sourceUpdate?.at || "") || 0)
          : Date.parse(item.arrivalAt || item.at || "") || 0;
        return recent(b) - recent(a) || a.id.localeCompare(b.id);
      }).slice(0, 40),
    creators,
    recentCounts,
    total: items.length,
    sourceCounts: {
      sources: candidates.filter((item) => item.kind === "source").length,
      findings: candidates.filter((item) => item.kind === "finding").length,
      unverifiedFindings: unverifiedFindings.length,
      convergences: candidates.filter((item) => item.kind === "convergence").length,
    },
    note: "Latest authorized source posts + Research Findings + approved public Convergences, then a bounded tier of public findings labelled טרם אומת. Source arrival is not research verification; order is time within each tier, never truth rank.",
  };
}

// The bounded, separate read of PUBLIC candidates for the World feed (ZURIEL 12.11.2026). A candidate has not passed the Human Gate,
// so (extraction fix, 13.11.2026) the rows are admitted by the same rules as a finding page (research role, no contact details, no
// owner mention, no excluded material, an exact LIVE source) before they are listed. Any failure lists no candidate and never
// hides verified findings or sources. The client is injected so the read is testable without a network.
export async function readUnverifiedPublicResearch(client, { requested = 18 } = {}) {
  try {
    const result = await client.from("research_objects")
      .select("id,created_at,kind,statement,evidence,value,source,source_ref,contributor,status,privacy_scope,meta")
      .eq("status", "candidate").eq("privacy_scope", "public")
      .or("meta->ext->personal_scope->>scope.is.null,meta->ext->personal_scope->>scope.neq.person_only")
      .order("created_at", { ascending: false })
      .limit(Math.min(40, Math.max(requested, 12)));
    if (result.error || !Array.isArray(result.data)) return [];
    const { admitPublicCandidateRows } = await import("./worldPublicFindingReader.js");
    return await admitPublicCandidateRows(client, result.data);
  } catch {
    return [];
  }
}

/** What the order by `modified` leaves out: the registered Posts not read yet, and the Posts that were never edited. */
export const lateSourcePosts = (missing = []) => [...(missing.length ? [`id.in.(${missing.join(",")})`] : []), "modified.is.null"].join(",");

export async function fetchWorldDiscoveryStream({ limit = 18, publicPeople = [], includeResearch = false, includeGroups = true } = {}) {
  const requested = Math.max(1, Math.min(Number(limit) || 18, 40));
  const topicPromise = fetchTopicCardList({
    limit: Math.min(40, Math.max(requested, 24)),
    offset: 0,
    rankByMeterScore: false,
  });
  const researchPromise = includeResearch
    ? import("../supabase.js").then(async ({ supabase }) => {
        const fields = "id,created_at,kind,statement,evidence,value,source_ref,contributor,status,privacy_scope";
        const [verified, unverified] = await Promise.all([
          supabase.from("research_objects").select(fields)
            .in("status", RESEARCH_VERIFIED_PUBLIC_STATUSES)
            .order("created_at", { ascending: false })
            .limit(Math.min(80, Math.max(requested * 2, 40))),
          readUnverifiedPublicResearch(supabase, { requested }),
        ]);
        if (verified.error) throw verified.error;
        return [
          ...(Array.isArray(verified.data) ? verified.data : []),
          // A failed or unadmitted candidate read never hides verified findings or sources.
          ...unverified,
        ];
      })
    : Promise.resolve([]);

  // Public Source is read from the existing posts RLS boundary, never a privileged
  // legacy WhatsApp endpoint. Group messages require a separately verified source reader.
  const postsPromise = import("../supabase.js").then(async ({ supabase }) => {
    const { data, error } = await supabase
      .from("posts")
      .select("id,slug,title,excerpt,author,source,link,wp_id,categories,tags,image_url,thumb_url,home_hidden,date,modified,created_at")
      .eq("home_hidden", false)
      .not("tags", "cs", "{טיוטה}")
      .not("tags", "cs", "{פורום}")
      .in("source", ["wordpress", "SOD1820", "sod1820", "source_document", "ai", "uploaded_file"])
      // Query the latest MODIFIED public sources, not only newly published ones.
      // The client still retains the source's original publication date separately.
      .order("modified", { ascending: false, nullsFirst: false })
      .limit(Math.min(80, Math.max(requested * 2, 32)));
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    // ZURIEL 7.12.2026 (live acceptance): a Post with a REGISTERED, proven update can be older by `modified` than the newest edits read above (a discovery added to an older Post
    // keeps its stored `modified`), so it never reached the feed and its new update was missing everywhere. The registered Posts not already read are read by id (one bounded
    // request, same filters and boundary). A failure here never hides the rows already read.
    const have = new Set(rows.map((row) => Number(row?.id)));
    const missing = Object.keys(PROVEN_POST_SOURCE_UPDATES).map(Number).filter((id) => Number.isSafeInteger(id) && !have.has(id)).slice(0, 24);
    // ZURIEL 29.12.2026: a Post that was never edited has no `modified`, so the order above puts it after every edited Post and the newest Post could be missing.
    // The same bounded request brings the newest of them too.
    try {
      const extra = await supabase
        .from("posts")
        .select("id,slug,title,excerpt,author,source,link,wp_id,categories,tags,image_url,thumb_url,home_hidden,date,modified,created_at")
        .eq("home_hidden", false)
        .not("tags", "cs", "{טיוטה}")
        .not("tags", "cs", "{פורום}")
        .in("source", ["wordpress", "SOD1820", "sod1820", "source_document", "ai", "uploaded_file"])
        .or(lateSourcePosts(missing))
        .order("date", { ascending: false }).limit(40 + missing.length);
      return extra.error || !Array.isArray(extra.data) ? rows : [...rows, ...extra.data.filter((row) => !have.has(Number(row?.id)))];
    } catch {
      return rows;
    }
  });

  // Failed/restricted research access must not erase otherwise-readable source posts.
  const [topicResult, researchResult, postsResult, groupResult] = await Promise.allSettled([
    topicPromise, researchPromise, postsPromise, includeGroups ? fetchGroupSourceArrivals({ limit: requested }) : [],
  ]);
  if (topicResult.status === "rejected" && postsResult.status === "rejected" && (!includeGroups || groupResult.status === "rejected")) {
    throw new Error("world_public_arrivals_unavailable");
  }
  const topics = topicResult.status === "fulfilled" && Array.isArray(topicResult.value?.rows) ? topicResult.value.rows : [];
  const research = researchResult.status === "fulfilled" ? researchResult.value : [];
  const posts = postsResult.status === "fulfilled" ? postsResult.value : [];
  const groupItems = groupResult.status === "fulfilled" ? groupResult.value : [];
  return {
    ...buildWorldDiscoveryStream({ topics, research, posts, groupItems }, { limit: requested, publicPeople, prioritizeResearch: includeResearch }),
    // Reader unavailable (not applied / error) => honest not_connected; never a fake "connected".
    groupArrivals: includeGroups ? (groupResult.status === "fulfilled" ? GROUP_ARRIVALS_CONNECTED : GROUP_ARRIVALS_AVAILABILITY) : null,
    unavailableSources: [
      ...(topicResult.status === "rejected" ? ["topics"] : []),
      ...(researchResult.status === "rejected" && includeResearch ? ["research"] : []),
      ...(postsResult.status === "rejected" ? ["posts"] : []),
    ],
  };
}

// Visibility-bound refresh of the existing reader. No feed cache/store or private bundle sharing.
export function watchWorldDiscoveryStream({ onResult, onError, immediate = true, intervalMs = 60000, includeGroups = () => true, ...options } = {}) {
  let active = true;
  let pending = false;
  let refreshRequested = false;
  const refresh = async () => {
    if (!active || pending || document.visibilityState === "hidden") return;
    pending = true;
    try {
      const result = await fetchWorldDiscoveryStream({ ...options, includeGroups: includeGroups() });
      if (active) onResult?.(result);
    } catch (error) {
      if (active) onError?.(error);
    } finally {
      pending = false;
      if (refreshRequested) {
        refreshRequested = false;
        void refresh();
      }
    }
  };
  const timer = window.setInterval(refresh, Math.max(60000, intervalMs));
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("focus", refresh);
  if (immediate) refresh();
  const stop = () => {
    active = false;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("focus", refresh);
  };
  stop.refresh = () => {
    if (pending) refreshRequested = true;
    else void refresh();
  };
  return stop;
}
