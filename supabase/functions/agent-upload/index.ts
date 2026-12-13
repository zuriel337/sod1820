// agent-upload — single-use least-privilege Storage upload for agent runtimes.
import { fetchRemoteImage } from "./remote-url.ts";
import { fetchTikTokMedia, isTikTokPageUrl, resolveTikTokSource } from "../_shared/tiktokSourceResolver.js";

const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-agent-upload-ticket, authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

type Ticket = { ok:boolean; bucket:string; path:string; mime:string; max_bytes:number; sha256:string|null; allow_overwrite:boolean; public_url:string };

async function consumeTicket(token:string):Promise<Ticket|null> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/agent_upload_ticket_consume`, {
    method:"POST",
    headers:{ Authorization:`Bearer ${SR}`, apikey:SR, "Content-Type":"application/json" },
    body:JSON.stringify({ p_token:token }),
  });
  if (!r.ok) return null;
  const d = await r.json().catch(()=>null);
  return d && d.ok ? d as Ticket : null;
}

async function objectExists(bucket:string,path:string) {
  const r = await fetch(`${SB_URL}/storage/v1/object/info/${bucket}/${path}`, { headers:{ Authorization:`Bearer ${SR}`, apikey:SR } });
  return r.ok;
}

function cappedStream(body:ReadableStream<Uint8Array>, maxBytes:number, counter:{ seen:number } = { seen:0 }) {
  return body.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({ transform(chunk,controller) {
    counter.seen += chunk.byteLength;
    if (counter.seen > maxBytes) { controller.error(new Error(`payload exceeds max_bytes (${maxBytes})`)); return; }
    controller.enqueue(chunk);
  }}));
}

function decodeB64(s:string):Uint8Array {
  const bin = atob(s.replace(/\s+/g,""));
  const out = new Uint8Array(bin.length);
  for (let i=0;i<bin.length;i++) out[i]=bin.charCodeAt(i);
  return out;
}

function ownedArrayBuffer(bytes:Uint8Array):ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function sha256Hex(bytes:Uint8Array) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", ownedArrayBuffer(bytes)));
  return Array.from(d).map(x=>x.toString(16).padStart(2,"0")).join("");
}

// Largest object the function re-reads and re-hashes. Bigger objects (multi-GB video) are never
// hashed server-side: they are verified on size + mime only and the receipt says so.
const READBACK_HASH_MAX = 32 * 1024 * 1024;

type Receipt = { kind:string; bucket:string; path:string; mime:string; size:number; sha256:string|null; sha256_verified:boolean; verification:string; verified_at:string };

// Owner-readable (service-role) Storage read-back. Storage accepting the write is transport only;
// this is the completion boundary — the stored object must match what the ticket/source promised.
async function readBack(t:Ticket, expected:{ size:number|null; sha256:string|null }):Promise<{ ok:true; receipt:Receipt }|{ ok:false; error:string }> {
  const url = `${SB_URL}/storage/v1/object/authenticated/${t.bucket}/${t.path}`;
  const headers = { Authorization:`Bearer ${SR}`, apikey:SR };
  const hashable = !!expected.sha256 && expected.size !== null && expected.size <= READBACK_HASH_MAX;
  let r:Response;
  try { r = await fetch(url, { method:hashable ? "GET" : "HEAD", headers }); }
  catch (e) { return { ok:false, error:`readback_failed:${e}` }; }
  if (!r.ok) { try { await r.body?.cancel(); } catch { /* ignore */ } return { ok:false, error:`readback_failed:${r.status}` }; }
  const mime = baseContentType(r.headers.get("content-type") || "");
  let size = Number(r.headers.get("content-length") || "-1");
  let sha256:string|null = null;
  if (hashable) {
    const bytes = new Uint8Array(await r.arrayBuffer());
    size = bytes.byteLength;
    sha256 = await sha256Hex(bytes);
  }
  if (mime !== baseContentType(t.mime)) return { ok:false, error:`readback_mismatch:mime ${mime||"(none)"} != ${t.mime}` };
  if (expected.size !== null && size !== expected.size) return { ok:false, error:`readback_mismatch:size ${size} != ${expected.size}` };
  if (hashable && sha256 !== expected.sha256) return { ok:false, error:"readback_mismatch:sha256" };
  return { ok:true, receipt:{
    kind:"agent_upload_verified_receipt", bucket:t.bucket, path:t.path, mime:t.mime, size,
    sha256: hashable ? sha256 : null, sha256_verified:hashable,
    verification: hashable ? "readback_sha256_size_mime" : "readback_size_mime",
    verified_at:new Date().toISOString(),
  } };
}

// A public file written once to its own path (a new Post's media and derivatives) may be kept by browsers and the CDN for an hour, the
// same as the site's own public uploads (media-upload-intent: cacheControl 3600); without it Storage stores "no-cache" and every reader
// asks again. A path that may be overwritten, or a private one, keeps Storage's default so a replaced file shows at once (ZURIEL 16.11.2026).
export function uploadCacheControl(t:Pick<Ticket,"allow_overwrite"|"public_url">):Record<string,string> {
  return !t.allow_overwrite && t.public_url ? { "cache-control":"max-age=3600" } : {};
}

// Storage write, then governed read-back. Success (verified:true + receipt + artifact_pointer) is
// only returned when the read-back matches; a mismatch is a 502 with no receipt.
async function putBytes(t:Ticket, body:BodyInit, meta?:{ sha256?:string; size?:number|(() => number) }) {
  const r = await fetch(`${SB_URL}/storage/v1/object/${t.bucket}/${t.path}`, {
    method:"POST",
    headers:{ Authorization:`Bearer ${SR}`, apikey:SR, "Content-Type":t.mime, "x-upsert":t.allow_overwrite?"true":"false", ...uploadCacheControl(t) },
    body,
    // @ts-ignore
    duplex:"half",
  });
  const d = await r.json().catch(()=>({}));
  if (!r.ok) return json({ ok:false, error:d?.message || d?.error || `storage ${r.status}` }, 502);
  const size = typeof meta?.size === "function" ? meta.size() : (meta?.size ?? null);
  const rb = await readBack(t, { size, sha256:meta?.sha256 ?? t.sha256 ?? null });
  if (!rb.ok) return json({ ok:false, verified:false, error:rb.error, bucket:t.bucket, path:t.path }, 502);
  return json({ ok:true, verified:true, bucket:t.bucket, path:t.path, mime:t.mime, size:rb.receipt.size, sha256:rb.receipt.sha256, public_url:t.public_url, artifact_pointer:`${t.bucket}/${t.path}`, receipt:rb.receipt });
}

// Shared tail for the modes that hand us a fully buffered payload (base64, form, url): size and
// hash are known up front, so both are checked against the ticket before anything is stored.
async function putBuffered(token:string, t:Ticket, bytes:Uint8Array) {
  if (bytes.byteLength === 0 || bytes.byteLength > t.max_bytes) return json({ ok:false, error:"payload exceeds ticket size" },413);
  const hash = await sha256Hex(bytes);
  if (t.sha256 && hash !== t.sha256) return json({ ok:false, error:"sha256 mismatch" },422);
  if (t.mime === "video/mp4") {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/rpc/agent_upload_video_destination`, {
        method:"POST", headers:{ Authorization:`Bearer ${SR}`, apikey:SR, "Content-Type":"application/json" },
        body:JSON.stringify({p_token:token,p_sha256:hash}),
      });
      const decision = r.ok ? await r.json() : null;
      if (decision === "reuse_required") return json({ok:false,error:"video_reuse_required"},409);
      if (decision !== "write") throw new Error("video_destination_unavailable");
    } catch { return json({ok:false,error:"video_destination_unavailable"},503); }
  }
  return await putBytes(t, ownedArrayBuffer(bytes), { sha256:hash, size:bytes.byteLength });
}

