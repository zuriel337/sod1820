// The world as one sky: each researcher's own public gematria, read by the same readers as the researcher page. Two researchers are joined only by a number both of them hold.
import { getPublicResearchClient } from "../../../lib/research/researchViewMode.js";
import { fetchContributorPublicationCatalog, withAttestedGematria } from "../../../lib/research/contributorPublicationCatalog.js";
import { readPublicContributorIdentity } from "../loadPublicContributor2029.js";
import { writerDiscoveryHistory2029 } from "../writerDiscoveries2029.js";
import { publicSpeakerName } from "../../../lib/publicIdentity.js";
import { hallTone } from "./hallModel2029.js";

export const WORLD_PEOPLE = Object.freeze(["tzvi-opoc", "christina", "shimon-haimov", "shachar-kandro", "yaniv-levi", "zion-siboni"]);
const GOLDEN = 2.399963;
// Six places around the sky, wide enough apart for a name and its stars.
const PLACES = [[.5, .54, .2], [.18, .28, .13], [.82, .27, .13], [.2, .76, .12], [.8, .77, .1], [.5, .1, .09]];
const byLatest = (rows) => { const map = new Map(); for (const row of rows) map.set(row.value, [...(map.get(row.value) || []), row]); return [...map].map(([value, list]) => ({ value, rows: list })); };

export async function loadWorldSky2029({ client = getPublicResearchClient(), slugs = WORLD_PEOPLE } = {}) {
  const people = await Promise.all(slugs.map(async (slug) => {
    const identity = await readPublicContributorIdentity(slug, client); if (!identity) return null;
    const read = withAttestedGematria(await fetchContributorPublicationCatalog(identity, { client, families: ["gematria", "attestedGematria"] }));
    return { slug, name: publicSpeakerName(identity.display_name), tone: hallTone(identity.id), numbers: byLatest(writerDiscoveryHistory2029(read.gematria)) };
  }));
  return people.filter(Boolean);
}
export function placeWorldSky2029(people) {
  const ordered = [...people].sort((a, b) => b.numbers.length - a.numbers.length || a.slug.localeCompare(b.slug)), holders = new Map();
  const groups = ordered.map((person, index) => { const [cx, cy, reach] = PLACES[index % PLACES.length];
    const stars = person.numbers.slice(0, 40).map((entry, star, all) => { const radius = Math.sqrt((star + .8) / Math.max(all.length, 6)) * reach, angle = star * GOLDEN + index; return { ...entry, slug: person.slug, x: cx + Math.cos(angle) * radius * .92, y: cy + Math.sin(angle) * radius * 1.15 }; });
    for (const star of stars) holders.set(star.value, [...(holders.get(star.value) || []), star]);
    return { ...person, cx, cy, reach, stars }; });
  const shared = [...holders].filter(([, stars]) => new Set(stars.map((star) => star.slug)).size > 1).map(([value, stars]) => ({ value, stars }));
  return { groups, shared };
}
