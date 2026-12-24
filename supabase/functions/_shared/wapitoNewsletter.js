// _shared/wapitoNewsletter.js — Wapito newsletter (WhatsApp channel) transport + normalizer for wa-channel-ingest (ZURIEL 6.12.2026).
// Pure functions plus one fetch helper. No Supabase, no Deno-only API, so Node tests import it as is.
//
// Scope (EXTEND_EXISTING, research_intake_foundation_contract_law v14): channel_updates stays SOURCE_INGRESS_PROVENANCE. A Wapito
// message becomes one channel_updates row. Owner policy (ZURIEL 6.12.2026, correction): a public community channel is shown in the
// community automatically (status 'live', like or-geula), with no per-message approval. A channel that is not in WAPITO_PUBLIC_CHANNELS
// waits as 'intake' (fail-closed default). Public community display is separate from research-tree promotion: nothing here writes
// group_source_intake_public, a contributor, a finding or any research object, and the source row keeps intake_mode='off'.
//
// UNVERIFIED (no public Wapito documentation was available when this was written): the exact response envelope, the message field names
// and the authentication header. The normalizer therefore accepts the common shapes and FAILS CLOSED on anything it cannot read
// (a row without a stable id, text or source time is skipped and counted, never guessed). `describeWapitoShape` exists so the first
// live call (`?wapito_probe=1`) reports the real shape (field names and counts only, no content) before the source is enabled.
// deno-lint-ignore-file no-explicit-any

export const WAPITO_PROVIDER = "wapito";
export const WAPITO_DEFAULT_BASE = "https://api.wapito.com";
export const WAPITO_TIMEOUT_MS = 20000;
/** Hard ceiling on messages read and rows written in one run (bounded work, bounded quota). */
/** Owner-designated public community channels fed through Wapito. Anything else waits for processing. */
export const WAPITO_PUBLIC_CHANNELS = Object.freeze(new Set(["reality-code"]));
export function wapitoRowStatus(channel) { return WAPITO_PUBLIC_CHANNELS.has(String(channel || "")) ? "live" : "intake"; }
export const WAPITO_MAX_MESSAGES = 200;
export const WAPITO_MAX_INSERTS_PER_RUN = 100;
/** After a transient failure the source is retried after this many seconds (quota/auth/rate failures wait the whole poll interval). */
export const WAPITO_TRANSIENT_RETRY_SEC = 15 * 60;
const MIN_PLAUSIBLE_TS = Date.UTC(2015, 0, 1) / 1000;
const MAX_FUTURE_SKEW_SEC = 24 * 3600;
/** Bylines that identify Avnei Ronen when (and only when) the message text itself names him. Credit stays as written in the source. */
export const AVNEI_RONEN_ALIASES = Object.freeze(["אבני רונן", "רונן אבני"]);

export const providerOf = (src) => String(src?.provider || "green").trim().toLowerCase() === WAPITO_PROVIDER ? WAPITO_PROVIDER : "green";

/** "120363404452607314@newsletter" -> "120363404452607314". Anything that is not that shape returns "". */
export function wapitoNewsletterNumericId(chatId) {
  const m = /^(\d{6,32})@newsletter$/.exec(String(chatId || "").trim());
  return m ? m[1] : "";
}

export function wapitoMessagesUrl(base, chatId, limit = WAPITO_MAX_MESSAGES) {
  const root = String(base || "").trim().replace(/\/+$/, "") || WAPITO_DEFAULT_BASE;
  if (!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(root)) return "";
  if (!wapitoNewsletterNumericId(chatId)) return "";
  const n = Math.max(1, Math.min(WAPITO_MAX_MESSAGES, Number(limit) || WAPITO_MAX_MESSAGES));
  return `${root}/v1/newsletters/${encodeURIComponent(String(chatId).trim())}/messages?limit=${n}`;
}

/** Stable, namespaced external id: the same message from the same newsletter always maps to the same key; other providers cannot collide. */
export function wapitoExtMsgId(chatId, rawId) {
  const nl = wapitoNewsletterNumericId(chatId);
  const id = String(rawId ?? "").trim();
  return nl && id && id.length <= 200 ? `wapito:${nl}:${id}` : "";
}

