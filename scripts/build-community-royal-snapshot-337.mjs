#!/usr/bin/env node
// Freezes the PUBLIC rows that the "now" window shows, so the royal community preview can hold the same material (COMMUNITY_GATEWAY_337_20261224).
// Read only, anonymous role (publishable key), the same filters as systemFeedPublicSources2029.js / worldGroupSource.js. It writes ONE json file
// and nothing else: no database write, no private row, no media that is not already in a public bucket. It defines no reader of its own: the
// production readers stay the owners, and this file is a dated photograph for design review.
// Usage: SUPABASE_ANON=<publishable key> node scripts/build-community-royal-snapshot-337.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { publicStorageMedia } from "../src/lib/mediaEgressGuard.js";

const BASE = "https://linswmnnkjxvweumprav.supabase.co/rest/v1";
const KEY = process.env.SUPABASE_ANON;
if (!KEY) { console.error("SUPABASE_ANON (the publishable key) is required"); process.exit(1); }

function call(path, body) {
  const args = ["-s", "-m", "40", "-H", `apikey: ${KEY}`, "-H", `Authorization: Bearer ${KEY}`];
  if (body) args.push("-X", "POST", "-H", "Content-Type: application/json", "-d", JSON.stringify(body));
  const out = execFileSync("curl", [...args, BASE + path], { maxBuffer: 64 * 1024 * 1024 }).toString();
  const rows = JSON.parse(out);
  if (!Array.isArray(rows)) throw new Error(path + " → " + out.slice(0, 200));
  return rows;
}
const now = new Date().toISOString();
const pub = u => (u && publicStorageMedia(u) ? u : null);
const clean = t => String(t || "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
// Numbers the text itself ties to a phrase: "גימטריא N" first, then "= N" when it repeats; a lone "= N" only when nothing else is stated. At most 3.
function numbersOf(...texts) {
  const all = texts.join("\n");
  const take = re => [...all.matchAll(re)].map(m => Number(m[1].replace(/,/g, ""))).filter(n => n >= 10 && n <= 99999);
  const stated = take(/גימטרי[אה]\s*[-:=]?\s*\*?\s*([0-9]{1,2}(?:,[0-9]{3})+|[0-9]{2,5})(?![0-9])/g);
  const eq = take(/=\s*\*?\s*([0-9]{1,2}(?:,[0-9]{3})+|[0-9]{2,5})(?![0-9])/g);
  const freq = new Map();
  for (const n of eq) freq.set(n, (freq.get(n) || 0) + 1);
  const repeated = [...freq].filter(([, c]) => c >= 2).map(([n]) => n);
  const headline = take(/(?:^|[\s(*])([0-9]{2,5})\s*=\s*\*?[\u0590-\u05FF"״']/g).slice(0, 1);
  const picked = [...new Set([...stated, ...headline, ...repeated])];
  return (picked.length ? picked : [...new Set(eq)]).slice(0, 3);
}
const firstLine = t => clean(t).split("\n").map(s => s.trim()).find(Boolean) || "";

const items = [];
const seen = new Set();
const push = it => { if (!seen.has(it.id)) { seen.add(it.id); items.push(it); } };

// 1. Public channels (NOW_PUBLIC_CHANNELS_2029). status live, not page-only, not expired.
const CHANNELS = [["or-geula", 8], ["reality-code", 6], ["gilui-yomi", 6], ["site-news", 4], ["sod-hachashmal", 2]];
for (const [channel, limit] of CHANNELS) {
  const rows = call(`/channel_updates?select=id,channel,text,image_url,thumb_url,link_url,priority,created_at&status=eq.live&page_only=eq.false&channel=eq.${channel}&or=(expires_at.is.null,expires_at.gt.${now})&order=created_at.desc&limit=${limit}`);
  for (const r of rows) {
    const text = clean(r.text);
    const by = /(?:^|\n)\s*מאת:\s*([^\n]{2,40})/.exec(text);
    const media = pub(r.image_url), thumb = pub(r.thumb_url);
    const isVideo = media && /\.(mp4|webm|mov|m4v)$/i.test(media);
    push({ id: "ch:" + r.id, source: channel, kind: "channel", at: r.created_at, text, title: null, credit: by ? by[1].trim() : null,
      image: isVideo ? thumb : media || thumb, video: isVideo ? media : null, link: r.link_url && /^(\/|https:\/\/sod1820\.co\.il)/.test(r.link_url) ? r.link_url : null,
      pinned: r.priority > 50, numbers: numbersOf(text) });
  }
}

// 2. The reality stream (gallery_images, source update, published, tier 0, not curator-hidden).
for (const r of call(`/gallery_images?select=id,name,description,image_url,thumb_url,stream_at,occurred_at,created_at,primary_value,all_values&source=eq.update&published=eq.1&min_tier=eq.0&or=(curator_hidden.is.null,curator_hidden.eq.false)&order=stream_at.desc&limit=6`)) {
  const nums = [...new Set([r.primary_value, ...(Array.isArray(r.all_values) ? r.all_values : [])].map(Number).filter(n => Number.isFinite(n) && n >= 10 && n <= 99999))].slice(0, 5);
  push({ id: "gal:" + r.id, source: "reality-stream", kind: "stream", at: r.stream_at, occurredAt: r.occurred_at || null, title: clean(r.name), text: clean(r.description),
    credit: null, image: pub(r.image_url) || pub(r.thumb_url), video: null, link: null, pinned: false, numbers: nums });
}

// 3. Posts (public, home-visible, not a draft or a forum thread).
for (const r of call(`/posts?select=slug,title,excerpt,author,date,created_at,image_url,thumb_url,tags&home_hidden=eq.false&source=in.(SOD1820,ai,source_document)&order=created_at.desc&limit=14`)) {
  const tags = Array.isArray(r.tags) ? r.tags : [];
  if (tags.includes("טיוטה") || tags.includes("פורום")) continue;
  const text = clean(r.excerpt);
  push({ id: "post:" + r.slug, source: "post", kind: "post", at: r.created_at, occurredAt: r.date || null, title: clean(r.title), text, credit: clean(r.author) || null,
    image: pub(r.image_url) || pub(r.thumb_url), video: null, link: "/post/" + r.slug, pinned: false, numbers: numbersOf(r.title, text) });
  if (items.filter(i => i.kind === "post").length >= 4) break;
}

// 4. Published ciphers.
for (const r of call(`/els_records?select=slug,title,library_published_at,image_url&status=eq.published&visibility=eq.public&or=(home_hidden.is.null,home_hidden.eq.false)&slug=not.is.null&library_published_at=not.is.null&order=library_published_at.desc&limit=3`)) {
  push({ id: "els:" + r.slug, source: "cipher", kind: "cipher", at: r.library_published_at, title: clean(r.title), text: "", credit: null, image: pub(r.image_url), video: null, link: "/codes/" + r.slug, pinned: false, numbers: [] });
}

// 4b. Convergences (topic_cards_public: the approved topics the "now" window reads through fetchTopicCardList).
for (const r of call(`/topic_cards_public?select=id,slug,title,subtitle,numbers,highlight_numbers,approved_at,created_at&slug=not.is.null&order=approved_at.desc.nullslast&limit=3`)) {
  const nums = [...new Set([...(Array.isArray(r.highlight_numbers) ? r.highlight_numbers : []), ...(Array.isArray(r.numbers) ? r.numbers : [])].map(Number).filter(n => Number.isFinite(n) && n >= 10 && n <= 99999))].slice(0, 3);
  push({ id: "topic:" + r.id, source: "convergence", kind: "convergence", at: r.approved_at || r.created_at, title: clean(r.title), text: clean(r.subtitle), credit: null,
    image: null, video: null, link: "/topic/" + encodeURIComponent(r.slug), pinned: false, numbers: nums });
}

// 5. Group arrivals (world_group_source_arrivals_v2: only the writers the reader proves; a group's media only when it is a public object).
for (const r of call("/rpc/world_group_source_arrivals_v2", { p_limit: 14, p_before: null })) {
  if (r.group_proof !== true) continue;
  const text = clean(r.body);
  push({ id: "grp:" + r.id, source: r.group_channel, kind: "group", at: r.created_at, title: firstLine(text).slice(0, 80), text, credit: r.contributor_name || null, creditSlug: r.contributor_slug || null,
    image: r.media_kind === "image" ? pub(r.media_url) : pub(r.thumb_url), video: null, link: null, pinned: false, numbers: numbersOf(text) });
}

items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
const counts = {};
for (const i of items) counts[i.source] = (counts[i.source] || 0) + 1;
const out = {
  provenance: {
    readAt: now, frozenOn: now.slice(0, 10), mode: "read-only, anonymous role; the same filters as the \"now\" window readers; frozen, never live",
    readers: ["channel_updates (live, not page-only, not expired)", "gallery_images (source update, published, tier 0, not curator-hidden)", "posts (home visible, not draft or forum)", "topic_cards_public (approved convergences)", "els_records (published, public)", "world_group_source_arrivals_v2 (proved writers only)"],
    counts, total: items.length,
    limits: ["a sample: latest rows per source, not the whole archive", "the group reader returns only the four proved writers; the הגילוי היומי group itself is not public through it", "media only from public buckets; a storage-object reference is dropped"],
  },
  items,
};
writeFileSync(new URL("../src/lib/community/communityRoyalTourSnapshot2029.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out.provenance.counts), "total", items.length);
