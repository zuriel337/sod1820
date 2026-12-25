// From the rows of the site to the facts a journey walks on.
// `factsFrom` is the one projection: the dated copy in facts.js and a live reading both go through it, so they can only differ in what the site holds.
// `readFacts` asks the existing public tables, as a visitor, through a client that it is given. It never writes and it stores nothing.
import { calcGem } from "../../../src/lib/gematriaCore.js";
import { decodePostSlug } from "../../../src/lib/publicPostUrls.js";
import { decodePublicEntities } from "../../../src/lib/presentation/contentTitle.js";
import { SYSTEM_BYLINE, publicAuthorName } from "../../../src/lib/publicIdentity.js";

const RELATED = ["equals", "related", "scale_x10", "documents", "mentions"], BOOK = "book:ahavat-torah", MOST = { equals: 6, tens: 3, mentions: 2 };
const compact = text => String(text).replace(/[^א-ת]/g, ""), text = value => decodePublicEntities(value).replace(/\s+/g, " ").trim(), known = value => (Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null);
// A long headline holds several stories between bars; the first of them is its name here. The page itself keeps the whole headline.
const headline = value => text(value).split(/\s\|\s*/)[0].replace(/^[*\s]+/, "").replace(/\s*[-–—]\s*$/, "").trim();
const postOf = node => { const wp = /^wp:(\d+)$/.exec(node.identity_key || ""); return wp ? { wp: Number(wp[1]) } : node.post_id ? { id: Number(node.post_id) } : null; };

/** rows: { nodes, edges: [{ relation, n, node }], topics, ciphers, papers, posts, people }. An edge names the number on one side and the whole node on the other. */
export function factsFrom(rows, taken) {
  const numbers = {}, topics = {}, ciphers = {}, posts = {}, people = {}, signed = new Map();
  for (const p of rows.people) if (p.slug && p.active === true && p.locked !== true && p.building !== true && (!p.visibility || p.visibility === "public")) signed.set(p.display_name, signed.has(p.display_name) ? null : p.slug);
  // A signature counts only when it is one public person. The site signing itself is not a researcher.
  const by = name => { const slug = publicAuthorName(name) === SYSTEM_BYLINE ? null : signed.get(name); if (!slug) return {}; people[slug] = { name }; return { by: slug }; };
  for (const node of rows.nodes) if (known(node.label)) numbers[known(node.label)] = { node: node.id, equals: [], tens: [], related: [], years: {}, documents: [], mentions: [] };
  const found = ({ wp, id }) => rows.posts.find(p => (wp ? p.wp_id === wp : p.id === id)), said = [], books = [];
  for (const { relation, n, node } of rows.edges) {
    const fact = numbers[n]; if (!fact || !node) continue; const m = node.type === "number" ? known(node.label) : null;
    // An expression is shown under a number only when the arithmetic holds; the site also stores other methods.
    if (relation === "equals" && node.type === "entity" && calcGem(compact(node.label)) === n) said.push([n, text(node.label), Number(node.weight) || 0]);
    if (relation === "related" && m && !fact.related.includes(m)) fact.related.push(m);
    if (relation === "scale_x10" && m && (m === n * 10 || n === m * 10) && !fact.tens.includes(m)) fact.tens.push(m);
    if (relation === "documents" && node.identity_key === BOOK) books.push(n);
    const at = node.type === "post" && (relation === "documents" || relation === "mentions") && postOf(node), post = at && found(at);
    if (post && !fact[relation].includes(post.id)) { fact[relation].push(post.id); posts[post.id] = { title: headline(post.title), date: String(post.date || "").slice(0, 10), slug: decodePostSlug(post.slug), source: post.source }; }
  }
  for (const [n, label] of said.sort((a, b) => b[2] - a[2] || a[1].length - b[1].length || a[1].localeCompare(b[1], "he"))) if (numbers[n].equals.length < MOST.equals && !numbers[n].equals.includes(label)) numbers[n].equals.push(label);
  for (const [n, fact] of Object.entries(numbers)) { fact.related.sort((a, b) => a - b); fact.tens = fact.tens.sort((a, b) => Math.abs(a - n) - Math.abs(b - n)).slice(0, MOST.tens); fact.documents.sort((a, b) => b - a); fact.mentions = fact.mentions.filter(id => !fact.documents.includes(id)).sort((a, b) => posts[b].date.localeCompare(posts[a].date)).slice(0, MOST.mentions); }
  for (const paper of rows.papers) { const year = String(paper.occurred_at || "").slice(0, 4), fact = numbers[paper.primary_value]; if (fact && /^\d{4}$/.test(year)) fact.years[year] = (fact.years[year] || 0) + 1; }
  for (const t of rows.topics) if (t.slug && t.title && Array.isArray(t.numbers)) topics[t.slug] = { title: text(t.title), sub: text(t.subtitle || ""), numbers: t.numbers.map(Number), rank: Number(t.quality) || 0, ...(t.node_id && { node: t.node_id }), ...by(t.created_by) };
  for (const c of rows.ciphers) { const skip = Number(c.skip_distance); if (c.slug && c.scope === "torah" && skip && Number.isInteger(Number(c.start_index))) ciphers[c.slug] = { term: text(c.search_term), skip: c.direction === "back" ? -Math.abs(skip) : Math.abs(skip), start: Number(c.start_index), ...by(c.author_name) }; }
  const told = new Set(Object.values(numbers).flatMap(f => [...f.documents, ...f.mentions])); for (const id of Object.keys(posts)) if (!told.has(Number(id))) delete posts[id];
  return { taken, book: { slug: "ahavat-torah", records: [...new Set(books)].sort((a, b) => a - b) }, numbers, topics, ciphers, people, posts };
}