function baseContentType(value:string) {
  return String(value || "").split(";")[0].trim().toLowerCase();
}

function looksLikeMp4(bytes:Uint8Array) {
  return bytes.byteLength >= 12
    && String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
}

async function readCappedResponse(response:Response, maxBytes:number):Promise<Uint8Array|null> {
  const declared = Number(response.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks:Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      try { await reader.cancel("too large"); } catch { /* ignore */ }
      return null;
    }
    chunks.push(value);
  }
  if (!total) return null;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { out.set(chunk, offset); offset += chunk.byteLength; }
  return out;
}

async function fetchTikTokVideoBytes(rawUrl:string, maxBytes:number) {
  if (!isTikTokPageUrl(rawUrl)) return { ok:false as const, status:403, error:"TikTok URL required" };
  const resolution:any = await resolveTikTokSource(rawUrl);
  const candidates = (Array.isArray(resolution.mediaCandidates) && resolution.mediaCandidates.length
    ? resolution.mediaCandidates
    : [{ url: resolution.mediaUrl, source: resolution.resolutionSource }]
  ).slice(0, 8);

  let lastStatus = 502;
  for (const candidate of candidates) {
    const candidateResolution = { ...resolution, mediaUrl:candidate.url, resolutionSource:candidate.source || null };
    let response:Response;
    try {
      response = await fetchTikTokMedia(candidateResolution);
    } catch {
      continue;
    }
    lastStatus = response.status || 502;
    if (!response.ok) {
      try { await response.body?.cancel(); } catch { /* ignore */ }
      continue;
    }
    const ct = baseContentType(response.headers.get("content-type") || "");
    if (ct && ct !== "video/mp4" && ct !== "application/octet-stream") {
      try { await response.body?.cancel(); } catch { /* ignore */ }
      continue;
    }
    const bytes = await readCappedResponse(response, maxBytes);
    if (!bytes) return { ok:false as const, status:413, error:"TikTok video exceeds ticket size" };
    if (!looksLikeMp4(bytes)) continue;
    return {
      ok:true as const,
      bytes,
      platform_video_id:resolution.platformVideoId || null,
      resolved_page_url:resolution.resolvedPageUrl || rawUrl,
      resolution_source:candidate.source || resolution.resolutionSource || null,
    };
  }
  return { ok:false as const, status:502, error:`no fetchable TikTok MP4 candidate (last status ${lastStatus})` };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers:CORS });
  if (req.method !== "POST") return json({ ok:false, error:"POST only" },405);
  if (!SR || !SB_URL) return json({ ok:false, error:"missing service role / url" },500);
  const token = req.headers.get("x-agent-upload-ticket") || "";
  if (!token) return json({ ok:false, error:"x-agent-upload-ticket required" },401);
  const t = await consumeTicket(token);
  if (!t) return json({ ok:false, error:"invalid ticket" },401);
  if (!t.allow_overwrite && await objectExists(t.bucket,t.path)) return json({ ok:false, error:"object already exists and ticket does not allow overwrite" },409);

  const mode = new URL(req.url).searchParams.get("mode") || "put";
  // Direct signed writes bypass the byte check. Keep video on the verified ticket path.
  if (t.mime === "video/mp4" && (mode === "sign" || t.allow_overwrite))
    return json({ok:false,error:"video_requires_immutable_verified_upload"},409);
  if (mode === "sign") {
    const r = await fetch(`${SB_URL}/storage/v1/object/upload/sign/${t.bucket}/${t.path}`, { method:"POST", headers:{ Authorization:`Bearer ${SR}`, apikey:SR } });
    const d = await r.json().catch(()=>({}));
    if (!r.ok) return json({ ok:false, error:d?.message || `sign ${r.status}` },502);
    return json({ ok:true, mode:"sign", bucket:t.bucket, path:t.path, mime:t.mime, max_bytes:t.max_bytes, put_url:`${SB_URL}/storage/v1/${String(d.url||"").replace(/^\/+/,"")}`, public_url:t.public_url, verified:false, governed_done:false, note:"transport handle only; no verified receipt until the object is read back" });
  }

  if (mode === "base64") {
    if (t.max_bytes > 8 * 1024 * 1024) return json({ ok:false, error:"base64 mode max is 8 MiB; use put/sign for larger files" },413);
    let b:any; try { b = await req.json(); } catch { return json({ ok:false, error:"invalid JSON" },400); }
    if (!b || typeof b.b64 !== "string") return json({ ok:false, error:"b64 required" },400);
    if (b.mime && String(b.mime).toLowerCase() !== t.mime) return json({ ok:false, error:"mime mismatch" },415);
    let bytes:Uint8Array; try { bytes = decodeB64(b.b64); } catch { return json({ ok:false, error:"invalid base64" },400); }
    return await putBuffered(token, t, bytes);
  }

  if (mode === "url") {
    let b:any; try { b = await req.json(); } catch { return json({ ok:false, error:"invalid JSON" },400); }
    if (!b || typeof b.url !== "string" || !b.url.trim()) return json({ ok:false, error:"url required" },400);
    const remote = await fetchRemoteImage(b.url.trim(), t.mime, t.max_bytes);
    if (!remote.ok) return json({ ok:false, error:remote.error }, remote.status);
    return await putBuffered(token, t, remote.bytes);
  }

  if (mode === "tiktok") {
    if (t.mime !== "video/mp4") return json({ ok:false, error:"mode=tiktok requires video/mp4 ticket" },415);
    let b:any; try { b = await req.json(); } catch { return json({ ok:false, error:"invalid JSON" },400); }
    if (!b || typeof b.url !== "string" || !b.url.trim()) return json({ ok:false, error:"url required" },400);
    const remote = await fetchTikTokVideoBytes(b.url.trim(), t.max_bytes);
    if (!remote.ok) return json({ ok:false, error:remote.error }, remote.status);
    const stored = await putBuffered(token, t, remote.bytes);
    if (!stored.ok) return stored;
    const payload = await stored.clone().json().catch(()=>({}));
    return json({
      ...payload,
      source_kind:"tiktok",
      platform:"tiktok",
      platform_video_id:remote.platform_video_id,
      resolved_page_url:remote.resolved_page_url,
      resolution_source:remote.resolution_source,
    }, stored.status);
  }

  // form: a real multipart/form-data attachment — what a file picker, a FormData post or
  // `curl -F` produces. This is the shape an agent runtime has when it holds an actual file
  // rather than a byte stream it can address itself; the other modes all require the caller
  // to unwrap the file first, which is exactly the step that kept stalling.
  if (mode === "form") {
    const ct = (req.headers.get("content-type") || "").toLowerCase();
    if (!ct.startsWith("multipart/form-data")) return json({ ok:false, error:`mode=form requires multipart/form-data, got ${ct||"(none)"}` },415);
    let fd:FormData; try { fd = await req.formData(); } catch (e) { return json({ ok:false, error:`invalid multipart body: ${e}` },400); }
    const named = fd.get("file");
    const file:File|null = named instanceof File ? named : ((([...fd.values()].find(v=>v instanceof File)) as File|undefined) || null);
    if (!file) return json({ ok:false, error:'no file part found (expected a part named "file")' },400);
    // An empty or generic part type is fine — the ticket already pins the mime — but a stated
    // type that disagrees with the ticket means the caller is uploading the wrong file.
    const ft = (file.type || "").split(";")[0].trim().toLowerCase();
    if (ft && ft !== "application/octet-stream" && ft !== t.mime) return json({ ok:false, error:`file part type ${ft} does not match ticket mime ${t.mime}` },415);
    if (file.size > t.max_bytes) return json({ ok:false, error:"payload exceeds ticket size" },413);
    return await putBuffered(token, t, new Uint8Array(await file.arrayBuffer()));
  }

  if (mode !== "put") return json({ ok:false, error:`unknown mode ${mode}` },400);
  const ct = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (ct !== t.mime) return json({ ok:false, error:`content-type ${ct||"(none)"} does not match ticket mime ${t.mime}` },415);
  if (!req.body) return json({ ok:false, error:"empty body" },400);
  // Agent ticket issuance caps files at 25 MiB, below the read-back hash limit.
  if (t.mime === "video/mp4") {
    if (t.max_bytes > READBACK_HASH_MAX) return json({ok:false,error:"video ticket too large"},413);
    try {
      const bytes = await new Response(cappedStream(req.body,t.max_bytes)).arrayBuffer();
      return await putBuffered(token, t, new Uint8Array(bytes));
    } catch { return json({ok:false,error:"video transport failed"},502); }
  }
  const counter = { seen:0 };
  try { return await putBytes(t, cappedStream(req.body,t.max_bytes,counter), { size:() => counter.seen }); }
  catch (e) { return json({ ok:false, error:String(e) },413); }
});