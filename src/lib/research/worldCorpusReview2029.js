import { getPublicResearchClient } from "./researchViewMode.js";
import { channelUpdateOccurrenceId, contributorSourceLocator } from "./worldContributorSourceLocator.js";
import { fetchCatalogGroupSourceMedia, groupRowToWorldUpdate, WORLD_GROUP_SOURCE_READER, redactGroupText } from "./worldGroupSource.js";
import { publicStorageMedia } from "../mediaEgressGuard.js";
import { stripHtml } from "../format.js";
import { fullscanDisplaySourceRefs } from "./tzviFullscanSourceProjection.js";
import { publicResearchPresentationEligible, projectPublicResearchFinding } from "./worldZviApprovedFindings2029.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { fetchContributorPublicationCatalog } from "./contributorPublicationCatalog.js";
import { appendContributorPublicationCatalog } from "../../components/contributor2029/publicContributor2029Model.js";

async function readAll(query) {
  const rows = [];
  const pageSize = 300;
  const parallelPages = 3;
  for (let offset = 0; ; offset += pageSize * parallelPages) {
    const pages = await Promise.all(Array.from({ length: parallelPages }, (_, index) => {
      const start = offset + index * pageSize;
      return query().range(start, start + pageSize - 1);
    }));
    for (const { data, error } of pages) {
      if (error) throw error;
      rows.push(...data);
      if (data.length < pageSize) return rows;
    }
  }
}

async function groupSources(client, slug) {
  const sources = [];
  let before = null;
  for (;;) {
    const { data, error } = await client.rpc(WORLD_GROUP_SOURCE_READER, { p_limit: 40, ...(before ? { p_before: before } : {}) }, { get: true });
    if (error) throw error;
    sources.push(...data.map(groupRowToWorldUpdate).filter((row) => row?.creatorSlug === slug));
    if (data.length < 40) return sources;
    const next = data.at(-1).created_at;
    if (!next || next === before) throw new Error("group_source_cursor");
    before = next;
  }
}

const findingFields = "id,created_at,kind,statement,terms,relates,value,source,source_ref,contributor,status,privacy_scope,meta,engine_verified,engine_detail,promoted_node_id";
const fullscanIds = ["73f034f7-3622-4f84-ae51-3da3ab626c47", "762cb2fb-c54f-4f4a-b5a1-50684d244c64"];

export const WORLD_CORPUS_OPENING_TOPIC = "har-hazeitim-machzoriut";
const openingFindings = [
  "5f58e644-835c-425f-a722-4eb841a283ef", "c8dc9f5a-8449-4bca-ac0f-21bf631699d7", "072140cc-0ca7-4a6d-9b83-0ae7b3e9e2fa",
];
const openingSources = [
  "95371cd2-d212-4341-afd1-995fecf84e88", "30ec9595-ad4e-48e9-8121-3227357bdd18", "d08398bd-2d85-458d-a695-616fb06d6f59",
];

