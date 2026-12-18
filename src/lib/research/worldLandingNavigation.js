import { stripHtml } from "../format.js";
import { RESEARCH_PUBLIC_VISIBLE_STATUSES } from "./researchObjectPresentation.js";
import { worldExactSourceHref } from "./worldExactSource2029.js";
import { publicPostHref } from "../publicPostUrls.js";
import { numberPageHref } from "./numberPageAddress.js";

export const WORLD_LANDING_VIEW = Object.freeze({
  START: "start",
  LIVE: "live",
  CONNECTIONS: "connections",
  SOURCES: "sources",
  EXPLORE: "explore",
  JOURNEY: "journey",
  FINDING: "finding",
  FINDINGS: "findings",
  REALITY_MAP: "reality-map",
  ADMIN: "admin",
});

export const WORLD_KNOWLEDGE_KIND = Object.freeze({
  NUMBERS: "numbers",
  LANGUAGES: "languages",
  CIPHERS: "ciphers",
  MEDIA: "media",
  TIME: "time",
  BOOKS: "books",
  SPATIAL: "spatial",
});

const VALID_VIEWS = new Set(Object.values(WORLD_LANDING_VIEW));
const VALID_KINDS = new Set(Object.values(WORLD_KNOWLEDGE_KIND));

function clean(value) {
  return String(value || "").trim();
}

