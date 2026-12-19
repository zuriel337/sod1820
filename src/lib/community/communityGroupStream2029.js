import { RESEARCH_VERIFIED_PUBLIC_STATUSES } from "../research/researchObjectPresentation.js";
import { stripHtml } from "../format.js";
import { NOW_PUBLIC_CHANNELS_2029, publicChannelToSystemItem, publicNowMediaKind } from "../research/systemFeedPublicSources2029.js";
import { GROUP_SOURCE_CHANNELS, redactGroupText, fetchGroupSourceArrivals } from "../research/worldGroupSource.js";
import { channelUpdateOccurrenceId } from "../research/worldContributorSourceLocator.js";

// LAYERS (337, royal design period): data = the RPC readers and mappers in this file and communityHub2029.js; logic = eligibility,
// selection, cursors, reply context, discussion subjects (no markup, no colour); view = CommunityGroupStream2029.jsx, which only
// renders these view-models with the canonical r29/s29 tokens. A visual language is applied to the view without touching this file.
// The HTTP return URL from Vercel cannot carry the original fragment by itself.
// Keep the preview selection in the query, yielding to all chat-specific targets.
export const GROUP_REVIEW_ENTRY = "?review=groups#groups";
export function groupReviewLocation({search, hash}) {
  const params = new URLSearchParams(search);
  const reviews = params.getAll("review");
  const requested = reviews.length === 1 && reviews[0] === "groups";
  const paths = params.getAll("occurrence");
  const exact = requested && paths.length===1 && groupFocus("#groups/"+paths[0]) ? "#groups/"+paths[0] : null;
  const chatQuery = [...params.keys()].some(key =>
    key !== "review" && !(key==="occurrence" && exact) && !/^(?:utm_|_+vercel_)/i.test(key));
  const groupHash = hash === "#groups" || hash.startsWith("#groups/");
  const groups = !chatQuery && (!exact || !hash || hash===exact) && (!reviews.length || requested) && (groupHash || (!hash && requested));
  const showTabs = !hash && !["thread","reply","path","member","memberCard","claim"].some(key => params.has(key));
  return {groups, showTabs, restoreHash: groups && !hash, streamHash:hash || exact || "#groups"};
}

// Render only an existing public, redacted occurrence. Never turn an arrival into a chat root.
// writer_material_home_law v7 §45 narrows Torat HaRemez further than World's public list.
export function groupRowEligible(item) {
  const group = item?.sourceGroup?.key;
  const id = channelUpdateOccurrenceId(item?.sourceRef);
  if (!id || item.sourceRef !== "channel_updates:" + id || item.sourceKind !== "group_message"
    || item.publicState !== "group_source_message_unverified" || !Object.hasOwn(GROUP_SOURCE_CHANNELS, group)
    || !Number.isFinite(Date.parse(item.arrivalAt))) return false;
  return group !== "torat-haremez" || (["shimon-haimov","sod1820"].includes(item.creatorSlug)
    && Date.parse(item.arrivalAt) >= Date.parse("2026-11-24T18:52:39Z"));
}

// A mail row is admitted only when the server reader (community_mail_arrivals_v1) proved the approved writer and a sender basis,
// and the mapper kept its numeric id. It is one more source in the same stream, never a chat root of its own.
export function mailRowEligible(item) {
  return item?.sourceKind === "mail_message" && item.publicState === "community_mail_proven"
    && /^inbound_emails:\d{1,12}$/.test(item.sourceRef || "") && Boolean(item.fullText) && Boolean(item.creator)
    && Number.isFinite(Date.parse(item.arrivalAt));
}

// View-model for a reply (pure data, no markup): the parent's credit and a short excerpt when the parent is among the loaded rows,
// otherwise only the fact that this is a reply inside a thread. The view renders it; the royal layer styles it.
export function replyContext(item, loaded) {
  if (item?.sourceKind !== "mail_message" || !item.parentRef) return null;
  const parent = loaded.get(item.parentRef);
  return parent ? {parentRef:item.parentRef, creator:parent.creator, excerpt:parent.fullText.slice(0,90)} : {parentRef:item.parentRef, creator:null, excerpt:null};
}

