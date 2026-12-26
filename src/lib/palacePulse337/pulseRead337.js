// Palace pulse (337) preview: the public readers that exist today, read once, and the engine's answer for each claim.
// Public reading only: no account, no write, no table, no RPC of its own. A source that fails is named, never shown as empty.
import { loadStreamPage, sourceReturnHref, streamWindow } from "../community/communityGroupStream2029.js";
import { fetchCommunityArchivePage } from "../community/communityArchive.js";
import { communityThreadHref } from "../community/hereCommunity2029.js";
import { PLACE_TYPES } from "../community/communityDiscussion2029.js";
import { POST_COMMENT_ORIGIN } from "../../components/experience2029/postComments2029.js";
import { publicPostOnlyFilter } from "../research/publicPostBoundary.js";
import { publicSpeakerName } from "../publicIdentity.js";
import { buildPulse, numbersFromSeveral } from "./pulseExtract337.js";

const PLACE = Object.freeze({ __proto__: null, number: ["דף המספר", "/number/"], topic: ["דף הנושא", "/topic/"], book: ["דף הספר", "/book/"] });
const writerName = name => publicSpeakerName(name) || null;

const streamMessage = row => ({
  key: row.findingRef || row.sourceRef,
  layer: row.sourceKind === "group_message" ? "group" : row.sourceKind === "mail_message" ? "mail" : row.sourceKind === "world_finding" ? "finding" : "event",
  text: row.fullText || row.text, at: row.arrivalAt, writer: writerName(row.creator),
  label: row.sourceGroupLabel || null, href: row.sourceKind === "world_finding" ? row.href : sourceReturnHref(row),
});

async function readStream(client) {
  let page = {};
  for (let i = 0; i < 2; i += 1) page = await loadStreamPage(client, page, "");
  const rows = Object.values(page).flatMap(part => part?.rows || []);
  if (!rows.length && streamWindow(page, "").failed) throw Error("stream unavailable");
  return { messages: rows.map(streamMessage), partial: streamWindow(page, "").failed };
}

async function readChat(client) {
  const { items } = await fetchCommunityArchivePage({ client, limit: 40, deferPostLinks: true });
  return { messages: (items || []).map(row => ({ key: "chat:" + row.id, layer: "community", text: [row.title, row.body].filter(Boolean).join("\n"), at: row.createdAt, writer: writerName(row.authorName), label: "צ׳אט הקהילה", href: communityThreadHref(row.id) })) };
}

// Comments written on the pages of the palace. Temporary: the shared reader of PR #1854 (readRecentShares) replaces it once on main.
async function readPlaces(client) {
  const { data, error } = await client.from("research_contributions").select("id,target_type,target_id,author_name,title,body,created_at")
    .eq("origin", POST_COMMENT_ORIGIN).in("target_type", PLACE_TYPES).eq("status", "approved").is("deleted_at", null).is("thread_hidden_at", null)
    .order("created_at", { ascending: false }).limit(60);
  if (error) throw error;
  return { messages: (data || []).map(row => {
    const [label, base] = PLACE[row.target_type] || [];
    return { key: "place:" + row.id, layer: "community", text: [row.title, row.body].filter(Boolean).join("\n"), at: row.created_at, writer: writerName(row.author_name),
      label: label ? label + (row.target_type === "number" ? " " + row.target_id : "") : "קהילת הרמז", href: base ? base + encodeURIComponent(row.target_id) : null };
  }) };
}

async function readPosts(client) {
  const { data, error } = await client.from("posts").select("id,slug,title,excerpt,date,created_at").or(publicPostOnlyFilter())
    .order("date", { ascending: false }).limit(40);
  if (error) throw error;
  return { messages: (data || []).map(row => ({ key: "post:" + row.id, layer: "post", text: [row.title, row.excerpt].filter(Boolean).join("\n"), at: row.date || row.created_at, writer: null, label: "פוסט", href: row.slug ? "/post/" + encodeURIComponent(row.slug) : null })) };
}

export async function readPulseSources(client) {
  const readers = { stream: readStream, chat: readChat, places: readPlaces, posts: readPosts };
  const names = Object.keys(readers);
  const settled = await Promise.allSettled(names.map(name => readers[name](client)));
  const failed = names.filter((name, i) => settled[i].status === "rejected" || settled[i].value?.partial);
  return { ...buildPulse(settled.flatMap(part => part.status === "fulfilled" ? part.value.messages : [])), failed };
}

// The engine's value of a phrase, once per method and phrase in a session. The browser never calculates.
const engine = new Map();
function engineValue(client, method, phrase) {
  const key = method + "|" + phrase;
  if (!engine.has(key)) engine.set(key, client.rpc("fn_method_value", { p_method_key: method, p_phrase: phrase }, { get: true })
    .then(({ data, error }) => { if (error) throw error; return data == null ? null : Number(data); })
    .catch(() => { engine.delete(key); return undefined; }));
  return engine.get(key);
}

export async function verifyClaims(client, claims, { max = 60, parallel = 6, onProgress } = {}) {
  const queue = claims.slice(0, max), verified = [];
  let unconfirmed = 0, unanswered = 0, next = 0;
  await Promise.all(Array.from({ length: parallel }, async () => {
    while (next < queue.length) {
      const claim = queue[next]; next += 1;
      const value = await engineValue(client, claim.method, claim.phrase);
      if (value === claim.value) verified.push(claim); else if (value === undefined) unanswered += 1; else unconfirmed += 1;
      if (onProgress && verified.length && verified.length % 6 === 0) onProgress(newest([...verified]));
    }
  }));
  return { verified: newest(verified), unconfirmed, unanswered, waiting: claims.length - queue.length, several: numbersFromSeveral(verified) };
}

const newest = list => list.sort((a, b) => Date.parse(b.occurrences[0].at) - Date.parse(a.occurrences[0].at));

// Approved public research on the numbers, and the canonical convergence meter for the leading few only.
export async function readPulseFindings(client, numbers) {
  if (!numbers.length) return {};
  const { data, error } = await client.from("research_objects").select("value").in("value", numbers)
    .in("status", ["approved", "canonical"]).eq("privacy_scope", "public").limit(1000);
  if (error) throw error;
  const counts = {};
  for (const row of data || []) counts[Number(row.value)] = (counts[Number(row.value)] || 0) + 1;
  return counts;
}
// Which (message, number) pairs are already public findings, so the board does not count the same source twice.
export async function readKnownSources(client, verified) {
  const refs = [...new Set(verified.flatMap(c => c.occurrences.map(o => o.key)).filter(key => key.startsWith("channel_updates:")))].slice(0, 100);
  if (!refs.length) return new Set();
  const { data, error } = await client.from("research_objects").select("source_ref,value").in("value", [...new Set(verified.map(c => c.value))])
    .in("status", ["approved", "canonical"]).eq("privacy_scope", "public").limit(1000);
  if (error) throw error;
  return new Set((data || []).map(row => String(row.source_ref || "").split("#")[0] + "|" + Number(row.value)));
}

export async function readPulseConvergence(client, numbers) {
  const rows = await Promise.all(numbers.map(n => client.rpc("convergence_meter", { p_n: n })
    .then(({ data, error }) => error || !data ? null : [n, { score: data.score ?? null, anchor: data.anchor || null }]).catch(() => null)));
  return Object.fromEntries(rows.filter(Boolean));
}