const str = (v) => (typeof v === "string" ? v : "");
const firstString = (...vals) => { for (const v of vals) { const s = str(v); if (s.trim()) return s; } return ""; };

function listOf(payload) {
  if (Array.isArray(payload)) return { list: payload, key: "(root)" };
  if (!payload || typeof payload !== "object") return null;
  for (const k of ["messages", "data", "items", "results", "result"]) {
    const v = payload[k];
    if (Array.isArray(v)) return { list: v, key: k };
    if (v && typeof v === "object") {
      for (const k2 of ["messages", "items", "results", "data"]) if (Array.isArray(v[k2])) return { list: v[k2], key: `${k}.${k2}` };
    }
  }
  return null;
}

function rawIdOf(m) {
  for (const v of [m.id, m.messageId, m.message_id, m.msgId, m.serverId, m.server_id, m.key?.id, m.key?.serverId]) {
    if ((typeof v === "string" && v.trim()) || (typeof v === "number" && Number.isFinite(v))) return String(v).trim();
  }
  return "";
}

function textOf(m) {
  return firstString(m.text?.body, m.text, m.body, m.caption, m.message?.conversation, m.message?.text, m.message?.caption,
    m.extendedTextMessage?.text, typeof m.message === "string" ? m.message : "", typeof m.content === "string" ? m.content : "", m.content?.text);
}

/** Seconds since epoch from seconds, milliseconds, a numeric string or an ISO string. 0 when unreadable or implausible. */
export function wapitoTimestampSec(m, nowSec) {
  for (const v of [m.timestamp, m.t, m.date, m.created_at, m.createdAt, m.time, m.sent_at, m.sentAt, m.messageTimestamp]) {
    let n = 0;
    if (typeof v === "number" && Number.isFinite(v)) n = v;
    else if (typeof v === "string" && v.trim()) n = /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : Date.parse(v) / 1000;
    if (!Number.isFinite(n) || n <= 0) continue;
    if (n > 1e12) n /= 1000;
    n = Math.floor(n);
    if (n >= MIN_PLAUSIBLE_TS && n <= nowSec + MAX_FUTURE_SKEW_SEC) return n;
  }
  return 0;
}

function hasMedia(m) {
  const t = String(m.type ?? m.mediaType ?? m.messageType ?? "").toLowerCase();
  if (/image|video|audio|ptt|document|sticker|media/.test(t) && !/^(text|extendedtext|conversation|chat)/.test(t)) return true;
  return !!(m.media || m.mediaUrl || m.media_url || m.image || m.video || m.audio || m.document || m.hasMedia === true || m.has_media === true);
}

