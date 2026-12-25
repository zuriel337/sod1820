import { contributorHref } from "../../lib/supabase.js";
import { CONTRIBUTOR_LOAD_PROFILE, buildContributorFindingsProjection, fetchContributorFindingsProjection } from "../../lib/research/contributorFindingsProjection.js";
import { CONTRIBUTOR_PUBLICATION_FAMILIES, fetchContributorPublicationCatalog, isOwnSubmittedCipher, withAttestedGematria } from "../../lib/research/contributorPublicationCatalog.js";
import { getPublicResearchClient, PROJECTOR_MODE } from "../../lib/research/researchViewMode.js";
import { appendContributorPublicationCatalog, buildPublicContributorView, publicContributorAvatar, withSourceCatalog2029 } from "./publicContributor2029Model.js";
import { displayAvatarUrl } from "../../lib/avatar.js";
import { buildContributorSourceCatalogProjection } from "../../lib/research/contributorSourceCatalogProjection.js";
import { contributorSourceLibraryHref } from "../../lib/research/worldContributorSourceLocator.js";
import { withPublicContributorPerson2029 } from "./publicContributorPerson2029.js";
import { writerDiscoveryView2029 } from "./writerDiscoveries2029.js";
import { publicSpeakerName } from "../../lib/publicIdentity.js";

export async function readPublicContributorIdentity(slug, client) {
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
  const catalogue = await publicationReader(identity, { client, includeDossierSubmissions: true, families: writerCardFamilies });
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

// One reading of the messages for every writer; the picture library in the world exists only where the governed public media reader ran.
function withSources(view, projection, identity) {
  const catalog = buildContributorSourceCatalogProjection(projection);
  const library = contributorSourceLibraryHref(identity.slug);
  return withSourceCatalog2029(view, catalog, { worldHref: library, mediaLibraryHref: projection.availability?.publicMedia === "ok"
    ? library.replace(/#.*$/, "&media=1#zvi-corpus-media") : null });
}

// Identity lookup only. Content is always read once by the existing projection reader.
// The first screen reads the newest FIRST_SCREEN_CONTRIBUTIONS contributions of each list (ZURIEL 30.11.2026: a writer with thousands of
// community messages opened in 12 s); complete: true reads them all, on demand (more rows, oldest first).
export const FIRST_SCREEN_CONTRIBUTIONS = 100;
export async function loadPublicContributor2029(slug, {
  publicClient = getPublicResearchClient, projectionReader = fetchContributorFindingsProjection,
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
    const makeOpening = (view) => withPublicContributorPerson2029({ ...view, opening: true }, { kind: identity.kind });
    onOpening(makeOpening(frame));
    // The newest messages and the newest articles, whichever comes first, each added to what is already shown. The same opening for every writer.
    let messages = null, articles = null;
    const show = () => {
      const base = messages ? withSources({ ...messages.view, profile: frame.profile, canonicalHref, partial: true }, messages.projection, identity) : frame;
      const preview = articles ? appendContributorPublicationCatalog(base, articles, identity) : base;
      if (preview.items.length) onOpening(makeOpening({ ...preview, partial: true }));
    };
    Promise.resolve(client.from("channel_updates")
      .select("id,created_at,text,image_url,thumb_url,source,status,credit,channel,link_url,speaker,contributor_id,topics,expires_at")
      .eq("contributor_id", identity.id).eq("status", "live")
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order("created_at", { ascending: false }).order("id").limit(10))
      .then(({ data, error }) => {
        if (error || !data?.length) return;
        const projection = { ...buildContributorFindingsProjection({ contributor: identity, sourceMessages: data }), mode: PROJECTOR_MODE.PUBLIC_VIEW,
          availability: { sources: "ok", research: "ok" }, loadState: { sourceMessagesTruncated: true, researchObjectsDeferred: true } };
        messages = { projection, view: buildPublicContributorView(projection, identity) };
        show();
      }).catch(() => {});
    publicationReader(identity, { client, families: ["posts"], previewLimit: 6 }).then((catalogue) => { articles = catalogue; show(); }).catch(() => {});
  }
  const [projection, read] = await Promise.all([projectionReader(identity.slug, {
    mode: PROJECTOR_MODE.PUBLIC_VIEW,
    publicClient: () => client,
    loadProfile: CONTRIBUTOR_LOAD_PROFILE.SOURCE_LIBRARY,
    // Approved Topics reach this page through the publication catalogue's anonymous "topics" family (topic_cards_public).
    // The session Topic reader is not used here, so it is not a missing read: it no longer marks every writer page partial.
    topicsReader: async () => [],
    ...firstScreen,
  }), publicationReader(identity, { client, includeDossierSubmissions: true, families: [...CONTRIBUTOR_PUBLICATION_FAMILIES, "signedPassages", "gematria", "attestedGematria", "reality"], ...firstScreenFamilies })]);
  if (!projection) return null;
  const publications = withAttestedGematria(read);
  const view = withSources(buildPublicContributorView(projection, identity), projection, identity);
  return withPublicContributorPerson2029(appendContributorPublicationCatalog({ ...view, identity: { id: identity.id, slug: identity.slug, display_name: identity.display_name, wa_names: identity.wa_names }, profile: { ...view.profile, avatar: avatarUrl },
    firstPublicationAt: earliestWriterPublication(publications), discoveries: writerDiscoveryView2029(publications.gematria),
    canonicalHref: contributorHref(identity), communityAuthorKey: identity.id }, publications, identity), { kind: identity.kind });
}
