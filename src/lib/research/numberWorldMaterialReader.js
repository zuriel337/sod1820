import { fetchWorldPublicFindingsPage } from "./worldPublicFindingReader.js";
import { getPublicResearchClient } from "./researchViewMode.js";
import { fetchWorldPublicPeopleIndex } from "./worldPublicPeopleIndex.js";
import { fetchPublicWorldMediaPage, readPublicTopicCardsForNumber } from "./entityHubProjection.js";
import { gallerySourceHref2029 } from "./topicSourceContext.js";
import { worldExactSourceHref } from "./worldExactSource2029.js";

const distinct = (rows) => [...new Map(rows.map((row) => [row.id, row])).values()];

async function readFindings(client, value) {
  const rows = [];
  let cursor = null;
  let needingReview = false;
  let unavailable = false;
  const gaps = { policy: 0, unsupportedSourceRefs: 0, unavailableSourceRows: 0 };
  do {
    const page = await fetchWorldPublicFindingsPage({ client, value, cursor, pageSize: 50, numberMaterial: true });
    rows.push(...page.rows);
    cursor = page.nextCursor;
    needingReview ||= page.omittedForReview;
    unavailable ||= page.omittedUnavailable;
    for (const key of Object.keys(gaps)) gaps[key] += page.gaps?.[key] || 0;
  } while (cursor);
  return { rows: distinct(rows), needingReview, unavailable, gaps };
}

async function readMedia(client, value) {
  const entries = [];
  if (value > 2147483647) return entries;
  for (let offset = 0; ; offset += 24) {
    const page = await fetchPublicWorldMediaPage({ client, number: value, limit: 24, offset });
    if (!page.access.available) throw new Error("number_public_media_not_readable");
    for (const item of page.items) {
      const href = gallerySourceHref2029(item.legacyPlacement.wpGalleryId, item.galleryImageId);
      if (href) entries.push({ id: `gallery_images:${item.galleryImageId}`, title: item.label, href,
        createdAt: item.occurredAt || item.createdAt, dateLabel: item.occurredAt ? "אירוע" : "נוסף" });
    }
    if (!page.hasMore) return entries;
  }
}

async function readTopics(client, value) {
  const cards = await readPublicTopicCardsForNumber(client, value);
  const ids = [...new Set(cards.map((row) => row.node_id).filter(Boolean))];
  const convergenceIds = new Set();
  for (let offset = 0; offset < ids.length; offset += 80) {
    const { data, error } = await client.from("nodes").select("id").eq("type", "convergence")
      .in("id", ids.slice(offset, offset + 80));
    if (error) throw error;
    for (const row of data) convergenceIds.add(row.id);
  }
  return cards.map((row) => ({ id: row.id, title: row.title, href: `/topic/${encodeURIComponent(row.slug)}`,
    createdAt: row.approved_at, dateLabel: "אושר לפרסום",
    convergence: convergenceIds.has(row.node_id), contributorId: row.created_by }));
}

function combine(findings, media, topics, publicPeople) {
  const peopleById = new Map(publicPeople.map((person) => [person.id, person]));
  const slugFor = (id) => peopleById.get(id)?.slug || null;
  const sourceRows = findings.flatMap((row) => {
    const href = worldExactSourceHref(row.sourceRef) || (row.sourceRoutePrecision === "exact_gallery_occurrence" ? row.sourceHref : null);
    return href ? [{ id: row.sourceRef, title: row.title, href, researcher: slugFor(row.sourceContributorId),
      createdAt: row.sourceCreatedAt, dateLabel: "נרשם" }] : [];
  });
  const sourceById = new Map(sourceRows.map((row) => [row.id, row]));
  const findingRows = findings.map((row) => ({ ...row, researcher: slugFor(row.sourceContributorId),
    sourceHref: sourceById.get(row.sourceRef)?.href || row.sourceHref }));
  const sourceMedia = findings.flatMap((row) => {
    const source = sourceById.get(row.sourceRef);
    return source && (row.sourceHasMedia || row.sourceRoutePrecision === "exact_gallery_occurrence") ? [source] : [];
  });
  const topicRows = topics.map((row) => ({ ...row, researcher: slugFor(row.contributorId) }));
  const peopleSlugs = new Set([...findingRows, ...topicRows].map((row) => row.researcher).filter(Boolean));
  return {
    people: publicPeople.filter((person) => peopleSlugs.has(person.slug)),
    findings: findingRows,
    topics: topicRows.filter((row) => row.convergence),
    ordinaryTopics: topicRows.filter((row) => !row.convergence),
    media: distinct([...sourceMedia, ...media]),
    sources: distinct(sourceRows),
    imprecisePosts: distinct(findings.filter((row) => row.sourceRoutePrecision === "post_only_with_stored_source_locator")
      .map((row) => ({ id: row.sourceRef, href: row.sourceHref, title: row.title, researcher: slugFor(row.sourceContributorId) }))),
  };
}

async function load(value, client) {
  const keys = ["findings", "media", "topics", "people"];
  const results = await Promise.allSettled([
    readFindings(client, value), readMedia(client, value), readTopics(client, value), fetchWorldPublicPeopleIndex({ client }),
  ]);
  const [findings, media, topics, people] = results.map((result) => result.value);
  const failures = keys.filter((_, index) => results[index].status === "rejected");
  return {
    ...combine(findings?.rows || [], media || [], topics || [], people?.people || []),
    failures,
    needingReview: findings?.needingReview === true,
    unavailable: findings?.unavailable === true,
    gaps: findings?.gaps,
  };
}

// Reuse a just-read number on a transition from its page into World. A
// different number or a reload goes through the same anonymous readers again.
let recent;
export function readNumberWorldMaterial(value, { client = getPublicResearchClient(), refresh = false } = {}) {
  if (!Number.isSafeInteger(value) || value < 0) return Promise.reject(new Error("invalid_world_number"));
  if (!refresh && recent?.value === value && recent.client === client && Date.now() - recent.at < 15000) return recent.promise;
  const promise = load(value, client);
  recent = { value, client, at: Date.now(), promise };
  return promise;
}
