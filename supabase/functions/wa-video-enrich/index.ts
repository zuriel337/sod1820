// wa-video-enrich — enriches public WhatsApp video channels without changing source truth.
// Automatic flow: caption -> nearby channel context -> thumbnail vision -> grounded SEO metadata.
// Full-video STT exists only behind explicit allow_stt=true and NEVER runs from cron (video_transcription_law v1 §2: the source
// transcript comes from text/captions, not from audio; an automatic transcript waits for a ZURIEL decision on that contract).
// By the Open Index Law (ZURIEL 24.11.2026) an "אור הגאולה" item without a source title gets one automatically from what it
// shows (thumbnail or image vision), so that it opens to search. The title is presentation metadata only, never a finding.
// Protected by FB_ADMIN_KEY. OPENAI_API_KEY is retrieved through a service-role-only RPC.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { MAX_STT_BYTES, mediaExtension, transcribeBlob } from "../_shared/sttTranscribe.js";
import { analyzeVideoSemanticMap, semanticMapRpcArgs } from "../_shared/videoSemanticMap.js";
import { captionTitle, isMeaningfulTitle, orGeulaIntakeUpdate, orGeulaItemKind } from "../_shared/orGeulaSourceTitle.js";
import { loadTzviAutomationPolicy } from "../_shared/waWriterIdentity.js";

const ADMIN_KEY = (Deno.env.get("FB_ADMIN_KEY") || "").trim();
const ANTHROPIC_KEY = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const MODEL = (Deno.env.get("FAST_MODEL") || "claude-haiku-4-5").trim();
const SITE_URL = "https://sod1820.co.il";
const VIDEO_RE = /\.(mp4|mov|webm|m4v)(?:[?#]|$)/i;
const GENERIC = new Set(["", "🎬 עדכון וידאו", "📷 עדכון"]);
const PUBLIC_VIDEO_CHANNELS = ["or-geula", "torat-haremez"];

const sb = createClient(SB_URL, SB_KEY);

type VideoTrace = { traceId: string; rootSpanId: string; startedAt: string; inputHash: string };
async function videoHash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value || ""));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function beginVideoTrace(body: any): Promise<VideoTrace | null> {
  try {
    const traceId = crypto.randomUUID();
    const rootSpanId = crypto.randomUUID();
    const startedAt = new Date().toISOString();
    const inputHash = await videoHash(JSON.stringify({
      row_id: cleanText(body?.row_id),
      allow_stt: body?.allow_stt === true,
      limit: Math.max(1, Math.min(10, Number(body?.limit || 4))),
    }));
    const { data, error } = await sb.rpc("op_trace_begin_v1", {
      p_trace_id: traceId,
      p_root_span_id: rootSpanId,
      p_context: {
        capability: "wa-video-enrich",
        surface: "edge:wa-video-enrich",
        channel: "whatsapp",
        locale: "he",
        identity_class: "service",
        subject_ref: "video-enrichment-batch",
        owner_ref: "research_strategy_layer_law v17 + system_suggestions_law v5",
        root_name: "wa-video-enrich",
        replay: { inputRef: "sha256:" + inputHash },
      },
      p_started_at: startedAt,
    });
    if (error || !data) return null;
    return { traceId, rootSpanId, startedAt, inputHash };
  } catch { return null; }
}
async function recordVideoSpan(t: VideoTrace | null, opts: any) {
  if (!t) return;
  try {
    await sb.rpc("op_trace_record_span_v1", {
      p_trace_id: t.traceId,
      p_span_id: opts.spanId,
      p_parent_span_id: opts.parentSpanId || t.rootSpanId,
      p_kind: opts.kind,
      p_name: opts.name,
      p_started_at: opts.startedAt,
      p_ended_at: opts.endedAt,
      p_outcome: opts.outcome,
      p_detail: opts.detail || {},
    });
  } catch { /* trace is observational only */ }
}
async function finishVideoTrace(t: VideoTrace | null, outcome: string, stopReason: string | null = null) {
  if (!t) return;
  try {
    await sb.rpc("op_trace_finish_v1", {
      p_trace_id: t.traceId,
      p_root_span_id: t.rootSpanId,
      p_outcome: outcome,
      p_ended_at: new Date().toISOString(),
      p_stop_reason: stopReason,
    });
  } catch { /* trace is observational only */ }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

function cleanText(v: unknown): string {
  return String(v || "").replace(/\s+/g, " ").trim();
}

function isGeneric(v: unknown): boolean {
  return GENERIC.has(cleanText(v));
}

function validHebrewValue(v: unknown): string | null {
  const s = cleanText(v);
  if (!s || !/[א-ת]/u.test(s)) return null;
  const low = s.toLowerCase();
  if (["string", "string|null", "null", "undefined", "speaker", "title"].includes(low)) return null;
  return s;
}

function validTopics(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v
    .map((x: unknown) => validHebrewValue(x))
    .filter((x): x is string => !!x))]
    .slice(0, 5);
}

