// Royal Journeys · the site's existing engine and readers, bound for the proposal (337).
// Nothing new is read here: the canonical method profile (fn_method_profile), the number lookup (fn_number_lookup)
// and the World's public number material. Loaded only when the studio asks for a proposal or a station shows a picture.

const decodeSlug = (href) => {
  const m = /^\/topic\/([^/?#]+)/.exec(href || "");
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
};
const day = (value) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null);

export function createSiteJourneySources({ client = null } = {}) {
  return {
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
    async material(value) {
      const { readNumberWorldMaterial } = await import("../research/numberWorldMaterialReader.js");
      const m = await readNumberWorldMaterial(value, client ? { client } : undefined);
      return {
        topics: [...(m.topics || []), ...(m.ordinaryTopics || [])].map((t) => ({ slug: decodeSlug(t.href), title: t.title })).filter((t) => t.slug),
        findings: (m.findings || []).map((f) => ({ id: f.id, title: f.title, href: f.sourceHref || null })),
        media: (m.media || []).map((x) => ({ id: x.id, title: x.title, href: x.href, date: day(x.createdAt), kind: "image" })),
        posts: (m.imprecisePosts || []).map((p) => ({ slug: p.id, title: p.title, href: p.href })),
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
}