const BYLINE_RE = /^[\s*_~✍️🖊️✒️]*(?:מאת|ע["״']י|על ידי)\s*[:\-–]?\s*(.{2,60}?)[\s*_~]*$/mu;
/** The writer named in the message itself ("מאת סלי מור"), verbatim, or "". The source text is the only evidence used. */
export function wapitoByline(text) {
  const m = BYLINE_RE.exec(String(text || ""));
  if (!m) return "";
  const name = m[1].replace(/[*_~]+/g, "").replace(/\s+/g, " ").trim();
  return name.length >= 2 && name.length <= 60 ? name : "";
}
export const bylineIsAvneiRonen = (name) => AVNEI_RONEN_ALIASES.includes(String(name || "").replace(/\s+/g, " ").trim());

/**
 * payload -> { ok, rows, skipped, listKey, total }
 *  rows: oldest first, one per distinct message: { extMsgId, rawId, text, tsSec, createdAt, byline, avneiRonen }
 *  skipped: counts by reason (never message content). An unreadable envelope is { ok:false, reason:"bad_shape" }.
 */
export function normalizeWapitoMessages(payload, { chatId, nowSec = Math.floor(Date.now() / 1000), max = WAPITO_MAX_MESSAGES } = {}) {
  const found = listOf(payload);
  if (!found) return { ok: false, reason: "bad_shape", rows: [], skipped: {}, listKey: null, total: 0 };
  const skipped = { no_id: 0, no_text: 0, media_only: 0, no_time: 0, duplicate_in_batch: 0, invalid: 0, over_cap: 0 };
  const seen = new Set();
  const rows = [];
  for (const m of found.list) {
    if (!m || typeof m !== "object" || Array.isArray(m)) { skipped.invalid++; continue; }
    const rawId = rawIdOf(m);
    const extMsgId = wapitoExtMsgId(chatId, rawId);
    if (!extMsgId) { skipped.no_id++; continue; }
    if (seen.has(extMsgId)) { skipped.duplicate_in_batch++; continue; }
    // Original text, byte for byte. Only NUL (not storable in Postgres text) is removed; whitespace-only counts as empty.
    const text = textOf(m).replace(/\u0000/g, "");
    if (!text.trim()) { if (hasMedia(m)) skipped.media_only++; else skipped.no_text++; continue; }
    const tsSec = wapitoTimestampSec(m, nowSec);
    // The source date is part of the record: with no readable date the message is skipped, never stamped with "now".
    if (!tsSec) { skipped.no_time++; continue; }
    seen.add(extMsgId);
    const byline = wapitoByline(text);
    rows.push({ extMsgId, rawId, text, tsSec, createdAt: new Date(tsSec * 1000).toISOString(), byline, avneiRonen: bylineIsAvneiRonen(byline) });
  }
  rows.sort((a, b) => a.tsSec - b.tsSec || (a.rawId < b.rawId ? -1 : 1));
  let kept = rows;
  if (rows.length > max) { skipped.over_cap = rows.length - max; kept = rows.slice(rows.length - max); }
  return { ok: true, rows: kept, skipped, listKey: found.key, total: found.list.length };
}

/** Credit = the writer the text names (verbatim) or the channel brand. Never the channel's owner by default. */
export function wapitoCredit(row, brand) {
  return row.byline ? { credit: row.byline, basis: "byline" } : { credit: String(brand || "קוד המציאות"), basis: "channel" };
}

/** Failure taxonomy: quota / rate_limit / auth / not_found / server / network / bad_shape. No body content is returned, only a class. */
export function classifyWapitoFailure({ status = 0, bodyText = "", error = null } = {}) {
  if (error) return { kind: /abort|timeout/i.test(String(error)) ? "timeout" : "network", retryAfterSec: null };
  const s = Number(status) || 0;
  const body = String(bodyText || "").slice(0, 400);
  const quotaWords = /quota|limit(?!\s*=)|exceed|sandbox|credit|plan|billing|usage/i.test(body);
  if (s === 429) return { kind: quotaWords ? "quota" : "rate_limit", retryAfterSec: null };
  if (s === 402 || ((s === 403 || s === 400) && quotaWords)) return { kind: "quota", retryAfterSec: null };
  if (s === 401 || s === 403) return { kind: "auth", retryAfterSec: null };
  if (s === 404) return { kind: "not_found", retryAfterSec: null };
  if (s >= 500) return { kind: "server", retryAfterSec: null };
  if (s >= 400) return { kind: "client_error", retryAfterSec: null };
  return { kind: "unknown", retryAfterSec: null };
}

/** Seconds to wait before the next provider call for this failure class. Quota, rate and auth failures wait the whole poll interval (no hammering a sandbox quota). */
export function wapitoCooldownSec(kind, pollEveryMin) {
  const interval = Math.max(60, Number(pollEveryMin || 180) * 60);
  if (["quota", "rate_limit", "auth", "not_found", "client_error", "bad_shape"].includes(kind)) return interval;
  return Math.min(interval, WAPITO_TRANSIENT_RETRY_SEC);
}

/** `last_run_at` value that makes the existing "due" gate (now - last >= every*60 - 10s) open again after `cooldownSec`. */
export function wapitoCooldownLastRunIso(nowSec, pollEveryMin, cooldownSec) {
  const interval = Math.max(60, Number(pollEveryMin || 180) * 60);
  return new Date((nowSec - Math.max(0, interval - cooldownSec)) * 1000).toISOString();
}

const scrub = (text, token) => (token ? String(text).split(token).join("[redacted]") : String(text));

/**
 * One bounded GET. The token comes from the caller (Edge env only), is sent only in the request header and never appears in the result.
 * authScheme: "bearer" (Authorization: Bearer) or "x-api-key". UNVERIFIED which one Wapito expects: the probe reports a 401 as class "auth".
 */
export async function fetchWapitoMessages({ fetchImpl = fetch, token, base = WAPITO_DEFAULT_BASE, chatId, limit = WAPITO_MAX_MESSAGES, timeoutMs = WAPITO_TIMEOUT_MS, authScheme = "bearer" }) {
  const tok = String(token || "").trim();
  if (!tok) return { ok: false, failure: { kind: "token_missing" }, status: 0 };
  const url = wapitoMessagesUrl(base, chatId, limit);
  if (!url) return { ok: false, failure: { kind: "bad_config" }, status: 0 };
  const headers = { Accept: "application/json" };
  if (String(authScheme).toLowerCase() === "x-api-key") headers["X-API-Key"] = tok; else headers.Authorization = `Bearer ${tok}`;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { method: "GET", headers, signal: ctl.signal });
    const bodyText = scrub(await res.text(), tok);
    if (!res.ok) return { ok: false, status: res.status, failure: classifyWapitoFailure({ status: res.status, bodyText }) };
    let payload = null;
    try { payload = JSON.parse(bodyText); } catch { return { ok: false, status: res.status, failure: { kind: "bad_shape" } }; }
    return { ok: true, status: res.status, payload };
  } catch (e) {
    return { ok: false, status: 0, failure: classifyWapitoFailure({ error: scrub(String((e)?.message || e), tok) }) };
  } finally { clearTimeout(timer); }
}