function fallbackSpeaker(text: string): string | null {
  const compact = cleanText(text);
  const patterns = [
    /(?:הרב|רבי|המקובל הרב|הרה"ג)\s+([א-ת][א-ת"'׳״\- ]{2,45})/u,
    /(?:ד"ר|דוקטור)\s+([א-ת][א-ת"'׳״\- ]{2,45})/u,
  ];
  for (const re of patterns) {
    const m = compact.match(re);
    if (m?.[1]) return cleanText(m[1]).replace(/[,:;.!?].*$/, "").slice(0, 60);
  }
  return null;
}

function fallbackTitle(text: string): string | null {
  const t = cleanText(text).replace(/^[-–—:;,\.\s]+/, "");
  if (!t) return null;
  const first = t.split(/[.!?\n]/)[0]?.trim() || t;
  return first.slice(0, 90);
}

function imageMediaType(url: string): string {
  const u = String(url || "").toLowerCase().split("?")[0];
  if (u.endsWith(".png")) return "image/png";
  if (u.endsWith(".webp")) return "image/webp";
  if (u.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function nearbyContext(row: any, holdForManual: (row: any) => boolean): Promise<string | null> {
  try {
    const t = new Date(row.created_at).getTime();
    if (!Number.isFinite(t)) return null;
    const from = new Date(t - 20_000).toISOString();
    const to = new Date(t + 20_000).toISOString();

    let q = sb.from("channel_updates")
      .select("id,text,created_at,credit,source,contributor_id")
      .eq("channel", row.channel)
      .neq("id", row.id)
      .gte("created_at", from)
      .lte("created_at", to)
      .order("created_at", { ascending: true })
      .limit(12);

    if (row.credit) q = q.eq("credit", row.credit);

    const { data, error } = await q;
    if (error) return null;

    const candidates = (data || []).filter(x => !holdForManual(x))
      .map((x: any) => ({ ...x, clean: cleanText(x.text) }))
      .filter((x: any) => x.clean && !GENERIC.has(x.clean));

    if (!candidates.length) return null;

    candidates.sort((a: any, b: any) =>
      Math.abs(new Date(a.created_at).getTime() - t) -
      Math.abs(new Date(b.created_at).getTime() - t)
    );

    const best = candidates[0];
    const delta = Math.abs(new Date(best.created_at).getTime() - t);
    return delta <= 20_000 ? best.clean : null;
  } catch {
    return null;
  }
}

async function thumbnailMetadataTraced(row: any, opTrace: VideoTrace | null = null, parentSpanId: string | null = null, subject = "video thumbnail"): Promise<{ speaker: string | null; title: string | null; topics: string[] } | null> {
  if (!ANTHROPIC_KEY || !row?.thumb_url) return null;
  try {
    const r = await fetch(row.thumb_url);
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 1_500_000) return null;

    const b64 = toBase64(buf);
    const prompt =
      `Analyze this ${subject} only. Return strict JSON only: ` +
      '{"speaker":string|null,"title":string|null,"topics":string[]}. ' +
      "Do not identify anyone from their face. speaker may be set only when the exact Hebrew name is visibly written. " +
      `title must describe only text/scene visibly supported by the ${subject}, in concise Hebrew, 20-90 characters. ` +
      "topics: 0-5 short Hebrew labels visibly supported. No prophecy, hidden meaning, diagnosis, or inference about anything not shown. " +
      "If there is not enough evidence for a useful title, title=null.";

    const modelSpanId = crypto.randomUUID();
    const modelStartedAt = new Date().toISOString();
    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": ANTHROPIC_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 260,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: imageMediaType(row.thumb_url), data: b64 } },
          { type: "text", text: prompt },
        ] }],
      }),
    });
    const modelEndedAt = new Date().toISOString();
    if (!resp.ok) {
      await recordVideoSpan(opTrace, {
        spanId: modelSpanId, parentSpanId, kind: "model_call", name: "wa-video-enrich:thumbnail-metadata",
        startedAt: modelStartedAt, endedAt: modelEndedAt, outcome: "provider_error",
        detail: {
          capability: "wa-video-enrich:thumbnail-metadata", owner_ref: "research_strategy_layer_law v17",
          provider: "anthropic", model: MODEL, output_use: "not_applicable",
          stop_reason: "anthropic_" + resp.status,
          resources: { api_calls: 1, latency_ms: Math.max(0, Date.parse(modelEndedAt) - Date.parse(modelStartedAt)) },
          cost: { certainty: "unknown" },
          replay: { inputRef: "sha256:" + (opTrace?.inputHash || "") },
          privacy: { redactionApplied: true, rawPrivatePayloadLogged: false },
        },
      });
      return null;
    }

    const data = await resp.json();
    await recordVideoSpan(opTrace, {
      spanId: modelSpanId, parentSpanId, kind: "model_call", name: "wa-video-enrich:thumbnail-metadata",
      startedAt: modelStartedAt, endedAt: modelEndedAt, outcome: "success",
      detail: {
        capability: "wa-video-enrich:thumbnail-metadata", owner_ref: "research_strategy_layer_law v17",
        provider: "anthropic", model: MODEL, output_use: "used",
        resources: {
          input_tokens: data?.usage?.input_tokens ?? null, output_tokens: data?.usage?.output_tokens ?? null,
          api_calls: 1, latency_ms: Math.max(0, Date.parse(modelEndedAt) - Date.parse(modelStartedAt)),
        },
        cost: { certainty: "unknown" },
        replay: { inputRef: "sha256:" + (opTrace?.inputHash || "") },
        privacy: { redactionApplied: true, rawPrivatePayloadLogged: false },
      },
    });
    await logTokens(data?.usage, opTrace, modelSpanId);

    const raw = (data?.content || []).find((x: any) => x?.type === "text")?.text || "";
    const m = String(raw).match(/\{[\s\S]*\}/);
    if (!m) return null;

    const p = JSON.parse(m[0]);
    const title = validHebrewValue(p?.title);
    const speaker = validHebrewValue(p?.speaker);
    const topics = validTopics(p?.topics);

    if (!title) return null;
    return {
      title: title.slice(0, 100),
      speaker: speaker ? speaker.slice(0, 80) : null,
      topics,
    };
  } catch {
    return null;
  }
}