async function exactRows(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function readWorldCorpusReview(identity, section = "opening", message = "", withStages = false) {
  const client = getPublicResearchClient();
  const { id, slug, displayName } = identity;
  const sourceQuery = () => client.from("channel_updates").select("id,text,created_at,contributor_id,image_url,channel,status,expires_at")
    .eq("contributor_id", id).eq("status", "live").order("id");
  const findingsQuery = () => client.from("world_contributor_research_v1").select(findingFields + ",source_contributor_id")
    .eq("source_contributor_id", id).eq("privacy_scope", "public").in("status", ["approved", "canonical", "candidate"]).order("id");
  const topicsQuery = () => client.from("topic_cards_public").select("id,node_id,slug,title,subtitle,approved_at,occurred_at").eq("status", "approved").order("id");
  const readFindings = section === "findings";
  const sourcesOnly = section === "sources";
  const stageRead = withStages && slug === "tzvi-opoc"
    ? fetch("/api/contributor-public-overview?slug=tzvi-opoc&section=source-stages").then(async response => {
      if (!response.ok) throw new Error("source_stages_unavailable");
      return (await response.json()).stages;
    }).catch(() => null) : {};
  const results = await Promise.allSettled(section === "opening" ? [
    exactRows(sourceQuery().in("id", openingSources)),
    [],
    exactRows(findingsQuery().in("id", openingFindings)),
    exactRows(topicsQuery().eq("slug", WORLD_CORPUS_OPENING_TOPIC)),
    [],
    {},
  ] : [
    section === "message" ? exactRows(sourceQuery().eq("id", message))
      : readFindings || sourcesOnly ? readAll(sourceQuery) : [],
    sourcesOnly ? groupSources(client, slug) : [],
    readFindings ? readAll(findingsQuery) : [],
    readFindings ? readAll(topicsQuery) : [],
    readFindings && slug === "tzvi-opoc" ? exactRows(client.from("research_objects").select(findingFields)
      .in("id", fullscanIds).eq("privacy_scope", "public").order("id")) : [],
    section === "publications" ? fetchContributorPublicationCatalog({ id, slug, display_name: displayName }, { client }) : {},
  ]);
  const value = (index) => results[index].value || [];
  const live = value(0).filter((row) => row.contributor_id === id && row.status === "live" && (!row.expires_at || Date.parse(row.expires_at) > Date.now())
    && !worldPreviewMaterialExclusion(row, "source_message"));
  const messageMedia = section === "message" && slug === "tzvi-opoc" ? await fetchCatalogGroupSourceMedia({
    sources: live, contributor: { id, slug }, rpc: client.rpc.bind(client),
  }) : null;
  const sources = new Map(live.map((row) => {
    const ref = `channel_updates:${row.id}`;
    const media = publicStorageMedia(row.image_url);
    return [row.id, { id: row.id, ref, at: row.created_at, body: redactGroupText(stripHtml(row.text || ""), { maxLength: 12000 }),
      href: contributorSourceLocator(ref, { slug }).href, library: true, media: media && !media.rendition ? { kind: media.kind, url: media.href } : messageMedia?.byId[row.id] || null }];
  }));
  for (const row of value(1)) {
    const id = channelUpdateOccurrenceId(row.sourceRef);
    if (!id) continue;
    const source = sources.get(id);
    sources.set(id, { ...source, id, ref: row.sourceRef, at: row.at, body: row.fullText,
      media: row.media || source?.media, group: true });
  }
  const topicKeys = new Map();
  const topics = new Map(value(3).filter((row) => row.slug).map((row) => [row.slug, row]));
  for (const topic of topics.values()) {
    for (const key of [topic.slug, topic.id, topic.node_id].filter(Boolean)) topicKeys.set(key, topic.slug);
  }
  const fullscan = fullscanDisplaySourceRefs(value(4), live, identity);
  const findings = [];
  const seen = new Set();
  for (const row of [...value(2), ...value(4).filter((row) => fullscan[row.id])]) {
    const ref = fullscan[row.id] || row.source_ref;
    const source = sources.get(channelUpdateOccurrenceId(ref));
    if (!source?.library || seen.has(row.id) || worldPreviewMaterialExclusion(row, "research_object")) continue;
    if (row.status === "candidate" && !await publicResearchPresentationEligible(row)) continue;
    const finding = projectPublicResearchFinding(row, { sourceRef: source.ref, sourceHref: source.href });
    if (!finding) continue;
    seen.add(row.id);
    const topicSlugs = new Set();
    const numbers = new Set(Number.isSafeInteger(row.value) ? [row.value] : []);
    if (topicKeys.has(row.promoted_node_id)) topicSlugs.add(topicKeys.get(row.promoted_node_id));
    for (const match of row.meta?.ext?.wa_channel_intake?.tree_matches || []) {
      if (["topic", "number", "entity"].includes(match.type) && topicKeys.has(match.key)) topicSlugs.add(topicKeys.get(match.key));
      if (match.type === "number" && /^\d{1,12}$/.test(match.key)) numbers.add(Number(match.key));
    }
    findings.push({ ...finding, source, topicSlugs: [...topicSlugs], numbers: [...numbers],
      engine: row.engine_verified === true, verifiedAuthor: finding.contributor === displayName });
  }
  const stages = await stageRead;
  for (const source of sources.values()) source.intakeStage = stages?.[source.id];
  const publications = results[5].value || {};
  return { topics, findings: findings.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    sources: [...sources.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
    publications: appendContributorPublicationCatalog({ items: [], canonicalHref: identity.href }, publications, identity).items,
    partial: stages === null || results.some((result) => result.status === "rejected") || Object.values(publications).some((entry) => !entry.complete) };
}
