// The one separation of the site's own publications from the community's contributions (337, ZURIEL 24.12.2026). Neutral and shared:
// the community, "now", the ticker, the world and the statistics ask HERE; none keeps a list of its own, and none depends on a design preview.
//   "site"          the site's own publications: posts, the Or HaGeula stream, site news, Sod HaChashmal, the reality stream. NOT contributions of researchers.
//   "contribution"  what researchers, the community, the groups and mail bring.
//   "tree"          a place in the one tree: neither a contribution nor a finding by itself.
// Rules: the community shows site publications BY DEFAULT with a visible way to hide them; a site publication is never counted as a researcher's contribution, and a
// publication of the owner is never counted as one either (a post of the owner is the site's). Pure: no fetch, no storage, no clock.
export const KINDS = Object.freeze({
  site: Object.freeze({ id: "site", label: "פרסום האתר" }),
  contribution: Object.freeze({ id: "contribution", label: "תרומה" }),
  tree: Object.freeze({ id: "tree", label: "בעץ האחד" }),
});
export const SITE_SOURCES = Object.freeze(["post", "or-geula", "site-news", "sod-hachashmal", "reality-stream"]);
const SITE = new Set(SITE_SOURCES);
const TREE = new Set(["convergence"]);

// An id of a source (or channel) → its kind. Unknown ids are contributions: nothing is hidden or discounted by a guess.
export const kindOf = sourceId => (SITE.has(sourceId) ? "site" : TREE.has(sourceId) ? "tree" : "contribution");
// An item of any surface: it may already carry its kind, or a `source`/`channel`/`sourceKind` id.
export function classify(item) {
  if (!item) return "contribution";
  if (item.kind === "site" || item.kind === "tree" || item.kind === "contribution") return item.kind;
  return kindOf(item.source ?? item.channel ?? item.sourceKind ?? "");
}
export const isSitePublication = item => classify(item) === "site";
export const isContribution = item => classify(item) === "contribution";

export const communityEntries = items => (items || []).filter(i => !isSitePublication(i));
export const partition = items => {
  const out = { site: [], contribution: [], tree: [] };
  for (const i of items || []) out[classify(i)].push(i);
  return out;
};
// What counts as a researcher's contribution: contributions only. Site publications and tree places never raise a researcher's count.
export const countContributions = items => (items || []).filter(isContribution).length;
// The visibility of the site's publications in a community view: ON unless the visitor turned it off (`site=0`).
export const showSitePublications = params => (typeof params?.get === "function" ? params.get("site") : params?.site) !== "0";
export const visibleItems = (items, { showSite = true } = {}) => (showSite ? items || [] : communityEntries(items));
