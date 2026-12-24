// Royal Journeys · the site's existing engine and readers, bound for the proposal (337).
// Nothing new is read here: the canonical method profile (fn_method_profile), the number lookup (fn_number_lookup)
// and the World's public number material. Loaded only when the studio asks for a proposal.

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
  };
}