/** Shape report for the first live probe: envelope keys, list key, per-field presence counts and the date range. No text, no ids. */
export function describeWapitoShape(payload, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const found = listOf(payload);
  const envelope = payload && typeof payload === "object" && !Array.isArray(payload) ? Object.keys(payload).slice(0, 20) : [];
  if (!found) return { ok: false, envelopeKeys: envelope, listKey: null, count: 0 };
  const fields = {}, types = {};
  let minTs = 0, maxTs = 0;
  for (const m of found.list) {
    if (!m || typeof m !== "object" || Array.isArray(m)) continue;
    for (const k of Object.keys(m).slice(0, 60)) fields[k] = (fields[k] || 0) + 1;
    const t = String(m.type ?? m.mediaType ?? m.messageType ?? "(none)").toLowerCase().slice(0, 24);
    types[t] = (types[t] || 0) + 1;
    const ts = wapitoTimestampSec(m, nowSec);
    if (ts) { minTs = minTs ? Math.min(minTs, ts) : ts; maxTs = Math.max(maxTs, ts); }
  }
  return {
    ok: true, envelopeKeys: envelope, listKey: found.key, count: found.list.length, fieldCounts: fields, typeCounts: types,
    dateRange: minTs ? { from: new Date(minTs * 1000).toISOString(), to: new Date(maxTs * 1000).toISOString() } : null,
  };
}

// ── Orchestration (Supabase client and trace are injected: testable in Node, used by wa-channel-ingest) ─────────────────────────────────
// The cycle is stateless and idempotent: a failed, skipped or partial run loses nothing; the next run re-reads the same window and dedups
// on the unique ext_msg_id ('wapito:<newsletter>:<message id>').
const fetchOpts = (env, chatId, fetchImpl) => ({ fetchImpl, token: env?.token, base: env?.base, authScheme: env?.authScheme, chatId });