async function thumbnailMetadata(row: any): Promise<{ speaker: string | null; title: string | null; topics: string[] } | null> {
  return await thumbnailMetadataTraced(row, null, null);
}

async function getOpenAiKey(): Promise<string> {
  const { data, error } = await sb.rpc("wa_video_enrich_openai_key");
  if (error) throw new Error("openai_key_rpc:" + error.message);
  const key = String(data || "").trim();
  if (key.length < 20) throw new Error("openai_key_missing");
  return key;
}

async function saveTranscript(row: any, transcript: string, title: string | null = null) {
  const videoKey = `${row.channel || "video"}:${row.id}`;
  const { error } = await sb.from("video_transcripts").upsert({
    video_key: videoKey,
    video_id: null,
    yt: null,
    source_url: row.image_url,
    title,
    lang: "he",
    transcript,
    summary: null,
    is_original: true,
    translated_by: "openai:gpt-transcribe",
    model: "gpt-transcribe",
    status: "published",
  }, { onConflict: "video_key,lang" });
  if (error) throw new Error("transcript_upsert:" + error.message);
}

async function transcribe(row: any, opTrace: VideoTrace | null = null, parentSpanId: string | null = null): Promise<string> {
  const key = await getOpenAiKey();
  const media = await fetch(row.image_url);
  if (!media.ok) throw new Error(`media_fetch_${media.status}`);
  const blob = await media.blob();
  if (!blob.size) throw new Error("media_empty");
  if (blob.size > MAX_STT_BYTES) throw new Error(`media_too_large:${blob.size}`);

  const url = String(row.image_url || "");
  const ext = mediaExtension(url);
  const type = blob.type || (ext === "webm" ? "video/webm" : "video/mp4");
  const spanId = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  // Public WhatsApp video channels are Hebrew by channel contract: language is DECLARED, not detected.
  const stt = await transcribeBlob({ key, blob, filename: `${row.channel || "video"}-${row.id}.${ext}`, type, language: "he" });
  const endedAt = new Date().toISOString();
  const r = { ok: stt.ok, status: stt.status };
  await recordVideoSpan(opTrace, {
    spanId, parentSpanId, kind: "tool_call", name: "wa-video-enrich:openai-transcribe",
    startedAt, endedAt, outcome: r.ok ? "success" : "provider_error",
    detail: {
      capability: "wa-video-enrich:transcribe", owner_ref: "research_strategy_layer_law v17",
      provider: "openai", model: "gpt-transcribe", output_use: r.ok ? "used" : "not_applicable",
      stop_reason: r.ok ? null : "openai_" + r.status,
      resources: { api_calls: 1, media_bytes: blob.size, latency_ms: Math.max(0, Date.parse(endedAt) - Date.parse(startedAt)) },
      cost: { certainty: "unknown" },
      replay: { inputRef: "sha256:" + (opTrace?.inputHash || "") },
      privacy: { redactionApplied: true, rawPrivatePayloadLogged: false },
    },
  });
  if (!stt.ok) throw new Error(stt.error || `stt_${stt.status}`);
  const transcript = cleanText(stt.text);
  if (!transcript) throw new Error("stt_empty");
  await saveTranscript(row, transcript, null);
  return transcript;
}