export function selectGroupRows(rows, group = "", query = "", oldest = false) {
  const unique = new Map();
  const now = Date.now();
  const term = query.trim().toLowerCase();
  for (const row of rows) {
    if (!(groupRowEligible(row) || channelEligible(row,now) || researchEligible(row) || mailRowEligible(row)) || (group && sourceKey(row)!==group)) continue;
    if (term && ![row.fullText, row.creator, row.sourceGroupLabel].some(s => s?.toLowerCase().includes(term))) continue;
    unique.set(row.findingRef || row.sourceRef, row);
  }
  return [...unique.values()].sort((a,b) => (oldest ? 1 : -1) * (Date.parse(a.arrivalAt) - Date.parse(b.arrivalAt))
    || (a.findingRef || a.sourceRef).localeCompare(b.findingRef || b.sourceRef));
}

export function groupFocus(hash) {
  if (!hash.startsWith("#groups/")) return null;
  const channel = hash.startsWith("#groups/"+REALITY+"/");
  const [id,ms,extra] = hash.split("/").slice(channel ? 2 : 1);
  if (extra !== undefined || channelUpdateOccurrenceId("channel_updates:" + id) !== id || !/^\d{13}$/.test(ms)) return null;
  return {...(channel ? {channel:REALITY} : {}), sourceRef:"channel_updates:"+id, at:new Date(Number(ms)).toISOString()};
}

// The cursor is strict (<). Repeat the boundary timestamp so ties split between pages survive.
// A full page of identical times cannot be paged safely with this reader.
export function groupCursor(page, previous) {
  if (page.length < 40) return null;
  const next = Date.parse(page.at(-1).created_at) + 1;
  if (!Number.isFinite(next) || (previous && next >= Date.parse(previous))) return "blocked";
  return new Date(next).toISOString();
}

// The channel keeps its Now / World identity. It is never proof of group
// membership, a verified writer, a chat root, or an additional finding.
export const REALITY = "reality-code";
export const MAIL_SOURCE = "mail";
export const STREAM_SOURCES = Object.freeze({...GROUP_SOURCE_CHANNELS, [REALITY]:NOW_PUBLIC_CHANNELS_2029[REALITY], research:"ממצאים מהעולם", [MAIL_SOURCE]:"מיילים של הכותבים"});
// A mail keeps its internal category (Zion: gilui-yomi) in the one stream; uncategorised mail is filtered as "mail".
export const sourceKey = item => item?.sourceKind === "world_finding" ? "research"
  : item?.sourceKind === "channel_update" ? item.channel : item?.sourceKind === "mail_message" ? item.sourceGroup?.key || MAIL_SOURCE : item?.sourceGroup?.key;

export function realityItem(row, now = Date.now()) {
  if (row?.channel !== REALITY || row.group_source_intake_public !== false || row.held_at ||
      row.privacy_scope && row.privacy_scope !== "public") return null;
  if (row.expires_at != null && !(Date.parse(row.expires_at)>now)) return null;
  const item = publicChannelToSystemItem(row,{now});
  if (!item) return null;
  const kind = publicNowMediaKind(item.mediaHref);
  const media = kind ? {kind,url:item.mediaHref,thumbUrl:item.thumbUrl} : null;
  if (!media && !item.fullText) return null;
  // Published credit is a label, never a contributor lookup or a guessed signature.
  const credit = redactGroupText(stripHtml(String(row.credit || row.speaker || "")),{maxLength:160});
  return {...item, media, creator:credit || item.sourceLabel, sourceGroupLabel:item.sourceLabel,
    stateLabel:"הודעת מקור מערוץ ציבורי · הקרדיט כפי שפורסם", expiresAt:row.expires_at || null};
}

function channelEligible(row,now) {
  const id = channelUpdateOccurrenceId(row?.sourceRef);
  return row?.channel === REALITY && row.sourceKind === "channel_update" &&
    row.publicState === "published_channel_update" && id && row.sourceRef === "channel_updates:"+id &&
    row.id === "channel:"+id && Number.isFinite(Date.parse(row.arrivalAt)) &&
    (!row.expiresAt || Date.parse(row.expiresAt)>now);
}