async function setCooldown({ sb, src, nowSec, kind, trace }) {
  const every = Number(src.poll_every_min ?? 180);
  const lastRun = wapitoCooldownLastRunIso(nowSec, every, wapitoCooldownSec(kind, every));
  const { error } = await sb.from("channel_ingest_sources").update({ last_run_at: lastRun }).eq("id", src.id);
  if (error) trace.push({ step: "wapito-cooldown-fail", channel: src.channel, error: String(error.message || error) });
}

/** One source. Returns null when it is not due, else { ingested, duplicates, errors, deferred, skipped, failure }. Writes live rows only for owner-designated public channels, private otherwise. */
export async function ingestWapitoSource({ sb, src, nowSec, force = false, trace = [], env = {}, fetchImpl = fetch }) {
  const every = Number(src.poll_every_min ?? 180);
  const last = src.last_run_at ? Date.parse(src.last_run_at) / 1000 : 0;
  if (!force && last && (nowSec - last) < every * 60 - 10) { trace.push({ step: "wapito-skip", channel: src.channel, every }); return null; }
  const empty = { ingested: 0, duplicates: 0, errors: 0, deferred: 0, skipped: {} };
  const res = await fetchWapitoMessages(fetchOpts(env, src.chat_id, fetchImpl));
  if (!res.ok) {
    const kind = String(res.failure?.kind || "unknown");
    trace.push({ step: "wapito-fetch-fail", channel: src.channel, kind, status: res.status });
    // token_missing / bad_config are deployment faults: no provider call was made, so there is nothing to cool down.
    if (kind !== "token_missing" && kind !== "bad_config") await setCooldown({ sb, src, nowSec, kind, trace });
    return { ...empty, failure: kind };
  }
  const norm = normalizeWapitoMessages(res.payload, { chatId: src.chat_id, nowSec });
  if (!norm.ok) {
    trace.push({ step: "wapito-bad-shape", channel: src.channel });
    await setCooldown({ sb, src, nowSec, kind: "bad_shape", trace });
    return { ...empty, failure: "bad_shape" };
  }
  const existing = new Set();
  const ids = norm.rows.map((r) => r.extMsgId);
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await sb.from("channel_updates").select("ext_msg_id").in("ext_msg_id", ids.slice(i, i + 100));
    if (error) {
      // Which messages are new cannot be proven: write nothing this run (the unique index would still protect, but a blind write is not "fail closed").
      trace.push({ step: "wapito-existing-read-fail", channel: src.channel, error: String(error.message || error) });
      await setCooldown({ sb, src, nowSec, kind: "server", trace });
      return { ...empty, errors: 1, skipped: norm.skipped, failure: "db_read" };
    }
    for (const r of (data || [])) existing.add(String(r.ext_msg_id));
  }
  // Public channel: the same message may already have been posted by hand (rows without an external id). An exact text match
  // (whitespace-collapsed) is a duplicate, never a second public post. The stored text is not altered by this comparison.
  const manual = new Set();
  if (wapitoRowStatus(src.channel) === "live") {
    const { data, error } = await sb.from("channel_updates").select("text").eq("channel", src.channel).is("ext_msg_id", null).limit(2000);
    if (error) {
      trace.push({ step: "wapito-manual-read-fail", channel: src.channel, error: String(error.message || error) });
      await setCooldown({ sb, src, nowSec, kind: "server", trace });
      return { ...empty, errors: 1, skipped: norm.skipped, failure: "db_read" };
    }
    for (const r of (data || [])) manual.add(String(r.text || "").replace(/\s+/g, " ").trim());
  }
  const fresh = norm.rows.filter((r) => !existing.has(r.extMsgId) && !manual.has(r.text.replace(/\s+/g, " ").trim()));
  const batch = fresh.slice(0, WAPITO_MAX_INSERTS_PER_RUN);
  const deferred = fresh.length - batch.length;
  let ingested = 0, duplicates = norm.rows.length - fresh.length, errors = 0;
  const brand = src.display_name || src.label || "קוד המציאות";
  for (const r of batch) {
    const { credit, basis } = wapitoCredit(r, brand);
    // Community display = status 'live' for owner-designated public channels (cu_public_read), private for any other channel. The group-source intake marker stays
    // closed and no contributor, media, proof or research object is created: promotion to the research tree remains a separate gated step.
    const ins = await sb.from("channel_updates").insert({
      channel: src.channel, text: r.text, image_url: null, source: "auto", credit, contributor_id: null,
      group_source_intake_public: false, priority: src.priority ?? 50, status: wapitoRowStatus(src.channel), ext_msg_id: r.extMsgId, created_at: r.createdAt,
    });
    if (!ins.error) { ingested++; trace.push({ step: "wapito-insert", ext: r.extMsgId, creditBasis: basis, avneiRonenByline: r.avneiRonen }); continue; }
    if (ins.error.code === "23505") { duplicates++; continue; }
    errors++;
    trace.push({ step: "wapito-insert-fail", ext: r.extMsgId, error: String(ins.error.message || ins.error).slice(0, 200) });
  }
  if (errors || deferred) {
    await setCooldown({ sb, src, nowSec, kind: "server", trace });
  } else {
    const { error } = await sb.from("channel_ingest_sources").update({ last_run_at: new Date(nowSec * 1000).toISOString() }).eq("id", src.id);
    if (error) trace.push({ step: "wapito-last-run-fail", channel: src.channel, error: String(error.message || error) });
  }
  trace.push({ step: "wapito-done", channel: src.channel, read: norm.total, usable: norm.rows.length, ingested, duplicates, errors, deferred, skipped: norm.skipped });
  return { ingested, duplicates, errors, deferred, skipped: norm.skipped, failure: null };
}

