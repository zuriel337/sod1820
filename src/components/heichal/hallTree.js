// The three kinds of a link in the one tree, kept apart: verified and approved, published and waiting for a check, and only recorded. Pure.
export const RELATIONS = { mentions: "אזכור", contains: "מכיל", contained_in: "כלול בתוך", related: "קשר כללי", equals: "שוויון מתועד", documents: "תיעוד", converges_on: "התכנסות אל", derived_from: "נגזר מתוך", cross: "הצלבה", bridges_to: "גשר", has_language_bridge: "גשר שפה", cipher_link: "קישור לצופן", scale_x10: "אותן ספרות, עם אפסים" };
// The tree records one relation for ten, a hundred and a thousand times; what is said here is counted from the two numbers.
const times = (a, b) => ({ 10: "פי עשרה", 100: "פי מאה", 1000: "פי אלף" })[Math.max(a, b) / Math.min(a, b)];
// A topic that an engine gathered by itself was published, but nobody checked it as a link; it is only recorded.
const gathered = topic => /^מנוע(?=\s|$)/.test(topic.created_by || "");
const short = text => { const t = String(text || "").replace(/\s+/g, " ").trim(); return t.length > 120 ? `${t.slice(0, 118).replace(/\s\S*$/, "")}…` : t; };
const inside = href => (typeof href === "string" && /^\/(?!\/)/.test(href) ? href : null);
const hrefOf = node => (node.type === "number" && /^\d{1,15}$/.test(node.label) ? `/number/${Number(node.label)}` : inside(node.href));

export function treeOf(number, { topics = [], findings = [], graph = [] }) {
  const one = row => ({ key: row.id, label: short(row.statement), href: inside(row.canonicalFindingHref) || inside(row.href), say: row.attributionLabel || "" });
  const topic = (t, say) => ({ key: `topic:${t.slug}`, label: short(t.title), href: `/topic/${encodeURIComponent(t.slug)}`, say });
  const [anchor, ...links] = graph, seen = new Set(), recorded = topics.filter(gathered).map(t => topic(t, "נושא שנאסף אוטומטית"));
  for (const link of links) {
    const r = link.projection?.relations?.[0]; if (!r || !Object.hasOwn(RELATIONS, r.relationType)) continue; // what the system wrote for itself is not a link between ideas
    const far = r.fromNodeId === anchor.identity?.sourceIdentity?.nodeId ? r.to : r.from;
    if (!far?.label || far.type === "system" || seen.has(far.id)) continue; seen.add(far.id);
    recorded.push({ key: r.id, label: short(far.label), href: hrefOf(far), say: (r.relationType === "scale_x10" && times(number, Number(far.label))) || RELATIONS[r.relationType] });
  }
  return {
    verified: [...topics.filter(t => !gathered(t)).map(t => topic(t, "נושא שאושר")), ...findings.filter(f => f.humanGateVerified).map(one)],
    waiting: findings.filter(f => !f.humanGateVerified).map(one), recorded,
  };
}
