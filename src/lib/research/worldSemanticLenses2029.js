// Transient WorldStudy projections. Topic approval is permission to read the
// card, never verification of a method or an assertion of independence.
import { worldStudyHref, worldNodeLocation } from "./worldLandingNavigation.js";
import { canonicalTopicSlug } from "./topicCanonicalSlugAliases.js";
import { channelUpdateOccurrenceId } from "./worldContributorSourceLocator.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { publicCreditName } from "../publicIdentity.js";

// Public references from the reviewed Life Tree map. Names, activity and
// permissions are resolved from nodes on each read, never from the query string.
const dependentStation = "6b4941a5-cf48-4fd9-a703-373e3b63988f";
const stations = new Set([
  "1c4f3c3b-e63a-44cd-a04c-6295f1e83450",
  "84e8f7c8-dbd6-499d-9b36-a7926de756eb",
  "a1b704a0-2ae0-4def-a7a8-b02d419084ef",
  "dc535a71-3a25-430b-8f61-ba19c8614a92",
  "0663c50e-b715-434e-ac50-cc661adf8d2d",
  "94c52b66-7ab5-4198-8d13-c6b563a960f7",
  "8a6424ac-8074-4396-8433-d96cd03c619c",
  "085b278e-e7f0-44fa-8ffb-bb41b8e2976c",
  "1f460625-e517-4edf-99f6-b942768d7f22",
  "dfb2f3b1-28d1-4307-a3d3-21df2c52910f",
  dependentStation,
]);

const words = value => [...new Set((value || []).filter(p => typeof p === "string" && /[א-ת]/u.test(p)))];
const parts = row => words([...(row.terms || []), ...(row.relates || [])]);
const visible = row => worldStudyHref(row?.id) && !worldPreviewMaterialExclusion(row,"research_object") &&
  row.meta?.ext?.personal_scope?.scope !== "person_only" && !row.meta?.ext?.revision?.superseded_by;
const printable = text => String(text || "").replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/gu,"").replace(/\s+/gu," ");
export function witnessed(text, phrase) {
  const body = printable(text), term = printable(phrase);
  if (!term || !/[א-ת]/u.test(term)) return false;
  const letter = c => /[\p{L}\p{N}]/u.test(c || "");
  for (let i=body.indexOf(term); i>=0; i=body.indexOf(term,i+1)) {
    if (!letter(body[i-1]) && !letter(body[i+term.length])) return true;
  }
  return false;
}

export function topicLens(card, content) {
  if (card?.status !== "approved" || !card.id || !card.slug || !card.title ||
      content.flags.doNotPublish || content.flags.researchDraft) return null;
  const phrases = content.facts.filter(f=>f.type === "authored-phrase").map(f=>f.text);
  const title = (card.search_terms || []).filter(p => witnessed(card.title,p) &&
    (p.includes(" ") || printable(card.title).replace(/^[^א-ת]+/u,"") === p));
  return { id:card.id, title:card.title, href:"/topic/"+encodeURIComponent(canonicalTopicSlug(card.slug)),
    terms:words([...phrases,...title]), posts:content.facts.filter(f=>f.type === "authored-post-ref").map(f=>f.postId).filter(Number.isSafeInteger) };
}

function origin(row) {
  const id = channelUpdateOccurrenceId(row.source_ref);
  return id && row.source_ref.split("#")[0] === "channel_updates:"+id ? id : null;
}

export function studyLenses(row, source, topics, entities) {
  if (!visible(row)) return [];
  const terms = parts(row);
  const message = origin(row) && origin(row) === source?.id && !worldPreviewMaterialExclusion(source,"source_message") ? source.text : null;
  const evidence = term => {
    const inSource = witnessed(message,term);
    const line = inSource && message.split(/\r?\n/u).find(s=>witnessed(s,term));
    return {term,inSource,line:line && line.length <= 260 ? line.trim() : null};
  };
  const links = [];
  for (const card of topics) {
    if (!card) continue;
    const matches = card.terms.filter(p=>terms.includes(p)).map(evidence);
    const post = card.posts.some(id=>row.source_ref?.split("#")[0] === "posts:"+id);
    if (matches.length || post) {
      const accompanying = card.terms.filter(p=>!terms.includes(p) && witnessed(message,p));
      links.push({...card,matches,accompanying,kind:post ? "post" : "topic"});
    }
  }
  for (const node of entities) {
    if (!stations.has(node.id) || node.type !== "entity" || !node.is_active || !terms.includes(node.label)) continue;
    links.push({id:node.id, title:node.label, href:worldNodeLocation(node.id),kind:"station",matches:[evidence(node.label)]});
  }
  return links;
}

const pageSize = 24;
async function page(query, offset, size, signal) {
  signal.throwIfAborted();
  const {data,error,count} = await query.order("id").range(offset,offset+size-1).abortSignal(signal);
  signal.throwIfAborted();
  if (error || !Array.isArray(data) || !Number.isSafeInteger(count) || data.length !== Math.min(size,Math.max(0,count-offset))) throw Error("lens_read");
  return {data,more:count>offset+size};
}

async function cards(client, signal, id) {
  const { projectTopicCardContent } = await import("./topicConvergence.js");
  const out = new Map();
  for (let i=0;;i+=60) {
    let query = client.from("topic_cards_public").select("id,slug,title,status,findings,search_terms",{count:"exact"}).eq("status","approved");
    if (id) query = query.eq("id",id);
    const {data,more} = await page(query,i,60,signal);
    for (const row of data) {
      const item = topicLens(row,projectTopicCardContent(row.findings));
      if (item && (!id || id === item.id)) out.set(item.id,item);
    }
    if (!more) return [...out.values()];
  }
}