// The server hands out at most a thousand rows and says nothing about the rest, so a long answer is read page by page until it ends.
const PAGE = 1000, PAGES = 12, chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
/** The numbers of the book, and two circles around them: what they are tied to, and what that is tied to. */
export async function readFacts(seeds, client, { signal, now = new Date() } = {}) {
  const rows = { nodes: [], edges: [], topics: [], ciphers: [], papers: [], posts: [], people: [] }, seen = new Set(), named = new Set(), slugs = new Set();
  const ask = async query => { const { data, error } = await (signal ? query.abortSignal(signal) : query); if (error) throw error; return data || []; };
  const all = async make => { const out = []; for (let page = 0; page < PAGES; page++) { const got = await ask(make().range(page * PAGE, (page + 1) * PAGE - 1)); out.push(...got); if (got.length < PAGE) return out; } throw new Error("royal_facts_unfinished"); };
  let front = [...new Set(seeds)];
  for (let circle = 0; circle < 3 && front.length; circle++) {
    front.forEach(n => seen.add(n)); const list = front, skips = list.filter(n => n > 1);
    const [nodes, topics, ciphers] = await Promise.all([
      ask(client.from("nodes").select("id,label").eq("type", "number").eq("is_active", true).in("label", list.map(String)).limit(500)),
      circle < 2 ? ask((q => (circle ? q.gt("quality", 0) : q))(client.from("topic_cards_public").select("slug,title,subtitle,numbers,created_by,node_id,quality").overlaps("numbers", list)).order("quality", { ascending: false, nullsFirst: false }).order("slug").limit(120)) : [],
      circle < 2 ? ask(client.from("els_records").select("slug,search_term,scope,direction,skip_distance,start_index,author_name").eq("status", "published").eq("visibility", "public").in("skip_distance", skips.flatMap(n => [n, -n])).order("slug").limit(60)) : []]);
    rows.nodes.push(...nodes); for (const t of topics) if (!slugs.has(t.slug)) { slugs.add(t.slug); rows.topics.push(t); } for (const c of ciphers) if (!named.has(c.slug)) { named.add(c.slug); rows.ciphers.push(c); }
    const at = new Map(nodes.map(n => [n.id, Number(n.label)])), other = "node:nodes!edges_SIDE_fkey!inner(id,type,label,weight,identity_key,is_active,post_id:metadata->>post_id)", next = [];
    // The number stands on either side of an edge, so both sides are asked. Pictures that only mention a number are left out in the question itself.
    for (const ids of chunks([...at.keys()], 60)) for (const [mine, theirs] of [["from_node", "to_node"], ["to_node", "from_node"]])
      for (const e of await all(() => client.from("edges").select(`id,relation_type,${mine},${other.replace("SIDE", theirs)}`).in(mine, ids).in("relation_type", RELATED).in("node.type", ["number", "entity", "post", "book"]).eq("node.is_active", true).order("id"))) rows.edges.push({ relation: e.relation_type, n: at.get(e[mine]), node: e.node });
    if (circle < 2) { for (const t of topics) next.push(...t.numbers.map(Number)); for (const c of ciphers) next.push(calcGem(compact(c.search_term))); for (const e of rows.edges) if (e.relation === "related" && e.node.type === "number") next.push(Number(e.node.label)); }
    front = [...new Set(next)].filter(n => known(n) && !seen.has(n));
  }
  const refs = rows.edges.map(e => (e.node.type === "post" ? postOf(e.node) : null)).filter(Boolean), names = [...new Set([...rows.topics.map(t => t.created_by), ...rows.ciphers.map(c => c.author_name)].filter(Boolean))];
  const some = (column, list) => (list.length ? ask(client.from("posts").select("id,wp_id,title,slug,date,source").in(column, list).limit(500)) : []);
  const [byId, byWp, papers, people] = await Promise.all([some("id", [...new Set(refs.map(r => r.id).filter(Boolean))]), some("wp_id", [...new Set(refs.map(r => r.wp).filter(Boolean))]),
    all(() => client.from("gallery_images").select("primary_value,occurred_at").in("primary_value", [...seen]).eq("published", 1).or("curator_hidden.is.null,curator_hidden.eq.false").or("min_tier.is.null,min_tier.eq.0").not("occurred_at", "is", null).order("id")),
    names.length ? ask(client.from("contributors").select("slug,display_name,active,locked,building,visibility:dossier_settings->>visibility").in("display_name", names).limit(100)) : []]);
  rows.posts.push(...byId, ...byWp); rows.papers = papers; rows.people = people;
  return factsFrom(rows, now.toISOString().slice(0, 10));
}