/** All enabled provider='wapito' sources that are due. A failure of one never stops the others or touches Green. */
export async function runWapitoSources({ sb, nowSec, force = false, trace = [], env = {}, fetchImpl = fetch }) {
  const summary = { sources: 0, ingested: 0, duplicates: 0, errors: 0, deferred: 0, failures: [], skipped: {} };
  let rows = [];
  try {
    const { data, error } = await sb.from("channel_ingest_sources").select("*").eq("enabled", true);
    if (error) throw error;
    rows = (data || []).filter((s) => providerOf(s) === WAPITO_PROVIDER);
  } catch (e) { trace.push({ step: "wapito-sources-fail", error: String(e).slice(0, 200) }); return summary; }
  for (const src of rows) {
    try {
      const r = await ingestWapitoSource({ sb, src, nowSec, force, trace, env, fetchImpl });
      if (!r) continue;
      summary.sources++;
      summary.ingested += r.ingested; summary.duplicates += r.duplicates; summary.errors += r.errors; summary.deferred += r.deferred;
      if (r.failure) summary.failures.push(`${src.channel}:${r.failure}`);
      for (const [k, v] of Object.entries(r.skipped || {})) summary.skipped[k] = (summary.skipped[k] || 0) + Number(v);
    } catch (e) {
      summary.failures.push(`${src.channel}:throw`);
      trace.push({ step: "wapito-src-throw", channel: src.channel, error: String(e).slice(0, 200) });
    }
  }
  return summary;
}

/** Read-only shape report for ONE Wapito source: field names and counts only. No text, no ids, no writes, never touches last_run_at. */
export async function probeWapitoSource({ sb, channel, nowSec, env = {}, fetchImpl = fetch }) {
  const { data } = await sb.from("channel_ingest_sources").select("*").eq("channel", channel).maybeSingle();
  if (!data || providerOf(data) !== WAPITO_PROVIDER) return { status: 404, body: { error: "wapito_source_not_found" } };
  const res = await fetchWapitoMessages(fetchOpts(env, data.chat_id, fetchImpl));
  if (!res.ok) return { status: 200, body: { ok: false, httpStatus: res.status, failure: res.failure?.kind || "unknown" } };
  const shape = describeWapitoShape(res.payload, { nowSec });
  const norm = normalizeWapitoMessages(res.payload, { chatId: data.chat_id, nowSec });
  return { status: 200, body: { ok: true, httpStatus: res.status, shape, normalized: { ok: norm.ok, usable: norm.rows.length, skipped: norm.skipped } } };
}