async function logTokens(usage: any, opTrace: VideoTrace | null = null, spanId: string | null = null, kind = "metadata") {
  if (!usage) return null;
  try {
    const row = {
      source: "wa-video-enrich",
      kind,
      model: MODEL,
      input_tokens: Number(usage?.input_tokens || 0),
      output_tokens: Number(usage?.output_tokens || 0),
      trace_id: opTrace?.traceId || null,
      span_id: opTrace?.traceId && spanId ? spanId : null,
    };
    let { data, error } = await sb.from("ai_token_log").insert(row).select("id").maybeSingle();
    if (error) {
      ({ data, error } = await sb.from("ai_token_log").insert({
        source: "wa-video-enrich", kind, model: MODEL,
        input_tokens: row.input_tokens, output_tokens: row.output_tokens,
      }).select("id").maybeSingle());
    }
    if (error) return null;
    const id = Number(data?.id) || null;
    if (id && opTrace && spanId) {
      try {
        await sb.rpc("op_trace_link_ai_cost_v1", {
          p_trace_id: opTrace.traceId,
          p_span_id: spanId,
          p_ai_token_log_id: id,
        });
      } catch { /* cost linkage must not block enrichment */ }
    }
    return id;
  } catch { return null; }
}

async function aiMetadata(text: string, opTrace: VideoTrace | null = null, parentSpanId: string | null = null): Promise<{ speaker: string | null; title: string | null; topics: string[] }> {
  const fallback = { speaker: fallbackSpeaker(text), title: fallbackTitle(text), topics: [] as string[] };
  if (!ANTHROPIC_KEY || !cleanText(text)) return fallback;

  const system =
    "You enrich video metadata for SOD1820. Use ONLY the supplied caption/transcript. " +
    "Never invent identities, facts, prophecies, or claims. Return strict JSON only: " +
    '{"speaker":string|null,"title":string|null,"topics":string[]}. ' +
    "speaker: only if the source explicitly identifies the person as the speaker/teacher/interviewee; copy the exact Hebrew spelling from the source, never translate or transliterate; otherwise null. " +
    "title: concise factual Hebrew title, 25-90 characters, describing what is actually said; no clickbait; otherwise null. " +
    "topics: 0-5 short Hebrew topic labels explicitly supported by the source; no inferred ideology, diagnosis, prophecy, or hidden meaning.";

  const modelSpanId = crypto.randomUUID();
  const modelStartedAt = new Date().toISOString();
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": ANTHROPIC_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 220,
      system,
      messages: [{ role: "user", content: cleanText(text).slice(0, 7000) }],
    }),
  });
  const modelEndedAt = new Date().toISOString();
  if (!r.ok) {
    await recordVideoSpan(opTrace, {
      spanId: modelSpanId, parentSpanId, kind: "model_call", name: "wa-video-enrich:text-metadata",
      startedAt: modelStartedAt, endedAt: modelEndedAt, outcome: "provider_error",
      detail: {
        capability: "wa-video-enrich:text-metadata", owner_ref: "research_strategy_layer_law v17",
        provider: "anthropic", model: MODEL, output_use: "not_applicable", stop_reason: "anthropic_" + r.status,
        resources: { api_calls: 1, latency_ms: Math.max(0, Date.parse(modelEndedAt) - Date.parse(modelStartedAt)) },
        cost: { certainty: "unknown" }, replay: { inputRef: "sha256:" + (opTrace?.inputHash || "") },
        privacy: { redactionApplied: true, rawPrivatePayloadLogged: false },
      },
    });
    return fallback;
  }
  const data = await r.json();
  await recordVideoSpan(opTrace, {
    spanId: modelSpanId, parentSpanId, kind: "model_call", name: "wa-video-enrich:text-metadata",
    startedAt: modelStartedAt, endedAt: modelEndedAt, outcome: "success",
    detail: {
      capability: "wa-video-enrich:text-metadata", owner_ref: "research_strategy_layer_law v17",
      provider: "anthropic", model: MODEL, output_use: "used",
      resources: {
        input_tokens: data?.usage?.input_tokens ?? null, output_tokens: data?.usage?.output_tokens ?? null,
        api_calls: 1, latency_ms: Math.max(0, Date.parse(modelEndedAt) - Date.parse(modelStartedAt)),
      },
      cost: { certainty: "unknown" }, replay: { inputRef: "sha256:" + (opTrace?.inputHash || "") },
      privacy: { redactionApplied: true, rawPrivatePayloadLogged: false },
    },
  });
  await logTokens(data?.usage, opTrace, modelSpanId);
  const out = (data?.content || []).find((x: any) => x?.type === "text")?.text || "";
  const m = String(out).match(/\{[\s\S]*\}/);
  if (!m) return fallback;
  try {
    const p = JSON.parse(m[0]);
    const speaker = validHebrewValue(p?.speaker) || fallback.speaker;
    const title = validHebrewValue(p?.title) || fallback.title;
    const topics = validTopics(p?.topics);
    return {
      speaker: speaker ? speaker.slice(0, 80) : null,
      title: title ? title.slice(0, 100) : null,
      topics,
    };
  } catch {
    return fallback;
  }
}