// Use only the public channel projection of Now, never the complete Now feed.
// PostgreSQL retains microseconds. Keep its original timestamp in the keyset.
async function realityPage(client, cursor, target) {
  const now = Date.now();
  let read = client.from("channel_updates")
    .select("id,text,image_url,thumb_url,channel,status,page_only,expires_at,created_at,link_url,credit,speaker,group_source_intake_public")
    .eq("channel",REALITY).eq("status","live").eq("page_only",false).eq("group_source_intake_public",false)
    .or("expires_at.is.null,expires_at.gt."+new Date(now).toISOString());
  if (target) read = read.eq("id",channelUpdateOccurrenceId(target.sourceRef));
  if (cursor) read = read.or("created_at.lt."+cursor.time+",and(created_at.eq."+cursor.time+",id.gt."+cursor.id+")");
  const {data,error} = await read.order("created_at",{ascending:false}).order("id",{ascending:true}).limit(target ? 1 : 40);
  if (error || !Array.isArray(data)) throw Error("channel unavailable");
  const last = data.at(-1);
  const next = data.length === 40 ? {time:last.created_at,id:last.id} : null;
  if (next && (channelUpdateOccurrenceId("channel_updates:"+next.id)!==next.id || !next.id ||
    !/^\d{4}-\d\d-\d\dT[\d:.]+(?:Z|[+-]\d\d:\d\d)$/.test(next.time) || !Number.isFinite(Date.parse(next.time)) ||
    cursor && cursor.id===next.id && cursor.time===next.time)) throw Error("invalid channel boundary");
  return {rows:data.map(row=>realityItem(row,now)).filter(Boolean),cursor:next};
}

export async function readCommunityOccurrence(client,target) {
  if (!target || target.channel && target.channel!==REALITY) return null;
  if (target.channel === REALITY) {
    const {rows} = await realityPage(client,null,target);
    return rows.find(item=>item.sourceRef === target.sourceRef && item.arrivalAt === target.at) || null;
  }
  // Never fall through from a rejected group permalink to a raw channel read.
  const {readWorldChannelOccurrence} = await import("../research/worldChannelOccurrence2029.js");
  const item = await readWorldChannelOccurrence(target.sourceRef,{client,at:target.at});
  return groupRowEligible(item) && item.sourceRef===target.sourceRef && item.at===target.at ? item : null;
}

export function sourceReturnHref(item) {
  const id = channelUpdateOccurrenceId(item.sourceRef);
  const stamp = Date.parse(item.arrivalAt);
  if (!id || !Number.isFinite(stamp)) return null;
  const path = (item.sourceKind==="channel_update" ? REALITY+"/" : "")+id+"/"+stamp;
  return "/community/chat?review=groups&occurrence="+encodeURIComponent(path)+"#groups/"+path;
}

async function groupsPage(client,before) {
  let cursor;
  const rows = await fetchGroupSourceArrivals({limit:40,before,rpc:async (...args)=>{
    const response = await client.rpc(...args);
    if (!Array.isArray(response.data)) throw Error("group page unavailable");
    cursor = groupCursor(response.data,before);
    return response;
  }});
  return {rows:rows.filter(groupRowEligible),cursor};
}

// Approved writers' mail: the same stream, same keyset as the groups. Before the reader exists in the database (PGRST202 / 404) the
// mail source is simply empty; any other failure is reported like every other source.
async function mailPage(client,before) {
  const {mailRowToHubRaw,COMMUNITY_MAIL_READER,MAIL_BASIS_LABELS} = await import("./communityHub2029.js");
  const {data,error} = await client.rpc(COMMUNITY_MAIL_READER,{p_limit:40,p_before:before ?? null});
  if (error && (error.code === "PGRST202" || error.status === 404)) return {rows:[],cursor:null};
  if (error || !Array.isArray(data)) throw Error("mail page unavailable");
  const cursor = groupCursor(data,before);
  const rows = data.map(mailRowToHubRaw).filter(Boolean).map(raw => ({
    id:"mail:"+raw.sourceRef.split(":")[1], sourceRef:raw.sourceRef, parentRef:raw.parentRef, threadKey:raw.threadKey,
    sourceKind:"mail_message", publicState:"community_mail_proven", arrivalAt:raw.arrivalAt,
    sourceGroup:raw.category ? {key:raw.category} : undefined, sourceGroupLabel:raw.category ? STREAM_SOURCES[raw.category] : STREAM_SOURCES[MAIL_SOURCE],
    subject:raw.title && raw.title !== raw.text ? raw.title : "", fullText:raw.text, creator:raw.credit, creatorSlug:raw.creatorSlug,
    forwardedBy:raw.forwardedBy, proofBasis:raw.proofBasis,
    stateLabel:(MAIL_BASIS_LABELS[raw.proofBasis] || "מייל") + (raw.forwardedBy ? " · הועבר על ידי " + raw.forwardedBy : ""),
  })).filter(mailRowEligible);
  return {rows,cursor};
}

