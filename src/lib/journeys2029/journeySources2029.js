// Royal Journeys · the site's existing engine and readers, bound for the studio (337).
// Nothing new is read here and nothing is copied: the canonical method profile (fn_method_profile), the number lookup
// (fn_number_lookup), the public topic list (topic_cards_public through its canonical reader), the World's public number
// material (findings, pictures, researchers, topics) and, once it is on main, the World's living topic reader.
// Every call reads its owner at that moment, so what the World adds appears here on the next read. Loaded on demand only.
import { buildTopicMaterial } from "./journeyWorld2029.js";
import { createTraceMethodReader } from "./journeyGate2029.js";

const decodeSlug = (href) => {
  const m = /^\/topic\/([^/?#]+)/.exec(href || "");
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
};
// One royal work as the shelf shows it: approved, with a title and slug, opening at its own page on this site only.
const ROYAL_HREF = /^\/(?!\/)[^\s\\]{1,300}$/;
export function royalItem(r) {
  if (!r || r.status !== "published" || typeof r.slug !== "string" || !r.slug.trim() || typeof r.title !== "string" || !r.title.trim()) return null;
  return { ...r, href: typeof r.href === "string" && ROYAL_HREF.test(r.href) && !/\.\.|%2f|%5c/i.test(r.href) ? r.href : null };
}
const day = (value) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null);

// `topicLive` is the World's living topic reader (loadTopicLive2029). It is passed in, not imported, until it is on main;
// without it the cipher and tree groups say "waiting" instead of pretending to be empty.
// `library` is the journeys library reader (14a); without it the "existing journeys" group waits as well.
// `videos` and `books` are by-number readers their owners have not published yet; `timeOf` is the World's shared gematria
// time (gematriaTime2029). All three are passed in when they exist, never rebuilt here.
// `gateOpen` mirrors the server's station gate (14a station-gate proposal, not applied): false until the owner approves it.
export function createSiteJourneySources({ client = null, topicLive = null, library = null, videos = null, books = null, timeOf = null, gateOpen = false,
  royal = null } = {}) {
  const sources = {
    // The royal journeys: the owner's official journeys, made with the agents in their own form and approved by him for
    // publication. Read-only and separate from what members publish (the library). Injected by their owner; without one the
    // shelf is simply not shown. Only an approved work ("published") reaches the site; a draft never does.
    async royalJourneys() {
      if (typeof royal !== "function") return { items: [] };
      const page = await royal();
      return { items: (page?.items || []).map(royalItem).filter(Boolean) };
    },
    async profile(phrase) {
      const { fetchNumberMethodProfile } = await import("../research/numberCoreProjection.js");
      const rows = await fetchNumberMethodProfile(phrase, { client });
      // version and active travel on so a method station can be checked against the registry (journeyGate2029).
      return rows.map((row) => ({ methodKey: row.methodKey, label: row.displayLabel || row.methodKey, value: row.computedValue,
        version: row.definitionVersion ?? null, active: row.lifecycleActive !== false }));
    },
    async lookup(value) {
      const { getNumberLookup } = await import("../supabaseApi2029.js");
      const rows = await getNumberLookup(value);
      // Only the expression and its method travel on. Contributor and import fields stay where they are.
      return (rows || []).filter((row) => row?.is_verified !== false && row?.value === value && row?.dna_status !== "appendix")
        .map((row) => ({ phrase: row.phrase, method: row.method }))
        .sort((a, b) => (a.method === "רגיל" ? -1 : 0) - (b.method === "רגיל" ? -1 : 0));
    },
    async material(value, { raw = false } = {}) {
      const { readNumberWorldMaterial } = await import("../research/numberWorldMaterialReader.js");
      const m = await readNumberWorldMaterial(value, client ? { client } : undefined);
      if (raw) return m;
      return {
        topics: [...(m.topics || []), ...(m.ordinaryTopics || [])].map((t) => ({ slug: decodeSlug(t.href), title: t.title })).filter((t) => t.slug),
        findings: (m.findings || []).map((f) => ({ id: f.id, title: f.title, href: f.sourceHref || null })),
        media: (m.media || []).map((x) => ({ id: x.id, title: x.title, href: x.href, date: day(x.createdAt), kind: "image" })),
        posts: (m.imprecisePosts || []).map((p) => ({ slug: p.id, title: p.title, href: p.href })),
      };
    },
    // The royal topic picker: the public topic list, searched and paged by its own reader, strongest first.
    async topics({ query = "", number = null, limit = 24, offset = 0, signal } = {}) {
      const { fetchTopicCardList } = await import("../research/topicConvergence.js");
      const page = await fetchTopicCardList({ q: query || null, number, limit, offset, rankByMeterScore: true, includeTotal: true, signal, ...(client && { client }) });
      return { total: page.total ?? null, hasMore: page.hasMore, items: (page.rows || []).map((row) => ({ slug: row.slug, title: row.title, subtitle: row.subtitle || null,
        numbers: row.numbers || [], highlight: row.highlight_numbers || [], strength: row.meter_score ?? null, approvedAt: day(row.approved_at) })) };
    },
    // Everything the World already holds for one topic (or one number), grouped for picking. Each group says whether it is live.
    async topicMaterial({ slug = null, number = null, topic = null } = {}) {
      const root = Number.isSafeInteger(number) ? number : (topic?.highlight?.[0] ?? topic?.numbers?.[0] ?? null);
      const settle = (p) => p.then((v) => v, () => null);
      const [world, phrases, live, journeys, ciphers, videoPage, bookPage] = await Promise.all([
        root == null ? null : settle(sources.material(root, { raw: true })),
        root == null ? [] : settle(sources.lookup(root).then((rows) => rows.map((r) => ({ ...r, value: root })))),
        slug && topicLive ? settle(topicLive({ client, slug })) : null,
        library && (slug || root != null) ? settle(library({ entityType: slug ? "topic" : "number", entityRef: slug || String(root), limit: 12 })) : null,
        root == null ? null : settle(sources.ciphers(root)),
        videos && root != null ? settle(videos({ client, value: root, limit: 8 })) : null,
        books && root != null ? settle(books({ client, value: root, limit: 8 })) : null,
      ]);
      return buildTopicMaterial({ topic: topic || (slug ? { slug, title: live?.card?.title || slug, findings: live?.card?.findings } : null), root, world, phrases, live, journeys,
        ciphers, videos: videoPage, books: bookPage, timeOf });
    },
    // Public ciphers of a number: the public library's own query (published and public, primary or anchor number).
    async ciphers(value, { limit = 12 } = {}) {
      const { fetchPublicLibrary2029 } = await import("../research/publicLibraryContinuity2029.js");
      return fetchPublicLibrary2029({ kind: "codes", anchor: value, sort: "quality", limit });
    },
    // The readers journeyGate2029.stationGate asks before a public journey. Each one is an existing public reader.
    gateReaders() {
      return {
        gateOpen,
        async cipher(slug) {
          const { fetchPublicLibrary2029 } = await import("../research/publicLibraryContinuity2029.js");
          const page = await fetchPublicLibrary2029({ kind: "codes", slug });
          return { public: (page.items || []).some((c) => c.slug === slug) };
        },
        async person(slug) {
          const { readWorldPublicPeopleIndex } = await import("../research/worldPublicPeopleIndex.js");
          const people = await (client ? readWorldPublicPeopleIndex(client) : readWorldPublicPeopleIndex());
          // The server rule is stricter (visibility exactly public, not merged) and holds the consent (opt-in). This early
          // answer knows no consent, so it never says yes on its own: the server's answer decides.
          return { public: (people || []).some((p) => p.slug === slug), consent: undefined };
        },
        method: createTraceMethodReader(async (key, expression) => {
          const { fetchGematriaMethodTrace } = await import("../research/gematriaTrace.js");
          return fetchGematriaMethodTrace(key, expression, client ? { client } : undefined);
        }),
      };
    },
    // One public gallery picture for a frame station: the existing reader (published, open to guests), nothing new.
    async media(ref) {
      const id = String(ref || "").replace(/^gallery_images:/, "");
      if (!/^[a-f0-9-]{36}$/i.test(id)) return null;
      const { fetchGallerySourceContext } = await import("../research/entityHubProjection.js");
      const { items } = await fetchGallerySourceContext({ imageIds: [id], ...(client && { client }) });
      const item = (items || []).find((x) => x.galleryImageId === id) || items?.[0];
      const src = item?.imageUrl || item?.thumbUrl;
      return src ? { src, alt: item.label || "" } : null;
    },
  };
  return sources;
}