async function mapGroundedVideoText(
  row: any,
  text: string,
  title: string | null,
  enrichmentSource: string,
  opTrace: VideoTrace | null = null,
  parentSpanId: string | null = null,
) {
  // Only text that belongs to THIS video can seed its semantic map. Neighbor context and
  // thumbnail vision may help presentation metadata, but they are not source transcripts.
  if (!["caption", "stt"].includes(enrichmentSource) || !cleanText(text)) {
    return { ok: false, skipped: "no_video_owned_text_for_semantic_map" };
  }
  const videoKey = `${row.channel || "video"}:${row.id}`;
  const spanId = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  const analyzed = await analyzeVideoSemanticMap({
    text,
    title,
    videoKey,
    mediaUrl: String(row.image_url || ""),
    posterUrl: String(row.thumb_url || ""),
    sourceLang: enrichmentSource === "stt" ? "he" : null,
    mappingBasis: enrichmentSource === "stt" ? "stt_original" : "source_caption",
    completeness: enrichmentSource === "stt" ? "full" : "partial",
    anthropicKey: ANTHROPIC_KEY,
    model: MODEL,
  });
  const endedAt = new Date().toISOString();

  await recordVideoSpan(opTrace, {
    spanId, parentSpanId, kind: "model_call", name: "wa-video-enrich:semantic-map",
    startedAt, endedAt, outcome: analyzed.ok ? "success" : "failed_with_reason",
    detail: {
      capability: "video-semantic-map", owner_ref: "research_intake_foundation_contract_law + reality_graph_law",
      provider: "anthropic", model: MODEL, output_use: analyzed.ok ? "used" : "not_applicable",
      stop_reason: analyzed.ok ? null : analyzed.error,
      resources: {
        input_tokens: analyzed.usage?.input_tokens ?? null,
        output_tokens: analyzed.usage?.output_tokens ?? null,
        api_calls: 1,
        latency_ms: Math.max(0, Date.parse(endedAt) - Date.parse(startedAt)),
      },
      cost: { certainty: "unknown" },
      replay: { inputRef: "sha256:" + (opTrace?.inputHash || "") },
      privacy: { redactionApplied: true, rawPrivatePayloadLogged: false },
    },
  });
  if (!analyzed.ok || !analyzed.map) return analyzed;
  await logTokens(analyzed.usage, opTrace, spanId, "semantic_map");

  const args = semanticMapRpcArgs(analyzed, { sourceRef: `video:${videoKey}` });
  const { data, error } = await sb.rpc("research_video_semantic_map_save_v1", args);
  if (error) return { ok: false, error: "semantic_map_save:" + error.message };
  return {
    ok: data?.ok === true,
    persisted: data || null,
    map_key: analyzed.map.map_key,
    anchors: analyzed.map.anchors.length,
    completeness: analyzed.map.completeness,
  };
}

// ZURIEL 24.11.2026: the automation titles only items that arrive from now on; the items from before are titled once, by an
// explicit run ({"backfill_or_geula": true}). The scheduled run never reaches back before this moment.
const OR_GEULA_AUTO_SINCE = "2026-11-24T17:15:00Z";

// Supabase image transformation keeps an "אור הגאולה" image under the vision size limit; the original is the fallback.
function visionImageUrl(url: string): string {
  return String(url || "").replace("/storage/v1/object/public/", "/storage/v1/render/image/public/").replace(/(\?.*)?$/, "?width=1024&quality=70");
}

// An "אור הגאולה" image (not a video) without a source title: the caption decides first (no write of a title, the page reads it);
// otherwise a vision title from the image itself. A title that is not a title (URL, placeholder) is never written.
async function enrichOrGeulaImage(row: any, opTrace: VideoTrace | null = null) {
  if (captionTitle(row.text)) {
    const { error } = await sb.from("channel_updates").update({ enrichment_status: "source_title", enrichment_source: "caption" }).eq("id", row.id);
    return { id: row.id, ok: !error, kind: "image", enrichment_source: "caption", error: error?.message || null };
  }
  let meta = await thumbnailMetadataTraced({ ...row, thumb_url: visionImageUrl(row.image_url) }, opTrace, null, "image");
  if (!meta?.title) meta = await thumbnailMetadataTraced({ ...row, thumb_url: row.image_url }, opTrace, null, "image");
  const title = meta?.title && isMeaningfulTitle(meta.title) ? meta.title : null;
  const updates = title
    ? { seo_title: title, topics: meta?.topics || [], enrichment_status: "enriched", enrichment_source: "image_vision", enriched_at: new Date().toISOString() }
    : { enrichment_status: "seo_held", enrichment_source: "ai_unresolved" };
  const { error } = await sb.from("channel_updates").update(updates).eq("id", row.id);
  return { id: row.id, ok: !!title && !error, kind: "image", seo_title: title, enrichment_source: updates.enrichment_source, error: error?.message || null };
}

