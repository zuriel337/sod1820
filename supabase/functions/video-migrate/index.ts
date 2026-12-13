// video-migrate — canonical server-side Source Video ingestion path.
// TikTok share/page URLs are resolved inside the same Source Video owner before upload.
// G0: current live OCR_RUN_KEY is not configured, so a dedicated-key candidate would fail closed and break Source Video.
// Reuse the existing server-to-server FB_ADMIN_KEY root already present in Edge env + Vault; never expose service_role.
import { createHash } from "node:crypto";
import {
  fetchTikTokMedia,
  isAllowedTikTokMediaUrl,
  isTikTokPageUrl,
  resolveTikTokSource,
} from "../_shared/tiktokSourceResolver.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const ADMIN_KEY = (Deno.env.get("FB_ADMIN_KEY") || "").trim();
const BUCKET = "media";
const MAX_ITEMS = 20;
const MAX_BYTES = 1024 * 1024 * 1024; // 1 GiB safety ceiling for the existing Source Video bridge.

type ResolvedSource = {
  kind: "direct" | "tiktok";
  mediaUrl: string;
  mediaCandidates?: Array<{ url: string; source?: string | null }>;
  resolvedPageUrl?: string | null;
  platformVideoId?: string | null;
  resolutionSource?: string | null;
};

function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }); }
async function deleteFromStorage(path: string): Promise<void> {
  try {
    await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      method: "DELETE",
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
  } catch { /* best-effort cleanup only */ }
}

async function uploadStreamToStorage(
  path: string,
  body: ReadableStream<Uint8Array> | null,
  contentType: string,
  expected: string,
): Promise<number> {
  if (!body) throw new Error("source_body_missing");

  const hash = createHash("sha256");
  let bytes = 0;
  const limited = body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > MAX_BYTES) {
        controller.error(new Error("source_too_large"));
        return;
      }
      hash.update(chunk);
      controller.enqueue(chunk);
    },
    flush(controller) {
      if (hash.digest("hex") !== expected) controller.error(new Error("source_changed"));
    },
  }));

  // A conflict or timeout may belong to the winning writer. Never delete on failure.
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      method: "POST",
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": contentType, "x-upsert": "false" },
      body: limited,
      // @ts-ignore Deno supports streaming request bodies.
      duplex: "half",
    });
    if (!r.ok) throw new Error(`upload ${r.status}`);
    return bytes;
}
async function sourceDigest(body: ReadableStream<Uint8Array> | null) {
  if (!body) throw new Error("source_body_missing");
  const hash = createHash("sha256");
  let size=0;
  await body.pipeTo(new WritableStream({
    write(chunk: Uint8Array) {
      size+=chunk.byteLength;
      if (size>MAX_BYTES) throw new Error("source_too_large");
      hash.update(chunk);
    },
  }));
  if (size<1024) throw new Error("source_too_small");
  return hash.digest("hex");
}

