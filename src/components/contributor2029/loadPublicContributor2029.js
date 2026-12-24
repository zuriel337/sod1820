import { contributorHref } from "../../lib/supabase.js";
import { CONTRIBUTOR_LOAD_PROFILE, buildContributorFindingsProjection, fetchContributorFindingsProjection } from "../../lib/research/contributorFindingsProjection.js";
import { CONTRIBUTOR_PUBLICATION_FAMILIES, fetchContributorPublicationCatalog, isOwnSubmittedCipher } from "../../lib/research/contributorPublicationCatalog.js";
import { getPublicResearchClient, PROJECTOR_MODE } from "../../lib/research/researchViewMode.js";
import { appendContributorPublicationCatalog, buildPublicContributorView, publicContributorAvatar } from "./publicContributor2029Model.js";
import { displayAvatarUrl } from "../../lib/avatar.js";
import { buildContributorSourceCatalogProjection, fetchContributorSourceCatalogProjection } from "../../lib/research/contributorSourceCatalogProjection.js";
import { appendSourceCatalogWritings2029, publicSourceCatalog2029 } from "./publicSourceCatalog2029Model.js";
import { withPublicContributorPerson2029 } from "./publicContributorPerson2029.js";
import { writerDiscoveryView2029 } from "./writerDiscoveries2029.js";
import { publicSpeakerName } from "../../lib/publicIdentity.js";

async function readPublicContributorIdentity(slug, client) {
  const key = typeof slug === "string" ? slug.trim() : "";
  if (!key || key === "me" || !/^[\p{L}\p{N}_-]{1,160}$/u.test(key)) return null;
  const { data: identity, error } = await client.from("contributors")
    .select("id,slug,code,user_id,kind,display_name,avatar_url,bio,role,wa_names,media,locked,building,public_visibility:dossier_settings->>visibility,public_avatar:dossier_settings->public_avatar,linked_profile:users!contributors_user_id_fkey(avatar_url)")
    .eq(/^\d+$/.test(key) ? "code" : "slug", key).eq("active", true).maybeSingle();
  if (error) throw error;
  return !identity?.slug || identity.locked || identity.building || identity.public_visibility && identity.public_visibility !== "public" ? null : identity;
}

function publicContributorPortrait(identity) {
  return publicContributorAvatar(identity) || (identity.public_avatar?.enabled == null
    ? displayAvatarUrl(identity.linked_profile?.avatar_url) : null);
}

const publicSiteContributions = catalogue => (catalogue.contributions?.rows || []).filter(row =>
  ["approved", "published"].includes(row.status) && !["openweb", "community_2029"].includes(row.origin));

// Dossier creation, account creation and editorial updates do not date a publication.
function earliestWriterPublication(catalogue) {
  return [
    ...(catalogue.posts?.rows || []).filter(row => row.slug).map(row => row.date),
    ...(catalogue.signedPassages?.rows || []).map(row => row.date),
    ...publicSiteContributions(catalogue).map(row => row.created_at),
  ].filter(value => typeof value === "string" && Number.isFinite(Date.parse(value)))
    .reduce((earliest, value) => !earliest || Date.parse(value) < Date.parse(earliest) ? value : earliest, null);
}

const writerCardFamilies = ["posts", "ciphers", "contributions", "signedPassages"];

export async function loadPublicContributorCard2029(slug, { client = getPublicResearchClient(),
  publicationReader = fetchContributorPublicationCatalog } = {}) {
  const identity = await readPublicContributorIdentity(slug, client);
  if (!identity) return null;
  const catalogue = await publicationReader(identity, { client, includeDossierSubmissions: true, families: identity.slug === "tzvi-opoc" ? ["posts"] : writerCardFamilies });
  const count = (family, rows = catalogue[family]?.rows) => catalogue[family]?.complete === true && catalogue[family].availability === "ok"
    ? rows.length : null;
  return {
    name: publicSpeakerName(identity.display_name),
    avatar: publicContributorPortrait(identity),
    posts: count("posts", catalogue.posts?.rows.filter(row => row.slug)),
    ciphers: count("ciphers", catalogue.ciphers?.rows.filter(row => row.slug && (row.status === "published" && row.visibility === "public" || isOwnSubmittedCipher(row, identity.user_id)))),
    contributions: count("contributions", publicSiteContributions(catalogue)),
    signedPassages: count("signedPassages"),
    firstPublicationAt: earliestWriterPublication(catalogue),
  };
}

