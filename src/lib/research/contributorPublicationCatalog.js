// Existing public source identities; metadata only, anonymous client, no per-card queries.
import { fetchContributorAuthorAttribution } from "./contributorAuthorAttribution.js";
import { fetchContributorSourcePassages } from "./contributorSourcePassages.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";
export const CONTRIBUTOR_PUBLICATION_FAMILIES = Object.freeze(["posts", "ciphers", "insights", "events", "topics", "contributions"]);
const PAGE_SIZE = 100;
const MAX_PAGES = 100;
const quoted = (value) => JSON.stringify(String(value));

export function contributorPublicationRecordTime(row) {
  return row?.modified || row?.date || row?.created_at || null;
}

export function contributorPublicationRecordTimeKind(row) {
  if (row?.modified) return "updated";
  if (row?.date) return "published";
  return row?.created_at ? "created" : null;
}

export function sortContributorPublicationRows(rows = []) {
  const time = (row) => {
    const parsed = Date.parse(contributorPublicationRecordTime(row));
    return Number.isFinite(parsed) ? parsed : null;
  };
  return [...(Array.isArray(rows) ? rows : [])].sort((left, right) => {
    const leftTime = time(left), rightTime = time(right);
    if (leftTime == null || rightTime == null) {
      if (leftTime !== rightTime) return leftTime == null ? 1 : -1;
    } else if (leftTime !== rightTime) return rightTime - leftTime;
    return String(left?.id ?? "").localeCompare(String(right?.id ?? ""));
  });
}

async function pages(read, previewLimit, signal) {
  if (previewLimit) {
    const query = read(0, previewLimit);
    const { data, error } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("invalid_public_catalogue_page");
    return { rows: data, complete: data.length < previewLimit };
  }
  const rows = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data, error } = await read(page * PAGE_SIZE, PAGE_SIZE);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("invalid_public_catalogue_page");
    rows.push(...data);
    if (data.length < PAGE_SIZE) return { rows, complete: true };
  }
  return { rows, complete: false };
}

// writer_public_material_v1 pages by (created_at, dedupe_key), newest first, at most 100 rows a call.
const MATERIAL_PAGE = 100;
const MATERIAL_MAX_PAGES = 20;
async function publicMaterialPages(client, contributorId, kind, previewLimit, signal) {
  const rows = [];
  let before = null;
  const size = previewLimit || MATERIAL_PAGE;
  for (let page = 0; page < (previewLimit ? 1 : MATERIAL_MAX_PAGES); page += 1) {
    const query = client.rpc("writer_public_material_v1", { p_contributor_id: contributorId, p_kind: kind, p_limit: size,
      ...(before ? { p_before_at: before.created_at, p_before_key: before.dedupe_key } : {}) }, { get: true });
    const { data, error } = await (signal && query.abortSignal ? query.abortSignal(signal) : query);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("invalid_public_catalogue_page");
    rows.push(...data);
    if (data.length < size) return { rows, complete: true };
    before = data[data.length - 1];
  }
  return { rows, complete: false };
}

// "phrase = value" or "phrase = value (method)": the discovery identity the canonical reader writes into `excerpt`.
export function writerGematriaDiscovery(row) {
  const phrase = typeof row?.title === "string" ? row.title.trim() : "";
  const match = /=\s*(\d+)(?:\s*\(([^)]+)\))?\s*$/.exec(typeof row?.excerpt === "string" ? row.excerpt : "");
  if (!phrase || !match || row?.kind !== "gematria") return null;
  return { id: String(row.ref_id), phrase, value: Number(match[1]), method: match[2]?.trim() || "רגיל", createdAt: row.created_at || null };
}

// A word that entered from a researcher's own WhatsApp message keeps the credit in vip_source, not in source, so the canonical writer reader
// does not return it. The credit is proven only when both hold: the row came through that intake (source "wa-…"), and its own source note names
// the researcher ("מאת …", "הביא …", or the name opening the note). A vip_source on any other row is a dictionary word that also appeared in the
// researcher's message; it is not their finding and is never shown as one. The same rule for every researcher (337, 25.12.2026).
const escaped = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function intakeNoteCredits(notes, names) {
  const note = typeof notes === "string" ? notes.trim() : "";
  return Boolean(note) && (names || []).some((name) => new RegExp(`(?:^|(?:^|[\\s·])(?:מאת|הביא)\\s+)${escaped(name)}(?![\\p{L}\\p{N}])`, "u").test(note));
}

