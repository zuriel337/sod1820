// Royal Journeys · the site's existing engine and readers, bound for the studio (337).
// Nothing new is read here and nothing is copied: the canonical method profile (fn_method_profile), the number lookup
// (fn_number_lookup), the public topic list (topic_cards_public through its canonical reader), the World's public number
// material (findings, pictures, researchers, topics) and, once it is on main, the World's living topic reader.
// Every call reads its owner at that moment, so what the World adds appears here on the next read. Loaded on demand only.
import { buildTopicMaterial } from "./journeyWorld2029.js";

const decodeSlug = (href) => {
  const m = /^\/topic\/([^/?#]+)/.exec(href || "");
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
};
const day = (value) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null);

// `topicLive` is the World's living topic reader (loadTopicLive2029). It is passed in, not imported, until it is on main;
// without it the cipher and tree groups say "waiting" instead of pretending to be empty.
// `library` is the journeys library reader (14a); without it the "existing journeys" group waits as well.
export function createSiteJourneySources({ client = null, topicLive = null, library = null } = {}) {
  const sources = {
    async profile(phrase) {
      const { fetchNumberMethodProfile } = await import("../research/numberCoreProjection.js");
      const rows = await fetchNumberMethodProfile(phrase, { client });
      return rows.map((row) => ({ methodKey: row.methodKey, label: row.displayLabel || row.methodKey, value: row.computedValue }));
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
      const [world, phrases, live, journeys] = await Promise.all([
        root == null ? null : settle(sources.material(root, { raw: true })),
        root == null ? [] : settle(sources.lookup(root).then((rows) => rows.map((r) => ({ ...r, value: root })))),
        slug && topicLive ? settle(topicLive({ client, slug })) : null,
        library && (slug || root != null) ? settle(library({ entityType: slug ? "topic" : "number", entityRef: slug || String(root), limit: 12 })) : null,
      ]);
      return buildTopicMaterial({ topic: topic || (slug ? { slug, title: live?.card?.title || slug, findings: live?.card?.findings } : null), root, world, phrases, live, journeys });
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