// Use the exact same public endpoint for both directions. A saved selection
// is a locator only. Missing, inactive or inaccessible nodes never get a link.
function activeStations(client, signal) {
  return page(client.from("nodes").select("id,label,type,is_active",{count:"exact"}).in("id",[...stations])
    .eq("is_active",true).eq("type","entity"),0,stations.size,signal);
}

export async function readStationIndex({admin,signal,client}) {
  if (admin !== true) throw Error("lens_denied");
  if (!client) client = (await import("./researchViewMode.js")).getPublicResearchClient();
  const {data} = await activeStations(client,signal);
  const rows = new Map(data.filter(r=>r.is_active === true && r.type === "entity" && r.label?.trim()).map(r=>[r.id,r]));
  return [...stations].filter(id=>rows.has(id)).map(id=>({
    id,title:rows.get(id).label,href:worldNodeLocation(id),sourceDependent:id === dependentStation,
  }));
}

export async function readStudyLenses(row, source, {admin,signal}) {
  if (admin !== true || !visible(row)) throw Error("lens_denied");
  const {getPublicResearchClient} = await import("./researchViewMode.js");
  const client = getPublicResearchClient();
  const [topics,entities] = await Promise.all([cards(client,signal),
    activeStations(client,signal)]);
  return studyLenses(row,source,topics,entities.data);
}

export function lensKind(family,item) {
  if (!item?.href) return null;
  if (family === "post") return /^[1-9]\d*$/.test(String(item.id)) ? family : null;
  if (!worldNodeLocation(item.id)) return null;
  if (family === "entity" && stations.has(item.id)) return "station";
  return ["topic","contributor","number"].includes(family) ? family : null;
}

export async function readLensPage(family, item, {admin,signal,cursor = {offset:0,batch:0}}) {
  const kind = lensKind(family,item);
  if (admin !== true || !kind) throw Error("lens_denied");
  const access = await import("./researchViewMode.js");
  const client = access.researchReaderForMode(access.PROJECTOR_MODE.ADMIN_ALL);
  const {readChannelSourceOccurrences} = await import("./contributorFindingsProjection.js");
  const {batch,offset} = cursor;
  const empty = {links:[],next:null};
  let query = client.from("research_objects").select("id,statement,terms,relates,value,source_ref,source,privacy_scope,status,contributor,promoted_node_id,meta",{count:"exact"});
  let topics = [], terms = [], messages, moreSources = false;
  if (kind === "contributor") {
    const group = await page(client.from("channel_updates").select("id,contributor_id",{count:"exact"})
      .eq("contributor_id",item.id),batch,12,signal);
    moreSources = group.more;
    messages = group.data.filter(x=>x.contributor_id === item.id && worldStudyHref(x.id)).map(x=>x.id);
    if (!messages.length) return empty;
    query.or(messages.flatMap(id=>["source_ref.eq.channel_updates:"+id,"source_ref.like.channel_updates:"+id+"#*"]).join(","));
  } else if (kind === "post") {
    query.or("source_ref.eq.posts:"+item.id+",source_ref.like.posts:"+item.id+"#*");
    if (!offset) topics = (await cards(access.getPublicResearchClient(),signal)).filter(t=>t.posts.includes(Number(item.id)));
  }
  else if (kind === "number") query.eq("value",item.value);
  else {
    if (kind === "topic") {
      const [topic] = await cards(access.getPublicResearchClient(),signal,item.id);
      if (!topic) throw Error("lens_unavailable");
      terms = topic.terms;
    } else terms = words([item.title]);
    if (!terms.length) return empty;
    // Only server-read terms. Postgres array literal, never an OR expression.
    query.filter(batch === 0 ? "terms" : "relates","ov","{"+terms.map(t=>JSON.stringify(t)).join(",")+"}");
  }
  const {data,more} = await page(query,offset,pageSize,signal);
  const rows = data.filter(visible);
  const ids = [...new Set(rows.map(origin).filter(Boolean))];
  const sources = new Map((ids.length ? await readChannelSourceOccurrences(client,ids) : [])
    .filter(x=>ids.includes(x.id) && !worldPreviewMaterialExclusion(x,"source_message")).map(x=>[x.id,x]));
  signal.throwIfAborted();
  const links = [];
  for (const row of rows) {
    const source = sources.get(origin(row));
    if (origin(row) && !source) continue;
    if (kind === "contributor" && (!messages.includes(source?.id) || source?.contributor_id !== item.id)) continue;
    if (kind === "post" && row.source_ref?.split("#")[0] !== "posts:"+item.id) continue;
    if (kind === "number" && row.value !== item.value) continue;
    const matches = parts(row).filter(p=>terms.includes(p));
    if (terms.length && (!matches.length || (batch && row.terms?.some(t=>terms.includes(t))))) continue;
    links.push({id:row.id,href:worldStudyHref(row.id),statement:row.statement,credit:publicCreditName(row.contributor) || "ממצא המערכת",
      scope:row.privacy_scope,status:row.status,kind,matches,quoted:matches.filter(t=>witnessed(source?.text,t))});
  }
  const next = more ? {batch,offset:offset+pageSize} : moreSources ? {batch:batch+12,offset:0}
    : terms.length && !batch ? {batch:1,offset:0} : null;
  return {links,next,topics};
}