async function enrichRow(row: any, holdForManual: (row: any) => boolean, allowStt = false, opTrace: VideoTrace | null = null, itemSpanId: string | null = null, allowAi = false) {
  if (holdForManual(row)) return { id: row.id, ok: false, skipped: "manual_research_required" };
  // Open Index Law (ZURIEL 24.11.2026): "אור הגאולה" titles itself from what it shows. A transcript only on explicit allow_stt
  // (video_transcription_law v1 §2), never automatically.
  const autoTitle = row?.channel === "or-geula";
  const sttOk = allowStt;
  const aiOk = allowAi || autoTitle;
  if (autoTitle && row?.image_url && !VIDEO_RE.test(String(row.image_url))) return await enrichOrGeulaImage(row, opTrace);
  if (!row?.id || !PUBLIC_VIDEO_CHANNELS.includes(row.channel) || !VIDEO_RE.test(String(row.image_url || ""))) {
    return { id: row?.id || null, ok: false, skipped: "not_supported_public_video_channel" };
  }

  const canonical = row.channel === "or-geula"
    ? `${SITE_URL}/or-geula/video/${row.id}`
    : (row.link_url || null);
  const updates: Record<string, unknown> = {};
  if (row.channel === "or-geula" && row.link_url !== canonical) updates.link_url = canonical;

  // For "אור הגאולה" a caption that is not a title ("🙏", a bare link) counts as generic: the video itself is read instead.
  const generic = isGeneric(row.text) || (row.channel === "or-geula" && !captionTitle(row.text));
  let basis = cleanText(row.text);
  let transcript: string | null = null;
  let meta: { speaker: string | null; title: string | null; topics: string[] } | null = null;
  let enrichmentSource = "caption";

  // #1448 (ZURIEL 24.11.2026): an "אור הגאולה" title comes from the source first. A meaningful title set at intake is kept as is;
  // the caption comes next; only without either does the AI derive one from the video (Open Index Law, same day).
  if (row.channel === "or-geula" && isMeaningfulTitle(row.seo_title)) {
    meta = { speaker: null, title: String(row.seo_title).trim(), topics: Array.isArray(row.topics) ? row.topics : [] };
    enrichmentSource = "source_title";
  } else if (row.channel === "or-geula" && !generic && captionTitle(row.text)) {
    meta = { speaker: null, title: captionTitle(row.text), topics: [] };
    enrichmentSource = "caption";
  } else if (row.channel === "or-geula" && generic && !aiOk) {
    updates.enrichment_status = "seo_held";
    updates.enrichment_source = "no_source_title";
    const { error: heldError } = await sb.from("channel_updates").update(updates).eq("id", row.id);
    return { id: row.id, ok: false, skipped: "seo_held_no_source_title", mark_error: heldError?.message || null };
  }

  if (generic && !meta) {
    const neighbor = await nearbyContext(row, holdForManual);
    if (neighbor) {
      basis = neighbor;
      enrichmentSource = "neighbor_context";
      meta = await aiMetadata(basis, opTrace, null);
    } else {
      meta = opTrace
        ? await thumbnailMetadataTraced(row, opTrace, null)
        : await thumbnailMetadata(row);
      if (meta?.title) {
        enrichmentSource = "thumbnail_vision";
      } else if (sttOk) {
        try {
          transcript = await transcribe(row, opTrace, null);
          basis = transcript;
          enrichmentSource = "stt";
          meta = await aiMetadata(basis, opTrace, null);
        } catch (e) {
          updates.enrichment_status = "retry_stt";
          updates.enrichment_source = "stt";
          const { error: markError } = await sb.from("channel_updates").update(updates).eq("id", row.id);
          return {
            id: row.id,
            ok: false,
            retryable: true,
            stage: "stt",
            error: String((e as Error)?.message || e),
            mark_error: markError?.message || null,
          };
        }
      } else if (autoTitle) {
        // No title from the thumbnail and no transcript without an explicit request: held once, never retried in a loop.
        updates.enrichment_status = "seo_held";
        updates.enrichment_source = "ai_unresolved";
        const { error: heldError } = await sb.from("channel_updates").update(updates).eq("id", row.id);
        return { id: row.id, ok: false, skipped: "seo_held_no_visual_title", mark_error: heldError?.message || null };
      } else {
        updates.enrichment_status = "retry_stt";
        updates.enrichment_source = "thumbnail_unresolved";
        const { error: markError } = await sb.from("channel_updates").update(updates).eq("id", row.id);
        return {
          id: row.id,
          ok: false,
          retryable: true,
          stage: "needs_stt",
          error: "no_grounded_caption_or_thumbnail_metadata",
          mark_error: markError?.message || null,
        };
      }
    }
  }

  if (!meta && row.channel === "or-geula" && !aiOk) {
    const sourceTitle = captionTitle(row.text);
    if (!sourceTitle) {
      updates.enrichment_status = "seo_held";
      updates.enrichment_source = "no_source_title";
      const { error: heldError } = await sb.from("channel_updates").update(updates).eq("id", row.id);
      return { id: row.id, ok: false, skipped: "seo_held_no_source_title", mark_error: heldError?.message || null };
    }
    meta = { speaker: null, title: sourceTitle, topics: [] };
    enrichmentSource = "caption";
  }
  if (!meta) meta = await aiMetadata(basis, opTrace, null);
  const title = meta.title || fallbackTitle(basis);
  // A URL, a placeholder or an emoji is never written as an "אור הגאולה" title (found live: "https://youtu" from neighbor context).
  if (row.channel === "or-geula" && !isMeaningfulTitle(title)) {
    updates.enrichment_status = "seo_held";
    updates.enrichment_source = "ai_unresolved";
    const { error: heldError } = await sb.from("channel_updates").update(updates).eq("id", row.id);
    return { id: row.id, ok: false, skipped: "seo_held_ai_unresolved", mark_error: heldError?.message || null };
  }
  // Mapping is best-effort and never blocks ordinary video enrichment. It is saved once,
  // private/candidate, through the existing Research Intake home.
  const semanticMap = await mapGroundedVideoText(row, basis, title, enrichmentSource, opTrace, itemSpanId)
    .catch((e) => ({ ok: false, error: String((e as Error)?.message || e) }));

  if (row.speaker == null && meta.speaker) updates.speaker = meta.speaker;
  if (title) updates.seo_title = title;
  updates.topics = meta.topics || [];
  updates.enrichment_status = "enriched";
  updates.enrichment_source = enrichmentSource;
  updates.enriched_at = new Date().toISOString();

  if (transcript && title) {
    try {
      await sb.from("video_transcripts")
        .update({ title })
        .eq("video_key", `${row.channel || "video"}:${row.id}`)
        .eq("lang", "he");
    } catch { /* noop */ }
  }

  const { error } = await sb.from("channel_updates").update(updates).eq("id", row.id);
  if (error) return { id: row.id, ok: false, stage: "update", error: error.message };

  return {
    id: row.id,
    ok: true,
    canonical,
    generic_before: generic,
    transcribed: !!transcript,
    speaker: meta.speaker || null,
    seo_title: title || null,
    topics: meta.topics || [],
    enrichment_source: enrichmentSource,
    semantic_map: semanticMap,
  };
}