// Identity lookup only. Content is always read once by the existing projection reader.
// The first screen reads the newest FIRST_SCREEN_CONTRIBUTIONS contributions of each list (ZURIEL 30.11.2026: a writer with thousands of
// community messages opened in 12 s); complete: true reads them all, on demand (more rows, oldest first).
export const FIRST_SCREEN_CONTRIBUTIONS = 100;
export async function loadPublicContributor2029(slug, {
  publicClient = getPublicResearchClient, projectionReader = fetchContributorFindingsProjection,
  catalogReader = fetchContributorSourceCatalogProjection,
  publicationReader = fetchContributorPublicationCatalog,
  complete = true,
  onOpening = null,
} = {}) {
  const firstScreen = complete ? {} : { contributionsLimit: FIRST_SCREEN_CONTRIBUTIONS };
  const firstScreenFamilies = complete ? {} : { familyLimits: { contributions: FIRST_SCREEN_CONTRIBUTIONS } };
  const client = publicClient();
  const identity = await readPublicContributorIdentity(slug, client);
  if (!identity) return null;
  const avatarUrl = publicContributorPortrait(identity);
  if (onOpening) {
    const profile = buildPublicContributorView({ mode: PROJECTOR_MODE.PUBLIC_VIEW, contributor: identity, sourceGroups: [], availability: {} }, identity);
    const canonicalHref = contributorHref(identity);
    const frame = { ...profile, profile: { ...profile.profile, avatar: avatarUrl }, canonicalHref, partial: true };
    const initial = identity.slug === "tzvi-opoc"
      ? publicSourceCatalog2029({ contributor: identity, items: [], recentItems: [] }, { profile: frame.profile, canonicalHref })
      : frame;
    const makeOpening = (view) => withPublicContributorPerson2029({ ...view, opening: true }, { kind: identity.kind });
    onOpening(makeOpening(initial));
    if (identity.slug === "tzvi-opoc") {
      Promise.resolve(client.from("channel_updates")
        .select("id,created_at,text,image_url,thumb_url,source,status,credit,channel,link_url,speaker,contributor_id,topics,expires_at")
        .eq("contributor_id", identity.id).eq("status", "live")
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .order("created_at", { ascending: false }).order("id").limit(10))
        .then(({ data, error }) => {
          if (error || !data?.length) return;
          const projection = buildContributorFindingsProjection({ contributor: identity, sourceMessages: data });
          const catalog = buildContributorSourceCatalogProjection({ ...projection,
            loadState: { sourceMessagesTruncated: true, researchObjectsDeferred: true } });
          const preview = publicSourceCatalog2029(catalog, { profile: frame.profile, canonicalHref });
          if (preview.catalog.items.length) onOpening(makeOpening(preview));
        }).catch(() => {});
    } else {
      publicationReader(identity, { client, families: ["posts"], previewLimit: 6 }).then((catalogue) => {
        const preview = appendContributorPublicationCatalog(frame, catalogue, identity);
        if (preview.items.length) onOpening(makeOpening(preview));
      }).catch(() => {});
    }
  }
  if (identity.slug === "tzvi-opoc") {
    let publicProjection = null;
    const [catalog, publications] = await Promise.all([catalogReader("tzvi-opoc", {
      mode: PROJECTOR_MODE.PUBLIC_VIEW,
      publicClient: () => client,
      recentLimit: 20,
      topicsReader: async () => { throw new Error("anonymous_topic_reader_unavailable"); },
      findingsReader: async (slug, options) => {
        publicProjection = await projectionReader(slug, options);
        return publicProjection;
      },
    }), publicationReader(identity, { client, families: ["posts", "gematria"] })]);
    if (!catalog || !publicProjection) return null;
    const publicData = buildPublicContributorView({ ...publicProjection, sourceGroups: [] }, identity);
    const view = publicSourceCatalog2029(catalog, {
      profile: { ...publicData.profile, avatar: avatarUrl }, canonicalHref: contributorHref(identity),
      community: publicData.items.filter((item) => item.type === "community"),
      communityAvailable: publicProjection.availability?.contributions === "ok",
    });
    return withPublicContributorPerson2029({ ...appendSourceCatalogWritings2029(view, publications.posts, { slug: identity.slug }),
      firstPublicationAt: earliestWriterPublication(publications), discoveries: writerDiscoveryView2029(publications.gematria),
      communityAuthorKey: identity.id }, { kind: identity.kind });
  }
  const [projection, publications] = await Promise.all([projectionReader(identity.slug, {
    mode: PROJECTOR_MODE.PUBLIC_VIEW,
    publicClient: () => client,
    loadProfile: CONTRIBUTOR_LOAD_PROFILE.SOURCE_LIBRARY,
    // Approved Topics reach this page through the publication catalogue's anonymous "topics" family (topic_cards_public).
    // The session Topic reader is not used here, so it is not a missing read: it no longer marks every writer page partial.
    topicsReader: async () => [],
    ...firstScreen,
  }), publicationReader(identity, { client, includeDossierSubmissions: true, families: [...CONTRIBUTOR_PUBLICATION_FAMILIES, "signedPassages", "gematria"], ...firstScreenFamilies })]);
  if (!projection) return null;
  const view = buildPublicContributorView(projection, identity);
  return withPublicContributorPerson2029(appendContributorPublicationCatalog({ ...view, profile: { ...view.profile, avatar: avatarUrl },
    firstPublicationAt: earliestWriterPublication(publications), discoveries: writerDiscoveryView2029(publications.gematria),
    canonicalHref: contributorHref(identity), communityAuthorKey: identity.id }, publications, identity), { kind: identity.kind });
}