// One gematria list per writer: the canonical reader's rows and the attested intake rows, each word once.
export function withAttestedGematria(catalogue) {
  const { attestedGematria: attested, ...rest } = catalogue || {};
  if (!attested || !rest.gematria) return rest;
  const seen = new Set(rest.gematria.rows.flatMap((row) => [`id:${row.ref_id}`, `phrase:${row.title}`]));
  const added = attested.rows.filter((row) => !seen.has(`id:${row.ref_id}`) && !seen.has(`phrase:${row.title}`));
  return { ...rest, gematria: { ...rest.gematria, rows: [...rest.gematria.rows, ...added],
    complete: rest.gematria.complete === true && attested.complete === true } };
}

// A display name shared by several people (or no name at all) attributes nothing by name. That is a complete, empty answer for the
// name-credited families, not a failed read: the page shows the identity's own material and no "missing information" notice.
const NO_NAME_ATTRIBUTION = Object.freeze({ rows: [], complete: true, attribution: "no_unique_name" });

// An author's explicit dossier submission is readable at the exact matrix workspace.
export function isOwnSubmittedCipher(row, userId) {
  return Boolean(userId && row?.owner_user_id === userId && row.source === "community"
    && row.self_published === true && row.status === "pending" && row.visibility === "private");
}

export async function fetchContributorPublicationCatalog(identity, { client, attributionReader = fetchContributorAuthorAttribution,
  families = CONTRIBUTOR_PUBLICATION_FAMILIES, includeDossierSubmissions = false, previewLimit, signal, familyLimits = {} } = {}) {
  if (!client || !identity?.id) throw new Error("anonymous_catalogue_identity_required");
  // One shared, bounded inventory resolves registered aliases and collisions for
  // every name-based family, including callers from World that only carry an ID.
  if (previewLimit !== undefined && (!Number.isInteger(previewLimit) || previewLimit < 1 || previewLimit > 10)) {
    throw new Error("invalid_writer_preview_size");
  }
  let attributionPromise;
  const attribution = () => attributionPromise ||= attributionReader(identity, { client, signal });
  const requests = {
    signedPassages: () => fetchContributorSourcePassages(identity, { client }),
    posts: async () => {
      const { names } = await attribution();
      if (!names.length) return NO_NAME_ATTRIBUTION;
      const result = await pages((offset, size) => client.from("posts")
      .select("id,slug,title,date,modified,created_at,image_url,thumb_url,author,authors,source,wp_id,link,tags")
      .or(names.flatMap((name) => [`author.eq.${quoted(name)}`, `authors.cs.{${quoted(name)}}`]).join(","))
      .or(publicPostOnlyFilter())
      .order("date", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + size - 1), previewLimit, signal);
      return { ...result, rows: sortContributorPublicationRows(result.rows.filter(row => !hasSuppressedPublicPostTag(row))) };
    },
    ciphers: async () => {
      const { identity: canonical, names } = await attribution();
      const filters = [canonical.user_id && `owner_user_id.eq.${quoted(canonical.user_id)}`,
        ...names.map((name) => `author_name.eq.${quoted(name)}`)].filter(Boolean);
      if (!filters.length) return NO_NAME_ATTRIBUTION;
      const result = await pages((offset, size) => {
        const base = client.from("els_records")
          .select("id,slug,title,search_term,created_at,image_url,author_name,owner_user_id,status,visibility,self_published,source");
        const scoped = includeDossierSubmissions && canonical.user_id
          ? base.or(`and(or(status.eq.published,self_published.eq.true),visibility.eq.public,or(${filters.join(",")})),and(owner_user_id.eq.${quoted(canonical.user_id)},source.eq.community,status.eq.pending,visibility.eq.private,self_published.eq.true)`)
          : base.or(`and(or(status.eq.published,self_published.eq.true),visibility.eq.public,or(${filters.join(",")}))`);
        return scoped.order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + size - 1);
      }, previewLimit, signal);
      return { ...result, rows: result.rows.filter((row) => names.includes(row.author_name?.trim())
        || Boolean(canonical.user_id && row.owner_user_id === canonical.user_id))
        .map((row) => ({ ...row, attributionBasis: names.includes(row.author_name?.trim()) ? "source_author_credit"
          : row.author_name?.trim() ? "upload_account_with_unresolved_author_credit" : "account_without_author_credit" })) };
    },
    insights: async () => {
      const { names } = await attribution();
      if (!names.length) return NO_NAME_ATTRIBUTION;
      return pages((offset, size) => client.from("insights")
      .select("id,title,created_at,is_active,space")
      .in("panel_data->>author", names).eq("is_active", true)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + size - 1), previewLimit, signal);
    },
    events: () => pages((offset, size) => client.from("nodes")
      .select("id,label,created_at")
      .eq("type", "event").eq("is_active", true).eq("metadata->>contributor_slug", identity.slug)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + size - 1)),
    topics: async () => {
      const { names } = await attribution();
      if (!names.length) return NO_NAME_ATTRIBUTION;
      return pages((offset, size) => client.from("topic_cards_public")
      .select("slug,title,subtitle,status,approved_at,created_by")
      .in("created_by", names)
      .eq("status", "approved").order("approved_at", { ascending: false }).order("slug", { ascending: false })
      .range(offset, offset + size - 1), previewLimit, signal);
    },
    // The writer page's first screen reads one page (familyLimits.contributions, at most 200); the rest is read on demand.
    contributions: async () => {
      const limit = Number.isInteger(familyLimits.contributions) && familyLimits.contributions > 0 && familyLimits.contributions <= 200
        ? familyLimits.contributions : previewLimit;
      const result = await pages((offset, size) => client.rpc("writer_public_contributions_page_v1", {
        p_contributor_id: identity.id, p_limit: size, p_offset: offset,
      }, { get: true }), limit, signal); // Existing STABLE public reader; no Preview write exemption.
      return limit && limit !== previewLimit && !result.complete ? { ...result, deferred: true } : result;
    },
    // The writer's public gematria discoveries from the canonical writer reader (writer_public_material_v1, kind "gematria"):
    // verified + published + publicly eligible words whose credit resolves to exactly this writer, each phrase counted once,
    // identity "phrase = value (method)" from the engine. Keyset pages (time, key), so a new public word appears on the next read.
    gematria: () => publicMaterialPages(client, identity.id, "gematria", previewLimit, signal),
    attestedGematria: async () => {
      const { names } = await attribution();
      if (!names.length) return NO_NAME_ATTRIBUTION;
      const result = await pages((offset, size) => client.from("gematria_words")
        .select("id,phrase,ragil,other_method,source,vip_source,notes,created_at")
        .in("vip_source", names).like("source", "wa-%")
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(offset, offset + size - 1), previewLimit, signal);
      // A row that declares another method is left to the canonical reader, which computes it; here only the stored regular value is used.
      return { ...result, rows: result.rows.filter((row) => row.source?.startsWith("wa-") && names.includes(row.vip_source)
        && !row.other_method?.trim() && Number.isSafeInteger(Number(row.ragil)) && Number(row.ragil) > 0 && row.phrase?.trim()
        && intakeNoteCredits(row.notes, names))
        .map((row) => ({ kind: "gematria", ref_id: row.id, created_at: row.created_at, dedupe_key: `gw:${row.id}`,
          title: row.phrase.trim(), excerpt: `${row.phrase.trim()} = ${row.ragil}` })) };
    },
    // Published reality pictures that came from a channel message. Read once, without a name: the page joins them to the writer's own messages.
    reality: () => pages((offset, size) => client.from("gallery_images")
      .select("id,name,image_url,source,occurred_at,created_at,published,min_tier,curator_hidden")
      .eq("published", 1).eq("min_tier", 0).or("curator_hidden.is.null,curator_hidden.eq.false")
      .or("source.eq.update,source.like.*channel_updates:*")
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + size - 1), previewLimit, signal),
  };
  const entries = await Promise.all(Object.entries(requests).filter(([key]) => families.includes(key)).map(async ([key, read]) => {
    try { return [key, { ...await read(), availability: "ok" }]; }
    catch { return [key, { rows: [], complete: false, availability: "unavailable" }]; }
  }));
  return Object.fromEntries(entries);
}