async function existsInStorage(path: string): Promise<boolean> {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/info/public/${BUCKET}/${path}`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } });
  if (!r.ok && r.status !== 404 && r.status !== 400) throw new Error("storage_probe_failed");
  return r.ok;
}
// A public object already in this project's media bucket is an existing
// source. Changing its folder is a reference migration, never an upload.
function isStoredMedia(src: string) {
  const url = new URL(src);
  const project = new URL(SUPABASE_URL);
  if (url.origin !== project.origin && url.origin !== project.origin.replace(".supabase.co", ".storage.supabase.co")) return false;
  return decodeURIComponent(url.pathname).replace(/\/+/g, "/").startsWith(`/storage/v1/object/public/${BUCKET}/`);
}
function validSource(src: string) { try { return new URL(src).protocol === "https:"; } catch { return false; } }
function validDest(dest: string) { return !!dest && !dest.startsWith("/") && !dest.includes("..") && dest.length <= 500; }
function contentLooksLikeHtml(contentType: string) {
  const ct = String(contentType || "").toLowerCase();
  return ct.includes("text/html") || ct.includes("application/xhtml+xml");
}
function contentLooksLikeAudio(contentType: string) {
  return String(contentType || "").toLowerCase().startsWith("audio/");
}

async function resolveSource(src: string): Promise<ResolvedSource> {
  if (!isTikTokPageUrl(src)) return { kind: "direct", mediaUrl: src };
  return await resolveTikTokSource(src) as ResolvedSource;
}

function applyResolutionProvenance(out: Record<string, unknown>, resolution: ResolvedSource) {
  out.source_kind = resolution.kind;
  if (resolution.kind !== "tiktok") return;
  out.platform = "tiktok";
  out.platform_video_id = resolution.platformVideoId || null;
  out.resolved_page_url = resolution.resolvedPageUrl || null;
  out.resolution_source = resolution.resolutionSource || null;
}

function resolvedMediaResponseAllowed(resolution: ResolvedSource, response: Response) {
  if (resolution.kind !== "tiktok") return true;
  return isAllowedTikTokMediaUrl(response.url || resolution.mediaUrl);
}

async function fetchResolvedMedia(
  resolution: ResolvedSource,
  rangeProbe = false,
): Promise<{ response: Response; finalUrl: string; selectedCandidateSource?: string | null; attemptedCandidates?: number }> {
  if (resolution.kind === "tiktok") {
    const candidates = (resolution.mediaCandidates?.length
      ? resolution.mediaCandidates
      : [{ url: resolution.mediaUrl, source: resolution.resolutionSource }]
    ).slice(0, 8);

    let lastResponse: Response | null = null;
    let lastUrl = resolution.mediaUrl;
    let lastSource: string | null | undefined = resolution.resolutionSource;
    let lastError: unknown = null;
    let attempted = 0;

    for (const candidate of candidates) {
      attempted += 1;
      const candidateResolution: ResolvedSource = {
        ...resolution,
        mediaUrl: candidate.url,
        resolutionSource: candidate.source || null,
      };
      try {
        const response = await fetchTikTokMedia(candidateResolution, fetch, { rangeProbe });
        const finalUrl = response.url || candidate.url;
        const contentType = response.headers.get("content-type") || "";
        const usable = response.ok
          && resolvedMediaResponseAllowed(candidateResolution, response)
          && !contentLooksLikeHtml(contentType)
          && !contentLooksLikeAudio(contentType);
        if (usable) {
          return {
            response,
            finalUrl,
            selectedCandidateSource: candidate.source || null,
            attemptedCandidates: attempted,
          };
        }
        lastResponse = response;
        lastUrl = finalUrl;
        lastSource = candidate.source;
        try { await response.body?.cancel(); } catch { /* best effort */ }
      } catch (error) {
        lastError = error;
        lastSource = candidate.source;
      }
    }

    if (lastResponse) {
      return {
        response: lastResponse,
        finalUrl: lastUrl,
        selectedCandidateSource: lastSource || null,
        attemptedCandidates: attempted,
      };
    }
    throw lastError || new Error("tiktok_candidates_exhausted");
  }

  const headers = new Headers();
  if (rangeProbe) headers.set("Range", "bytes=0-0");
  const response = await fetch(resolution.mediaUrl, { method: "GET", headers, redirect: "follow" });
  if (response.url && isStoredMedia(response.url)) {
    await response.body?.cancel();
    throw new Error("existing_source_requires_reuse");
  }
  return { response, finalUrl: response.url || resolution.mediaUrl };
}

Deno.serve(async (req: Request) => {
  try {
    if (!ADMIN_KEY || !SUPABASE_URL || !SERVICE_KEY) return json({ error: "not_configured" }, 503);
    if (req.headers.get("x-fb-admin-key") !== ADMIN_KEY) return json({ error: "unauthorized" }, 401);
    if (req.method !== "POST") return json({ error: "POST only" }, 405);

    let items: Array<{ src: string; dest: string }> = [];
    let dryRun = false;
    try {
      const body = await req.json();
      if (Array.isArray(body?.items)) items = body.items.slice(0, MAX_ITEMS);
      if (body?.dry_run) dryRun = true;
    } catch { /* handled below */ }
    if (!items.length) return json({ error: "no items provided" }, 400);

    const results: Array<Record<string, unknown>> = [];
    for (const item of items) {
      const src = String(item?.src || "");
      const dest = String(item?.dest || "").replace(/^\/+/, "");
      const out: Record<string, unknown> = { src, dest };
      try {
        if (!validSource(src) || !validDest(dest)) { out.status = "invalid_input"; results.push(out); continue; }
        if (isStoredMedia(src)) {
          out.status = "existing_source_requires_reuse";
          results.push(out);
          continue;
        }
        if (await existsInStorage(dest)) { out.status = "already_exists"; results.push(out); continue; }

        let resolution: ResolvedSource;
        try {
          resolution = await resolveSource(src);
          applyResolutionProvenance(out, resolution);
        } catch (error) {
          out.status = isTikTokPageUrl(src) ? "tiktok_resolve_failed" : "source_resolve_failed";
          out.error = String(error).slice(0, 250);
          results.push(out);
          continue;
        }

        if (dryRun) {
          const { response: probe, finalUrl, selectedCandidateSource, attemptedCandidates } = await fetchResolvedMedia(resolution, true);
          if (selectedCandidateSource) out.resolution_source = selectedCandidateSource;
          if (attemptedCandidates) out.attempted_candidates = attemptedCandidates;
          const probeType = probe.headers.get("content-type") || "";
          const isAudio = contentLooksLikeAudio(probeType);
          const allowed = probe.ok && resolvedMediaResponseAllowed(resolution, probe) && !contentLooksLikeHtml(probeType) && !isAudio;
          out.status = isAudio ? "source_not_video_audio" : (allowed ? "source_ok" : `source_fail_${probe.status}`);
          out.source_status = probe.status;
          out.source_content_type = probeType || null;
          out.resolved_media_host = (() => { try { return new URL(finalUrl).hostname; } catch { return null; } })();
          try { await probe.body?.cancel(); } catch { /* best effort */ }
          results.push(out);
          continue;
        }

        const { response: resp, finalUrl, selectedCandidateSource, attemptedCandidates } = await fetchResolvedMedia(resolution);
        if (selectedCandidateSource) out.resolution_source = selectedCandidateSource;
        if (attemptedCandidates) out.attempted_candidates = attemptedCandidates;
        if (!resp.ok) { out.status = `source_fail_${resp.status}`; results.push(out); continue; }
        if (!resolvedMediaResponseAllowed(resolution, resp)) { out.status = "resolved_media_host_rejected"; results.push(out); continue; }
        const len = Number(resp.headers.get("content-length") || "0");
        if (len > MAX_BYTES) { out.status = "too_large"; results.push(out); continue; }
        const ct = resp.headers.get("content-type") || "video/mp4";
        if (contentLooksLikeHtml(ct)) { out.status = "source_not_video_html"; results.push(out); continue; }
        if (contentLooksLikeAudio(ct)) { out.status = "source_not_video_audio"; results.push(out); continue; }
        if (len > 0 && len < 1024) { out.status = "too_small_likely_error_page"; results.push(out); continue; }
        out.source_content_type = ct;
        out.resolved_media_host = (() => { try { return new URL(finalUrl).hostname; } catch { return null; } })();
        // Stream twice for external URLs: bounded memory, no duplicate Storage write,
        // and reject any change between hashing and the immutable upload.
        const sha256 = await sourceDigest(resp.body);
        const claim = await fetch(`${SUPABASE_URL}/rest/v1/rpc/media_video_destination`, {
          method:"POST", headers:{apikey:SERVICE_KEY,Authorization:`Bearer ${SERVICE_KEY}`,"Content-Type":"application/json"},
          body:JSON.stringify({p_destination:BUCKET+"/"+dest,p_sha256:sha256}),
        });
        const decision = claim.ok ? await claim.json() : null;
        if (decision === "reuse_required") {
          out.status="existing_source_requires_reuse";
          results.push(out);
          continue;
        }
        if (decision !== "write") throw new Error("video_destination_unavailable");
        const fresh = await fetchResolvedMedia(resolution);
        if (!fresh.response.ok || !resolvedMediaResponseAllowed(resolution,fresh.response)) {
          await fresh.response.body?.cancel();
          throw new Error("source_unavailable");
        }
        const streamedBytes = await uploadStreamToStorage(dest, fresh.response.body, ct.startsWith("video") ? ct : "video/mp4",sha256);
        out.sha256=sha256;
        out.bytes = streamedBytes;
        if (streamedBytes < 1024) {
          await deleteFromStorage(dest);
          out.status = "too_small_likely_error_page";
          results.push(out);
          continue;
        }
        out.status = "uploaded";
        out.public_url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${dest}`;
      } catch (error) {
        out.status = "error";
        out.error = String(error).slice(0, 250);
      }
      results.push(out);
    }
    return json({ summary: {
      total: results.length,
      uploaded: results.filter((r) => r.status === "uploaded").length,
      already: results.filter((r) => r.status === "already_exists").length,
      source_ok: results.filter((r) => r.status === "source_ok").length,
      failed: results.filter((r) => !["uploaded","already_exists","source_ok"].includes(String(r.status))).length,
    }, results });
  } catch (error) {
    return json({ stage: "handler", error: String(error) }, 500);
  }
});