// Only the World reader can admit a finding and its source. A finding is a
// separate activity with its own existing identity, never a second source message.
function researchEligible(item) {
  return item?.sourceKind === "world_finding" && item.humanGateVerified === true
    && RESEARCH_VERIFIED_PUBLIC_STATUSES.includes(item.publicationState)
    && item.findingRef && item.sourceRef && item.fullText && item.statusLabel
    && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(item.id)
    && item.href === "/world?finding=" + item.id && Number.isFinite(Date.parse(item.arrivalAt));
}

async function researchPage(client, cursor) {
  const { fetchWorldPublicFindingsPage } = await import("../research/worldPublicFindingReader.js");
  const page = await fetchWorldPublicFindingsPage({client, cursor, pageSize: 20});
  const rows = page.rows.map(finding => ({
    id: finding.id, findingRef: finding.findingRef, sourceRef: finding.sourceRef,
    sourceKind: "world_finding", sourceGroupLabel: STREAM_SOURCES.research,
    fullText: finding.title + (finding.summaryTruncated ? "…" : ""),
    creator: finding.contributor, href: finding.findingHref, arrivalAt: finding.createdAt,
    statusLabel: finding.statusLabel, publicationState: finding.publicationState,
    humanGateVerified: finding.humanGateVerified,
  })).filter(researchEligible);
  // A second tier starts its chronology over. Stop at the verified boundary.
  return {rows, cursor: page.nextCursor?.phase === "verified" ? page.nextCursor : null};
}

// Publish a continuous chronological prefix. Keep the older tail of the
// faster reader for the next page, or expose it immediately in its own filter.
const readers = {groups:groupsPage, channel:realityPage, research:researchPage, mail:mailPage};
const readerKeys = group => !group ? Object.keys(readers)
  : group === "research" ? ["research"] : group === REALITY ? ["channel"] : group === MAIL_SOURCE ? ["mail"] : ["groups","mail"];
function boundary(key,part) {
  if (!part?.cursor || part.cursor==="blocked") return -Infinity;
  if (key === "research") return Date.parse(part.cursor.createdAt);
  return key==="channel" ? Date.parse(part.cursor.time) : Date.parse(part.cursor)-1;
}
export function streamWindow(page,group="") {
  const keys = readerKeys(group);
  const failed = keys.filter(key=>page[key]?.failed);
  const blocked = keys.some(key=>page[key]?.cursor==="blocked");
  const edge = Math.max(...keys.map(key=>boundary(key,page[key])));
  const more = failed.length ? failed : keys.filter(key=>!page[key] ||
    (edge!==-Infinity && boundary(key,page[key])===edge));
  const rows = keys.flatMap(key=>page[key]?.rows || []).filter(row=>
    keys.length===1 || Date.parse(row.arrivalAt)>edge);
  return {rows,more,failed:failed.length>0,blocked};
}

export async function loadStreamPage(client,page,group="") {
  const {more} = streamWindow(page,group);
  const entries = await Promise.all(more.map(async key=>{
    const prev = page[key];
    try {
      const read = readers[key];
      const part = await read(client,prev?.cursor);
      return [key,{cursor:part.cursor,rows:selectGroupRows([...(prev?.rows || []),...part.rows])}];
    } catch {
      return [key,{...prev,failed:true}];
    }
  }));
  return {...page,...Object.fromEntries(entries)};
}