function decodeFragmentValue(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

export function resolveWorldFindingId({ search = "", hash = "" } = {}) {
  const queryId = clean(new URLSearchParams(search).get("finding"));
  if (queryId) return queryId;
  const anchor = clean(hash).replace(/^#/, "");
  return anchor.startsWith("finding-")
    ? clean(decodeFragmentValue(anchor.slice("finding-".length)))
    : "";
}

export function resolveWorldLandingView({ search = "", hash = "" } = {}) {
  const params = new URLSearchParams(search);
  const findingId = resolveWorldFindingId({ search, hash });
  if (findingId) {
    return params.get("admin") === "1"
      ? WORLD_LANDING_VIEW.ADMIN
      : WORLD_LANDING_VIEW.FINDING;
  }
  const requested = clean(params.get("view"));
  if (VALID_VIEWS.has(requested)) return requested;

  if (params.get("source") || params.get("subjectSource")) return WORLD_LANDING_VIEW.SOURCES;

  const anchor = clean(hash).replace(/^#/, "");
  if (!anchor) return WORLD_LANDING_VIEW.START;
  if (anchor === "world-all-research") return WORLD_LANDING_VIEW.ADMIN;
  if (anchor === "world-journey-entry" || anchor.startsWith("world-journey")) return WORLD_LANDING_VIEW.JOURNEY;
  if (anchor === "world-source-homes" || anchor === "world-contributor-material" || anchor.startsWith("world-corpus-")) {
    return WORLD_LANDING_VIEW.SOURCES;
  }
  if (anchor === "world-all-convergences" || anchor === "world-connections" || anchor.startsWith("world-discovery-")
    || anchor.startsWith("world-direction-") || anchor.startsWith("world-source-")) {
    return WORLD_LANDING_VIEW.CONNECTIONS;
  }
  if (anchor === "world-sources" || anchor.startsWith("group-source-")) return WORLD_LANDING_VIEW.LIVE;
  return WORLD_LANDING_VIEW.START;
}

export function resolveWorldKnowledgeKind(search = "") {
  const requested = clean(new URLSearchParams(search).get("kind"));
  return VALID_KINDS.has(requested) ? requested : WORLD_KNOWLEDGE_KIND.NUMBERS;
}

export function worldLandingViewLocation(view, currentSearch = "", { kind = null } = {}) {
  const safeView = VALID_VIEWS.has(view) ? view : WORLD_LANDING_VIEW.START;
  const params = new URLSearchParams(currentSearch);
  params.delete("focus");
  params.delete("studyTop");
  params.delete("study");
  if (safeView !== WORLD_LANDING_VIEW.SOURCES) {
    params.delete("source");
    params.delete("subjectSource");
    params.delete("sourceRef");
    params.delete("passage");
    for (const field of ["browse", "group", "message", "shown", "text", "stage", "status", "engine", "mediaKind", "catalog"]) params.delete(field);
  }
  if (![WORLD_LANDING_VIEW.ADMIN, WORLD_LANDING_VIEW.FINDING].includes(safeView)) params.delete("finding");
  if (safeView === WORLD_LANDING_VIEW.FINDING) params.delete("admin");
  if (safeView !== WORLD_LANDING_VIEW.CONNECTIONS) { params.delete("topicQuery"); params.delete("topicCreator"); }
  if (safeView !== WORLD_LANDING_VIEW.FINDINGS) { params.delete("findingQuery"); params.delete("findingTier"); }
  if (safeView !== WORLD_LANDING_VIEW.REALITY_MAP) params.delete("selected");
  if (safeView === WORLD_LANDING_VIEW.ADMIN && params.get("finding")) params.set("admin", "1");
  if (safeView === WORLD_LANDING_VIEW.EXPLORE) {
    const safeKind = VALID_KINDS.has(kind) ? kind : resolveWorldKnowledgeKind(currentSearch);
    if (safeKind === WORLD_KNOWLEDGE_KIND.NUMBERS) params.delete("kind");
    else params.set("kind", safeKind);
  } else params.delete("kind");
  if ([WORLD_LANDING_VIEW.START, WORLD_LANDING_VIEW.FINDING].includes(safeView)) params.delete("view");
  else params.set("view", safeView);
  const query = params.toString();
  return `/world${query ? `?${query}` : ""}`;
}

// Identity only. Each destination re-admits its own record. Never route by
// prominence rank, display label of a post, or the current number as fallback.
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function worldNodeLocation(id) {
  return uuid.test(id) ? "/world?focus=context&node=" + id : null;
}

export function worldItemTarget(item, data) {
  const rows = data?.research?.rows || [];
  const identity = item?.identity?.sourceIdentity;
  const ref = item?.sourceRef || item?.source?.sourceRef || "";
  const researchId = identity?.researchObjectId || String(item?.id || "").match(/^research:(.+)$/)?.[1];
  if (uuid.test(researchId)) return { finding: researchId };
  const cardId = identity?.owner === "topic_cards" ? identity.id : String(item?.id || "").match(/^topic:(.+)$/)?.[1];
  if (cardId) {
    const slug = data?.topics?.rows?.find(row => row.id === cardId)?.slug;
    if (slug) return { href: "/topic/" + encodeURIComponent(slug) };
  }
  const edge = item?.projection?.relations?.[0] || item?.relation || data?.graph?.relations
    ?.find(row => "graph:" + row.id === item?.id)?.projection?.relations?.[0];
  if (edge) {
    const root = data?.identity?.nodeId;
    const node = root === edge.fromNodeId ? edge.to : root === edge.toNodeId ? edge.from : null;
    if (!root || !node?.id) return null;
    if (node.type === "number" && /^\d+$/.test(node.label)) return { number: node.label };
    if (node.type === "post" && node.href?.startsWith("/post/")) return { post: node.href.substring(6), edge };
    if (["image", "media"].includes(node.type)) {
      const media = data.media?.items?.find(row => row.nodeId === node.id);
      if (media) return { media };
    }
    if (node.type === "convergence") {
      const topic = data.topics?.rows?.find(t => t.node_id === node.id);
      if (topic?.slug) return { href: "/topic/" + encodeURIComponent(topic.slug) };
    }
    return { node, edge };
  }
  if (item?.galleryImageId) return { media: item };
  const source = data?.sources?.find(row => ref && row.ref === ref);
  if (source?.type === "verse" && source.text) return { verse: source };
  if (ref) {
    const row = rows.find(r => r.source_ref === ref);
    return { ref, findingId: row?.id };
  }
  return null;
}

export async function resolveWorldItem(item, data, { admin = false } = {}) {
  const target = worldItemTarget(item, data);
  if (!target) return null;
  if (target.href) return target;
  if (target.finding) {
    if (admin && data?.research?.rows?.some(row => row.id === target.finding && row.source_ref?.startsWith("channel_updates:"))) {
      return { href: worldStudyHref(target.finding) };
    }
    const { fetchWorldPublicFindingById } = await import("./worldPublicFindingReader.js");
    const finding = await fetchWorldPublicFindingById(target.finding);
    if (finding) return { href: "/world?finding=" + target.finding };
    const row = data?.research?.rows?.find(r => r.id === target.finding);
    if (admin && row) return { href: worldStudyHref(row.id) };
    return null;
  }
  if (target.number) {
    return { href: numberPageHref(target.number) };
  }
  if (target.media) {
    const { gallerySourceHref2029 } = await import("./topicSourceContext.js");
    const href = gallerySourceHref2029(Number(target.media.legacyPlacement?.wpGalleryId), target.media.galleryImageId);
    return href ? { href } : { media: target.media };
  }
  if (target.verse) return { title: target.verse.ref, text: target.verse.text, note: "רגיל · " + target.verse.value };
  if (target.ref) {
    const { readWorldExactSources } = await import("./worldExactSourceReader2029.js");
    const ref = target.ref.split("#")[0];
    if (ref !== target.ref && target.findingId) return resolveWorldItem({ id: "research:" + target.findingId }, data, { admin });
    const match = (await readWorldExactSources([ref])).get(ref);
    if (match?.state === "ready") return { href: match.source.destination || worldExactSourceHref(ref) };
    return null;
  }
  if (target.post) {
    const { fetchPublicWorldPostSource } = await import("./entityHubProjection.js");
    const { getPublicResearchClient } = await import("./researchViewMode.js");
    const row = await fetchPublicWorldPostSource({ postSlug: target.post, client: getPublicResearchClient(), includeContent: false });
    if (row) return { href: publicPostHref(row) };
  }
  if (target.node && ["entity","event","year","word","foreign_word","language_bridge","phrase","convergence","theme","concept","number"].includes(target.node.type)) {
    return { href: worldNodeLocation(target.node.id) };
  }
  // The edge itself is the authorized record when its endpoint has no public
  // reader. Do not infer URLs, fetch privileged metadata or use an admin path.
  if (target.edge) {
    const { from, to, relationType, id } = target.edge;
    const label = node => node?.type === "system" && !admin ? "מדד מערכת" : node?.label;
    const relation = relationType === "demand_signal" ? "ביקוש מתועד" : relationType;
    return { title: "רשומת הקשר", text: [label(from), relation, label(to)].join(" · "), note: "קשר מתועד בגרף · " + id };
  }
  return null;
}

// Keep the public list and the exact finding reader on the same admission
// rules. A missing source is a gap, not an invitation to render the raw row.
export async function worldResearchAccess(rows, client) {
  const { publicResearchPresentationEligible, researchRowDisplayPolicyOk } = await import("./worldZviApprovedFindings2029.js");
  const { worldPreviewMaterialExclusion } = await import("./worldPreviewMaterialScope.js");
  const { fullscanOccurrenceForResearchId } = await import("./tzviFullscanSourceProjection.js");
  const ref = row => (fullscanOccurrenceForResearchId(row.id) || row.source_ref || "").split("#")[0];
  const ids = [...new Set(rows.map(ref).filter(r => r.startsWith("channel_updates:"))
    .map(r => r.split(":")[1]).filter(id => uuid.test(id)))];
  const channels = new Map();
  for (let i = 0; i < ids.length; i += 80) {
    const { data, error } = await client.from("channel_updates").select("id,channel")
      .eq("status", "live").in("id", ids.slice(i, i + 80));
    if (error) throw error;
    for (const row of data) channels.set("channel_updates:" + row.id, row.channel);
  }
  const gaps = new Map();
  for (const row of rows) {
    const key = ref(row);
    if (row.privacy_scope !== "public" || !RESEARCH_PUBLIC_VISIBLE_STATUSES.includes(row.status)
        || !researchRowDisplayPolicyOk(row) || worldPreviewMaterialExclusion(row, "research_object")
        || row.meta?.ext?.personal_scope?.scope === "person_only") gaps.set(row.id, "תצוגה מוגבלת לפי הרשאה");
    else if (row.status === "candidate" && !await publicResearchPresentationEligible(row)) gaps.set(row.id, "מועמד בבדיקת תצוגה");
    else if (key.startsWith("channel_updates:") && !channels.has(key)) gaps.set(row.id, "המקור אינו זמין בקריאה ציבורית");
    else if (channels.get(key) === "or-geula") gaps.set(row.id, "המקור מחוץ לתחום העולם");
  }
  return gaps;
}

// Only compare a known regular value. Keep the source spelling and its
// paragraph marks, including a final stand-alone פ or ס in Tanakh rows.
export function worldRegularTrace(text, recorded, calcGem) {
  if (typeof text !== "string" || !/[א-ת]/u.test(text)) return null;
  const value = calcGem(text);
  const terms = text.trim().split(/[\s־+]+/u).filter(Boolean);
  const words = (terms.length === 1 ? [...terms[0]] : terms)
    .map(phrase => ({ phrase, value: calcGem(phrase) })).filter(part => part.value > 0);
  const expected = Number.isSafeInteger(recorded) ? recorded : null;
  return { words, value, expected, match: expected == null ? null : expected === value };
}

export function worldActionLabel(target) {
  if (target?.verse) return "לקריאה בפרק";
  if (target?.finding) return "לממצא ולראיות";
  if (target?.media) return "לתמונה בגלריה";
  if (target?.number) return "למספר " + target.number;
  if (target?.post) return "לקריאת הפוסט";
  if (target?.href?.startsWith("/topic/")) return "לחקירת הנושא";
  if (target?.ref) {
    if (target.ref.includes("#") && target.findingId) return "לממצא במקור";
    if (target.ref.startsWith("channel_updates:")) return "להודעת המקור";
    if (target.ref.startsWith("posts:")) return "לפוסט המקורי";
    if (target.ref.startsWith("gallery_images:")) return "לתמונת המקור";
  }
  if (target?.node) return ({ event: "לקשרי האירוע", entity: "לקשרי הישות",
    convergence: "לפרטי ההתכנסות", phrase: "לקשרי הביטוי", word: "לקשרי המילה",
    year: "לקשרי השנה", theme: "לקשרי הנושא", concept: "לקשרי המושג" })[target.node.type] || "לרשומת הקשר";
  return "לפרטי המקור";
}

export function worldVerseLocation(identity) {
  if (!identity?.verseIdentity) return null;
  return "/world?" + new URLSearchParams({ view: "access", family: "verse",
    book: identity.corpusBookIndex, chapter: identity.chapter, verse: identity.verse });
}

// Quote only literal, contiguous text from the public reader. If the wording
// isn't there, label the opening as such, not as evidence for the statement.
export function worldSourceExcerpt(text, expression) {
  if (!text) return null;
  const at = typeof expression === "string" && expression ? text.indexOf(expression) : -1;
  const start = Math.max(0, at - 28);
  const end = Math.max(start + 94, at >= 0 ? at + expression.length : 0);
  return { exact: at >= 0, quote: (start ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "") };
}

// A link names only the row. The signed-in reader must fetch the row and
// derive its occurrence again. A URL or a history entry grants no access.
export function worldStudyHref(id) {
  return uuid.test(id) ? "/world?admin=1&study=1&finding=" + id : null;
}

export function studyVerseIdentity(text, verseIdentity, calcGem, hebrewNumeral) {
  const match = /^([א-ת ]+?)\s+([0-9א-ת׳״'"]+)\s*[:,]\s*([0-9א-ת׳״'"]+)$/u.exec(text);
  if (!match) return null;
  function ordinal(token) {
    if (/^\d+$/.test(token)) return Number(token);
    const plain = s => s.replace(/[׳״'"]/gu, "");
    const n = calcGem(token);
    return n && plain(hebrewNumeral(n)) === plain(token) ? n : null;
  }
  return verseIdentity({ book: match[1] === "תהילים" ? "תהלים" : match[1],
    chapter: ordinal(match[2]), verse: ordinal(match[3]) });
}

// Only explicit arithmetic, a single saved term, or the literal wording of
// a referenced verse. Never enumerate methods looking for the claimed value.
export function studyCalculation(row, { calcGem, replay, terms, recorded }) {
  const text = [row.statement, row.evidence].find(s => typeof s === "string" &&
    /^\s*\d+(?:\s*\+\s*\d+)+\s*=\s*\d+\s*$/.test(s));
  const arithmetic = text && replay(text);
  if (arithmetic?.operandChecks && Number.isSafeInteger(arithmetic.replayComputed)
      && arithmetic.operandChecks.every(o => Number.isSafeInteger(o.replayComputed))) {
    const operands = arithmetic.operandChecks.map(o => o.replayComputed);
    const doubled = operands.length === 2 && operands[0] === operands[1];
    const term = terms.length === 1 && terms[0];
    const expression = doubled && term && /^[א-ת\s"׳״'-]+$/u.test(term) && calcGem(term) === operands[0]
      ? term + "+" + term : null;
    return { arithmetic, operands, doubled, expression, method: expression ? "ragil" : null,
      value: arithmetic.replayComputed, matches: arithmetic.state === "arithmetic_match" && (row.value == null || row.value === arithmetic.replayComputed) };
  }
  if (recorded) return { ...recorded, matches: true, recorded: true };
  const sum = terms.length > 1 && terms.every(t => /^[א-ת\s׳״"'-]+$/u.test(t)) &&
    [row.evidence, row.statement].some(s => typeof s === "string" && s.split("=")[0].replace(/\s/g,"") === terms.join("+").replace(/\s/g,"") && s.includes("="));
  const expression = sum ? terms.join("+") : terms.length === 1 && terms[0];
  if (!expression || !/[א-ת]/u.test(expression) || /[\d=×*/]/u.test(expression) || row.kind !== "fact") return null;
  const value = calcGem(expression);
  return { expression, method:"ragil", value, matches: row.value == null ? null : value === row.value };
}

export async function readWorldStudyRows({ client, id, expectedRef, signal, occurrence, excluded }) {
  if (!worldStudyHref(id)) throw Error("invalid_finding");
  const fields = "id,created_at,source_ref,source,contributor,kind,terms,relates,statement,evidence,value,status,privacy_scope,promoted_node_id,parent_id,meta,engine_verified,engine_detail";
  const load = async q => {
    const { data, error } = await q.abortSignal(signal);
    if (error || !Array.isArray(data)) throw Error("study_unavailable");
    return data;
  };
  const [row] = await load(client.from("research_objects").select(fields).eq("id", id));
  if (!row || row.id !== id || excluded(row,"research_object")
      || (expectedRef !== undefined && row.source_ref !== expectedRef)) throw Error("study_unavailable");
  const ref = row.source_ref?.split("#")[0];
  const sourceId = ref?.split(":")[1];
  if (!uuid.test(sourceId) || ref !== "channel_updates:" + sourceId) return { row, rows:[row], source:null };
  const source = await occurrence(client,sourceId);
  if (!source || source.id !== sourceId || excluded(source,"source_message")) throw Error("study_unavailable");
  const rows = new Map();
  for (let start = 0; ; start += 100) {
    const page = await load(client.from("research_objects").select(fields)
      .or("source_ref.eq." + ref + ",source_ref.like." + ref + "#*")
      .order("created_at").order("id").range(start,start + 99));
    for (const member of page) {
      if (member.source_ref?.split("#")[0] === ref && !excluded(member,"research_object")) rows.set(member.id,member);
    }
    if (page.length < 100) break;
    if (signal.aborted) throw Error("canceled");
  }
  if (rows.get(id)?.source_ref !== row.source_ref) throw Error("study_changed");
  return { row: rows.get(id), rows:[...rows.values()], source };
}

export const cleanTitle = text => stripHtml(String(text || "")).replace(/&quot;/g, '"').replace(/&#8211;/g, "–").trim();

// Only opaque identifiers and numbers can travel with a restricted list.
// A private message or search phrase must never appear in a return URL.
export function worldReviewFilter(family, raw) {
  const q = String(raw ?? "").trim();
  if (!q) return { type:"all", value:"" };
  if (uuid.test(q)) return { type:"id", value:q.toLowerCase() };
  if (family !== "raw") {
    if (q.startsWith("channel_updates:") && uuid.test(q.slice(16))) return { type:"source", value:q.toLowerCase() };
    if (/^\d+$/.test(q) && Number.isSafeInteger(Number(q))) return { type:"number", value:String(Number(q)) };
  }
  return null;
}

export function worldAccessLocation(family, page = 0, q = "") {
  return "/world?" + new URLSearchParams({ view:"access", family, page:String(page), q });
}

export function worldAccessWindow(page, size) {
  const from = page * size;
  if (!Number.isSafeInteger(page) || page < 0 || !Number.isSafeInteger(size) || size < 1 ||
      !Number.isSafeInteger(from + size - 1)) throw Error("invalid_page");
  return [from, from + size - 1];
}

// Retry a transient read once. Never retry a refusal, a failed proof or a canceled navigation.
export async function readWorldPageWithRetry(read, signal, pause = 350) {
  signal?.throwIfAborted();
  try { return await read(); }
  catch (error) {
    const status = error?.status;
    if (![0, 502, 503, 504, 500, 408].includes(status) || error?.name === "AbortError") throw error;
    signal?.throwIfAborted();
    await new Promise(resolve => setTimeout(resolve, pause));
    signal?.throwIfAborted();
    return read();
  }
}

export function worldReadableSource(ref) {
  return Boolean(worldExactSourceHref(ref) || /^posts:[1-9]\d*$/.test(ref) ||
    (ref?.startsWith("gallery_images:") && uuid.test(ref.slice("gallery_images:".length))));
}

export function worldSourceDestination(ref, source) {
  if (!worldReadableSource(ref) || source?.ref !== ref) return null;
  if (worldExactSourceHref(ref)) return worldExactSourceHref(ref);
  const href = source.destination;
  if (!/^(posts|gallery_images):/.test(ref) || typeof href !== "string" || !href.startsWith("/") || /[\u0000-\u001f]/.test(href) ||
      href.startsWith("//") || href.includes("\\")) return null;
  return href;
}
