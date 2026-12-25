import { topicConvergenceContentSections } from "./topicConvergence.js";
import { canonicalResearchPublicLabel } from "../presentation/canonicalPresentation.js";
import { normalizeWorldNumber } from "./worldContextualProminence.js";
import { publicSurfaceFindingsFromConnections } from "./post2029ExperienceProjection.js";

const clean = (value) => value == null ? "" : String(value).trim();
const CONVERGENCE = canonicalResearchPublicLabel("convergence");

function topicSourceFact(finding) {
  return (finding?.evidence?.facts || []).find((fact) => fact?.type === "topic-card-source") || null;
}

function firstText(items = []) {
  const item = (Array.isArray(items) ? items : []).find((row) => clean(row?.text || row?.title || row?.phrase));
  return clean(item?.text || item?.title || item?.phrase) || null;
}

function shorten(value, max = 160) {
  const text = clean(value).replace(/\s+/g, " ");
  if (!text) return null;
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const at = cut.lastIndexOf(" ");
  return `${cut.slice(0, at > max * 0.6 ? at : max).trim()}…`;
}

function meaningfulDescription(source, content, title) {
  const s = content?.sections || {};
  const phraseSummary = (s.phrases || []).slice(0, 5).map((row) => clean(row?.text)).filter(Boolean).join(" · ");
  return shorten(
    source?.subtitle
    || firstText(s.hint)
    || firstText(s.headline)
    || firstText(s.bullets)
    || phraseSummary
    || title,
  );
}

function cleanAttribution(content, source) {
  const values = [
    clean(source?.created_by),
    ...(content?.attribution || []).map((row) => clean(row?.text)),
  ].filter(Boolean);
  return [...new Set(values)];
}

/** השם בלי המספר שכבר עומד לידו במדליון. השם השמור אינו משתנה. */
export const topicDisplayTitle2029 = (title, heroNumber) => (heroNumber == null ? title
  : title.replace(new RegExp(`^\\s*${heroNumber}\\s*[—–-]\\s*`), "").trim() || title);

export function buildTopic2029Projection(finding, { sourceContext = null } = {}) {
  if (!finding || finding.kind !== "convergence" || !clean(finding?.subject?.key)) return null;

  const source = topicSourceFact(finding);
  const content = topicConvergenceContentSections(finding);
  const sections = content?.sections || {};
  const anchors = (finding?.projection?.anchors || [])
    .filter((row) => row?.type === "number" && Number.isFinite(Number(row.value)))
    .map((row) => Number(row.value));

  const title = clean(finding?.subject?.label) || CONVERGENCE;
  const slug = clean(source?.slug || finding?.subject?.key);
  const withheld = Boolean(content?.flags?.doNotPublish || finding?.access?.reason === "source-flag:_do_not_publish");
  const links = !withheld && sourceContext?.topicSlug === slug && sourceContext?.access?.scope === "public" && sourceContext?.access?.available !== false
    ? sourceContext?.links : null;
  const mergeLinks = (stored, added) => [...(stored || []), ...(added || []).filter((row) =>
    !(stored || []).some((existing) => existing.slug === row.slug))];
  const description = meaningfulDescription(source, content, title);
  const highlightNumbers = Array.isArray(source?.highlight_numbers)
    ? source.highlight_numbers.map(Number).filter(Number.isFinite)
    : [];

  const heroNumber = highlightNumbers[0] ?? anchors[0] ?? null;
  const displayTitle = topicDisplayTitle2029(title, heroNumber);

  return {
    id: clean(finding.id) || null,
    slug,
    title,
    displayTitle,
    heroNumber,
    description,
    canonicalPath: slug ? `/topic/${encodeURIComponent(slug)}` : null,
    sourceRef: clean(finding?.source?.sourceRef) || null,
    entityRef: clean(finding?.identity?.entityRef) || null,
    numbers: [...new Set(anchors)],
    highlightNumbers: [...new Set(highlightNumbers)],
    createdBy: clean(source?.created_by || content?.createdBy) || null,
    attribution: cleanAttribution(content, source),
    createdAt: source?.created_at || null,
    approvedAt: source?.approved_at || null,
    occurredAt: source?.occurred_at || null,
    quality: normalizeWorldNumber(source?.quality),
    meterScore: normalizeWorldNumber(source?.meter_score),
    imageIds: Array.isArray(source?.image_ids) ? source.image_ids.map(String) : [],
    searchTerms: Array.isArray(source?.search_terms) ? source.search_terms.map(String) : [],
    withheld,
    content,
    sections,
    relatedConvergences: mergeLinks(sections.convergenceRefs, links?.topics),
    relatedPosts: mergeLinks(sections.posts, links?.posts),
    // Only links re-admitted by the existing public source reader enter the
    // sidecar. Authored references in sections are not assumed to be readable.
    publicConnections: publicSurfaceFindingsFromConnections([
      ...(links?.topics || []).map(row => ({...row,id:`topic:${row.id || row.slug}`,label:row.title || "נושא מקושר",kind:"topic"})),
      ...(links?.posts || []).map(row => ({...row,id:`post:${row.id || row.slug}`,label:row.title || "פוסט המקור",kind:"post"})),
    ]),
    phrases: Array.isArray(sections.phrases) ? sections.phrases : [],
    numericClaims: Array.isArray(sections.numericClaims) ? sections.numericClaims : [],
    authoredRows: Array.isArray(sections.rows) ? sections.rows : [],
    authoredConnections: Array.isArray(sections.connections) ? sections.connections : [],
    caveats: Array.isArray(sections.caveat) ? sections.caveat : [],
    hints: Array.isArray(sections.hint) ? sections.hint : [],
    authoredFactsCount: Number(content?.counts?.supported || 0),
    verificationState: finding?.verification?.verification_state || null,
    stage: finding?.stage || null,
    governanceStatus: finding?.status || null,
    publicLabel: CONVERGENCE,
  };
}

export function topic2029SearchAudit(projection) {
  if (!projection) return null;
  return {
    canonicalIdentity: Boolean(projection.slug && projection.canonicalPath),
    titleLength: clean(projection.title).length,
    descriptionLength: clean(projection.description).length,
    numberCount: projection.numbers.length,
    authoredFactsCount: projection.authoredFactsCount,
    phraseCount: projection.phrases.length,
    sourceAttributionCount: projection.attribution.length,
    imageCount: projection.imageIds.length,
    withheld: projection.withheld,
    note: "Audit signals only; this helper does not decide indexability.",
  };
}