Deno.serve(async (req) => {
  if (!ADMIN_KEY) return json({ error: "not_configured" }, 503);
  if (req.headers.get("x-fb-admin-key") !== ADMIN_KEY) return json({ error: "forbidden" }, 403);
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  let body: any = {};
  try { body = await req.json(); } catch { /* empty body = backfill */ }
  const opTrace = await beginVideoTrace(body);

  const rowId = cleanText(body?.row_id);
  const allowStt = body?.allow_stt === true;
  const allowAi = body?.allow_ai === true;
  // The or-geula rounds below: from OR_GEULA_AUTO_SINCE on a scheduled run, every item on an explicit backfill run.
  const since = body?.backfill_or_geula === true ? null : OR_GEULA_AUTO_SINCE;
  const sinceClause = since ? `,created_at.gte.${since}` : "";
  const limit = Math.max(1, Math.min(10, Number(body?.limit || 4)));
  const holdForManual = await loadTzviAutomationPolicy(sb);

  let rows: any[] = [];
  const youtubeResults: any[] = [];
  if (rowId) {
    const { data, error } = await sb.from("channel_updates")
      .select("id,channel,text,image_url,thumb_url,speaker,link_url,seo_title,topics,enrichment_status,created_at,credit,source,contributor_id")
      .eq("id", rowId)
      .maybeSingle();
    if (error) {
      await finishVideoTrace(opTrace, "failed_with_reason", "row_lookup_failed");
      return json({ error: "row_lookup_failed", detail: error.message }, 500);
    }
    if (data) rows = [data];
  } else {
    const { data, error } = await sb.from("channel_updates")
      .select("id,channel,text,image_url,thumb_url,speaker,link_url,seo_title,topics,enrichment_status,created_at,credit,source,contributor_id")
      .in("channel", PUBLIC_VIDEO_CHANNELS)
      .eq("status", "live")
      .ilike("image_url", "%.mp4%")
      // Open Index Law: an "אור הגאולה" video waiting for a title (held at intake, or a thumbnail that gave none) is taken up again —
      // once. A transcript that failed (retry_stt/stt) or an AI that found no title (seo_held/ai_unresolved) is not retried here.
      .or(`enrichment_status.eq.pending,and(channel.eq.or-geula,enrichment_status.eq.seo_held,enrichment_source.eq.no_source_title${sinceClause}),and(channel.eq.or-geula,enrichment_status.eq.retry_stt,enrichment_source.eq.thumbnail_unresolved${sinceClause})`)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      await finishVideoTrace(opTrace, "failed_with_reason", "batch_lookup_failed");
      return json({ error: "batch_lookup_failed", detail: error.message }, 500);
    }
    rows = data || [];
    // "אור הגאולה" images without a title: pending (before the intake titling) or held at intake, with no seo_title yet.
    let images = sb.from("channel_updates")
      .select("id,channel,text,image_url,thumb_url,speaker,link_url,seo_title,topics,enrichment_status,created_at,credit,source,contributor_id")
      .eq("channel", "or-geula")
      .eq("status", "live")
      .not("image_url", "is", null)
      .not("image_url", "ilike", "%.mp4%")
      .is("seo_title", null)
      .or("enrichment_status.eq.pending,and(enrichment_status.eq.seo_held,enrichment_source.eq.no_source_title)");
    if (since) images = images.gte("created_at", since);
    const imageRows = await images.order("created_at", { ascending: false }).limit(limit);
    if (!imageRows.error) rows = rows.concat(imageRows.data || []);
    // "אור הגאולה" YouTube links from before the intake titling: the official YouTube title (oEmbed), as a new item gets it.
    let youtubeQuery = sb.from("channel_updates")
      .select("id,channel,text,image_url,thumb_url,link_url,seo_title,enrichment_status,credit,contributor_id")
      .eq("channel", "or-geula")
      .eq("status", "live")
      .is("image_url", null)
      .is("seo_title", null)
      .eq("enrichment_status", "pending")
      .or("text.ilike.*youtu.be/*,text.ilike.*youtube.com/*");
    if (since) youtubeQuery = youtubeQuery.gte("created_at", since);
    const youtube = await youtubeQuery.order("created_at", { ascending: false }).limit(limit);
    for (const row of youtube.error ? [] : youtube.data || []) {
      if (holdForManual(row) || orGeulaItemKind(row) !== "youtube") continue;
      const seo = await orGeulaIntakeUpdate(row);
      if (!seo?.update) continue;
      const { error: ytError } = await sb.from("channel_updates").update(seo.update).eq("id", row.id);
      youtubeResults.push({ id: row.id, ok: !ytError && !seo.decision.held, kind: "youtube", enrichment_source: seo.update.enrichment_source || null, error: ytError?.message || null });
    }
  }

  const results: any[] = [...youtubeResults];
  for (const row of new Map(rows.map(row => [row.id, row])).values()) {
    const itemSpanId = crypto.randomUUID();
    const itemStartedAt = new Date().toISOString();
    const result: any = await enrichRow(row, holdForManual, allowStt, opTrace, itemSpanId, allowAi);
    const itemEndedAt = new Date().toISOString();
    await recordVideoSpan(opTrace, {
      spanId: itemSpanId,
      kind: "tool_call",
      name: "wa-video-enrich:item",
      startedAt: itemStartedAt,
      endedAt: itemEndedAt,
      outcome: result.ok ? "success" : result.retryable ? "continuation_required" : result.skipped ? "negative_result" : "failed_with_reason",
      detail: {
        capability: "wa-video-enrich:item",
        owner_ref: "research_strategy_layer_law v17",
        output_use: result.ok ? "used" : "not_applicable",
        stop_reason: result.ok ? null : (result.stage || result.skipped || "row_failure"),
        resources: { api_calls: 0, latency_ms: Math.max(0, Date.parse(itemEndedAt) - Date.parse(itemStartedAt)) },
        cost: { certainty: "not_billable" },
        replay: { inputRef: "sha256:" + (opTrace?.inputHash || "") },
        privacy: { redactionApplied: true, rawPrivatePayloadLogged: false },
      },
    });
    results.push(result);
  }
  const failed = results.filter((x: any) => !x.ok && !x.retryable && !x.skipped).length;
  await finishVideoTrace(opTrace, failed ? "failed_with_reason" : "success", failed ? "row_failure" : null);
  return json({
    ok: true,
    selected: rows.length,
    enriched: results.filter((x: any) => x.ok).length,
    retryable: results.filter((x: any) => x.retryable).length,
    results,
  });
});
