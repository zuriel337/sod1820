import { giluiYomiQuotedParent, giluiYomiQuotedText, groupReplyPendingAdmission } from "../_shared/giluiYomiQuotedParent.mjs";
// 📡 wa-channel-ingest — משקף ערוצי וואטסאפ → channel_updates.
// use_sender_name → credit=שם הכתב; capture_outgoing → כל הודעה שיוצאת מחשבון הבוט (ידנית או API).
// outgoing_contributor → זהות המחבר הקנונית להודעה ידנית היוצאת מהחשבון המחובר.
// בוט-API=רזיאל·AI (source=ai); ידני=outgoing_contributor או קרדיט המותג (source=auto).
// admin_only+admin_ids = allowlist. block_ids/block_names = חסימת שולחים. block_text = חסימת-תוכן לפי כיתוב/טקסט. dedup לפי ext_msg_id.
// poll_every_min = תדירות משיכה לכל קבוצה (last_run_at מתקדם רק במשיכה מוצלחת).
// quotedMessage = תגובה/reply (למשל תגובה על תמונה) — נקלטת כעדכון (טקסט התגובה; אם צורפה תמונה חדשה — נקלטת גם היא).
// 🔗 איחוד-זהות (20.7.2026): שם-שולח גולמי מוואטסאפ (למשל «אריאל ואצאפ») ממופה לשם התורם הקנוני לפי contributors.wa_names.
// G0: cron/internal invocation uses existing FB_ADMIN_KEY header; no static/query credential in source.
// 2029 media: every NEW public image, video and audio -> media/sod1820/2029/<kind>/YYYY/MM/<asset-id>/original.*, with a
// stable asset id derived from the message (no overwrite, no second copy on a repeated run); legacy URLs are never moved.
// Private media keeps submission-inbox semantics. Content type is taken from the bytes and must match the message kind.
// Public source groups (ZURIEL 11.11.2026): an image or video lands closed to visitors, waiting for processing like every research-first message; it gets a public copy only
// after the server proved the sender and approved the writer (waGroupMedia.js; SQL group_source_media_v1).
import { createClient } from "jsr:@supabase/supabase-js@2";
import { waAdmin as waGreen } from "../_shared/waGreen.ts";
import { WAPITO_PROVIDER, probeWapitoSource, providerOf, runWapitoSources } from "../_shared/wapitoNewsletter.js";
import { buildWriterIndex, resolveWriterContributorId } from "../_shared/waWriterIdentity.js";
import { orGeulaIntakeUpdate } from "../_shared/orGeulaSourceTitle.js";
import { WA_MEDIA_MAX_BYTES, waMessageMediaKind, waPublicImageDestination, waPublicMediaPath, waSniffMedia, waStableAssetId, waUploadAlreadyExists } from "../_shared/waMediaAsset.js";
import { admitMessage } from "../_shared/gematriaIntake.generated.js";
import { waGroupIntakePublic, waGroupMessageRoute, waInspectPublicGroupMedia, waIsPrivateMediaRef, waProveAndPublishGroupMedia, waReadPrivateGroupMedia, waRecoverMissingGroupMessages, waGroupSenderFingerprint } from "../_shared/waGroupMedia.js";

const ADMIN_KEY = (Deno.env.get("FB_ADMIN_KEY") || "").trim();
const CEIL = 60 * 60 * 30;
const STALE_RECOVERY_AFTER = 60 * 60;
const NORMAL_HISTORY_COUNT = 30;
const RECOVERY_HISTORY_COUNT = 1000;
const RECOVERY_BATCH = 10;
const RESEARCH_FIRST_CHANNELS = new Set(["torat-haremez", "gilui-yomi", "sfot-vheker"]);
const STORY_LIVE_CHANNELS = new Set(["or-geula"]);
const MEDIA_2029_BUCKET = "media";
const MAX_MEDIA = WA_MEDIA_MAX_BYTES;
const BOT_CREDIT = "רזיאל · AI";

const sb = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
let trace: any[] = [];

// The one automatic path for a gematria written in a proven group message (337). Claims are only READ here; the server function checks the proof, the researcher's open grant,
// the source text, the engine and the method again, and a writer without a grant changes nothing. A failure never stops the message itself.
async function admitGematria(updateId: string | undefined, text: string, msgId: string): Promise<void> {
  if (!updateId) return;
  try {
    const r = await admitMessage((name: string, args: unknown) => sb.rpc(name, args as any), updateId, text);
    if (r?.ok !== true || r.claims?.length) trace.push({ msgId, step: "gematria-intake", ok: r?.ok === true, reason: r?.reason, results: r?.claims?.map((c: any) => c.result) });
  } catch (e) { trace.push({ msgId, step: "gematria-intake", ok: false, reason: String(e) }); }
}

function isBlockedText(text: string, patterns: string[]): boolean {
  if (!patterns.length) return false;
  const hay = (text || "").replace(/\s+/g, " ").trim();
  if (!hay) return false;
  return patterns.some((p) => p && hay.includes(p));
}

type WriterIndex = Map<string, Set<string>>;
let writerIndex: WriterIndex = new Map();

async function loadAliasMap(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  try {
    const { data } = await sb.from("contributors").select("id, display_name, wa_names").not("wa_names", "is", null);
    writerIndex = buildWriterIndex(data || []);
    for (const c of (data || [])) {
      const dn = (c as any).display_name;
      for (const alias of (((c as any).wa_names) || [])) {
        const a = String(alias || "").trim();
        if (a && dn) map.set(a, dn);
      }
    }
  } catch (e) { trace.push({ step: "alias-map-fail", error: String(e) }); }
  return map;
}
function canonicalCredit(name: string | null, aliasMap: Map<string, string>): string | null {
  if (!name) return name;
  return aliasMap.get(String(name).trim()) || name;
}

async function waAdmin(method: string, payload: unknown, http: string) {
  const data = await waGreen(sb, method, payload, http);
  return data;
}

async function loadHistory(chatId: string, count: number) {
  let last: any = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      last = await waAdmin("getChatHistory", { chatId, count }, "POST");
      const picked = pickHistory<Record<string, any>>(last);
      if (picked.ok) return { ...picked, attempts: attempt, raw: last };
    } catch (e) {
      last = { ok: false, error: String(e) };
    }
    if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
  }
  return { ok: false, rows: [] as Record<string, any>[], attempts: 3, raw: last };
}

function pickHistory<T>(v: any): { ok: boolean; rows: T[] } {
  if (Array.isArray(v)) return { ok: true, rows: v as T[] };
  if (Array.isArray(v?.result)) return { ok: true, rows: v.result as T[] };
  return { ok: false, rows: [] };
}
// Public source groups: the LIVE set (deployed wa-channel-ingest v33, read 11.11.2026), the same three channels the proof table and both
// proof recorders admit. ki-la-hamelucha-gematria stood here on main only: never deployed, never admitted by the proof table; adding it
// is a separate gated change (proof table check + recorders + this set + its intake scope).
const WORLD_GROUP_CHANNELS = new Set(["torat-haremez", "gilui-yomi", "blaze-888"]);
// "intake" = waiting for processing (graph_privacy_foundation_law v2): read by no visitor, like "private" before it, but not called private.
function channelStatus(channel: string): "live" | "intake" {
  return STORY_LIVE_CHANNELS.has(channel) ? "live" : "intake";
}

function normalizeProviderMediaUrl(raw: string): string {
  const v = String(raw || "").trim();
  if (!v) return "";
  const lower = v.toLowerCase();
  const explicitHttpScheme = lower.startsWith("https://") || lower.startsWith("http://");
  let candidate = "";
  if (explicitHttpScheme) {
    candidate = v;
  } else if (v.startsWith("//")) {
    candidate = `https:${v}`;
  } else {
    const slash = v.indexOf("/");
    const authority = slash > 0 ? v.slice(0, slash) : "";
    if (!/^[a-z0-9.-]+(?::[0-9]+)?$/i.test(authority)) return "";
    candidate = `https://${v}`;
  }
  try {
    const u = new URL(candidate);
    if (!["http:", "https:"].includes(u.protocol) || !u.hostname) return "";
    if (!explicitHttpScheme) {
      const host = u.hostname.toLowerCase();
      if (host !== "digitaloceanspaces.com" && !host.endsWith(".digitaloceanspaces.com")) return "";
    }
    return u.toString();
  } catch {
    return "";
  }
}
type MediaBytes = { buf: Uint8Array; ct: string; ext: string };

// Download + size limit + content type from the bytes (must match the message kind). No storage write.
async function fetchMedia(url: string, msgId: string, kind: "image" | "video" | "audio"): Promise<MediaBytes | null> {
  try {
    const normalizedUrl = normalizeProviderMediaUrl(url);
    if (!normalizedUrl) {
      trace.push({ msgId, step: "invalid-media-url" });
      return null;
    }
    const res = await fetch(normalizedUrl);
    if (!res.ok) { trace.push({ msgId, step: "fetch", status: res.status }); return null; }
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.byteLength > MAX_MEDIA) { trace.push({ msgId, step: "toobig", bytes: buf.byteLength }); return null; }
    const sniffed = waSniffMedia(buf, kind);
    if (!sniffed) { trace.push({ msgId, step: "media-type-rejected", kind, header: String(res.headers.get("content-type") || "").slice(0, 60) }); return null; }
    return { buf, ct: sniffed.contentType, ext: sniffed.ext };
  } catch (e) { trace.push({ msgId, step: "throw", error: String(e) }); return null; }
}

async function rehost(
  url: string,
  msgId: string,
  kind: "image" | "video" | "audio",
  privateMedia: boolean,
  sourceTs: number,
  channel: string,
  keep?: { media?: MediaBytes },
): Promise<string | null> {
  try {
    const media = await fetchMedia(url, msgId, kind);
    if (!media) return null;
    if (keep) keep.media = media; // a public source group's image/video: the same bytes may get a public copy after the proof
    const { buf, ct, ext } = media;

    if (privateMedia) {
      const d = new Date(sourceTs * 1000);
      const yyyy = String(d.getUTCFullYear());
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      const submissionId = crypto.randomUUID();
      const path = `sod1820/2029/unresolved/${yyyy}/${mm}/${submissionId}/${kind}/original.${ext}`;
      const up = await sb.storage.from("submission-inbox").upload(path, buf, { contentType: ct, upsert: false });
      if (up.error) { trace.push({ msgId, step: "private-upload", error: String(up.error.message || up.error) }); return null; }
      if (!up.data?.id) {
        trace.push({ msgId, step: "private-object-id", error: "missing_id" });
        return null;
      }
      // Supabase Storage upload returns an object id. Persist only that opaque id, never a signed/private path.
      return `storage-object:${up.data.id}`;
    }

    // Forward-only 2029 rule: every NEW public image, video and audio receives one immutable asset UUID, stable per message
    // (UUID v5 over channel + message id). Existing broadcasts stay on their legacy URLs; no migration/copy happens here.
    // upsert:false never overwrites; an object that already exists for this message is the same asset and is reused.
    const assetId = await waStableAssetId(channel, msgId);
    const path = waPublicMediaPath(kind, assetId, sourceTs, ext);
    const destination = kind === "image" ? await waPublicImageDestination(sb, path, buf) : path;
    if (destination !== path) {
      // A reservation alone is not proof of an upload. Never recreate a missing older object or publish a fallback.
      const existing = await waInspectPublicGroupMedia({ sb, bucket: MEDIA_2029_BUCKET, path: destination, media });
      if (!existing.verified) throw new Error("image_identity_unconfirmed");
      trace.push({ msgId, step: "image-2029-reused" });
      return sb.storage.from(MEDIA_2029_BUCKET).getPublicUrl(destination).data.publicUrl;
    }
    const up = await sb.storage.from(MEDIA_2029_BUCKET).upload(path, buf, { contentType: ct, upsert: false });
    if (up.error && !waUploadAlreadyExists(up.error)) { trace.push({ msgId, step: `${kind}-2029-upload`, error: String(up.error.message || up.error) }); return null; }
    if (up.error && kind === "image") {
      const existing = await waInspectPublicGroupMedia({ sb, bucket: MEDIA_2029_BUCKET, path, media });
      if (!existing.verified) throw new Error("image_retry_unconfirmed");
    }
    trace.push({ msgId, step: up.error ? `${kind}-2029-existing` : `${kind}-2029-uploaded`, assetId });
    return sb.storage.from(MEDIA_2029_BUCKET).getPublicUrl(path).data.publicUrl;
  } catch (e) { trace.push({ msgId, step: "throw", error: String(e) }); return null; }
}

async function ingestSource(
  src: any,
  nowSec: number,
  aliasMap: Map<string, string>,
  targetMessageId = "",
  verifyOnly = false,
  verifiedRecovery = false,
  targetMessageIds: string[] = [],
): Promise<{ ingested: number; recoveryPending: boolean; recoveryBlocked: boolean; historyOk: boolean }> {
  const chatId: string = src.chat_id;
  const adminOnly: boolean = src.admin_only;
  const admins: string[] = src.admin_ids || [];
  const blockIds: string[] = src.block_ids || [];
  const blockNames: string[] = src.block_names || [];
  const blockText: string[] = (src.block_text || []).map((s: string) => String(s || "").trim()).filter(Boolean);
  const minTs: number = Number(src.min_ts || 0);
  const brandCredit: string = src.display_name || src.label || null;
  const outgoingContributor: string | null = String(src.outgoing_contributor || "").trim() || null;
  const useSenderName: boolean = src.use_sender_name === true;
  const captureOutgoing: boolean = src.capture_outgoing === true;
  const lastRunSec = src.last_run_at ? Date.parse(src.last_run_at) / 1000 : 0;
  const targetIds = targetMessageIds.length ? targetMessageIds : (targetMessageId ? [targetMessageId] : []);
  const targeted = targetIds.length > 0;
  const recovering = !lastRunSec || (nowSec - lastRunSec) > STALE_RECOVERY_AFTER;
  const historyCount = targeted ? RECOVERY_HISTORY_COUNT : (recovering ? RECOVERY_HISTORY_COUNT : NORMAL_HISTORY_COUNT);
  let n = 0, maxTs = minTs, retryImageAt = Infinity;
  const history = await loadHistory(chatId, historyCount);
  if (!history.ok) {
    const raw = history.raw as any;
    trace.push({
      step: "hist-invalid",
      channel: src.channel,
      attempts: history.attempts,
      response: String(raw?.result?.stateInstance || raw?.result?.error || raw?.error || "non_array"),
    });
    return { ingested: 0, recoveryPending: recovering, recoveryBlocked: false, historyOk: false };
  }

  const msgs = await waRecoverMissingGroupMessages({
    rows: history.rows, chatId, targetIds, verifiedRecovery,
    fetchMessage: (payload: { chatId: string; idMessage: string }) => waAdmin("getMessage", payload, "POST"),
    note: (result: { msgId: string; outcome: string; httpStatus?: number | null }) => trace.push({ step: "targeted-history-message", ...result }),
  });
  const ordered = [...msgs].sort((a, b) => Number(a?.timestamp || 0) - Number(b?.timestamp || 0));
  const gapRows = targeted
    ? ordered.filter((m) => targetIds.includes(String(m?.idMessage || "")))
    : ordered.filter((m) => Number(m?.timestamp || 0) > minTs);
  const oldestTs = ordered.length ? Number(ordered[0]?.timestamp || 0) : 0;
  const recoveryBlocked = !targeted
    && recovering
    && msgs.length >= historyCount
    && minTs > 0
    && oldestTs > minTs + 120;

  if (recoveryBlocked) {
    trace.push({ step: "recovery-window-saturated", channel: src.channel, historyCount, minTs, oldestTs });
    return { ingested: 0, recoveryPending: true, recoveryBlocked: true, historyOk: true };
  }

  const recoveryPending = !targeted && recovering && gapRows.length > RECOVERY_BATCH;
  const batch = targeted ? gapRows : (recoveryPending ? gapRows.slice(0, RECOVERY_BATCH) : gapRows);
  trace.push({
    step: "hist",
    channel: src.channel,
    count: msgs.length,
    eligible: gapRows.length,
    batch: batch.length,
    minTs,
    recovering,
    recoveryPending,
  });

  for (const m of batch) {
    const msgId = m.idMessage;
    const ts = Number(m.timestamp || 0);
    const typ = m.typeMessage || "";
    const senderId = m.senderId || "";
    const senderName = m.senderName || "";
    const outgoing = m.type === "outgoing";
    if (!msgId || !ts) continue;
    if (!targeted && (ts <= minTs || (!recovering && (nowSec - ts) > CEIL))) continue;

    // Targeted repair is source-local and never advances checkpoints.
    if (!targeted && ts > maxTs) maxTs = ts;
    if (!["textMessage", "extendedTextMessage", "imageMessage", "videoMessage", "audioMessage", "quotedMessage"].includes(typ)) continue;

    if (outgoing) {
      if (!captureOutgoing) continue;
    } else {
      if (adminOnly && admins.length && !admins.includes(senderId)) continue;
      if (blockIds.length && blockIds.includes(senderId)) continue;
      if (blockNames.length && blockNames.some((bn) => senderName.includes(bn))) continue;
    }

    const { data: dup } = await sb.from("channel_updates").select("id,image_url,created_at,channel").eq("ext_msg_id", msgId).maybeSingle();
    if (dup && !targeted) continue;

    const mime = m.mimeType || m.fileMessageData?.mimeType || "";
    const mediaKind = waMessageMediaKind(typ, mime);
    const isImg = mediaKind === "image";
    const isVid = mediaKind === "video";
    const isAud = mediaKind === "audio";
    // A group reply (#1514 option 2, v7 §44.3/§48) is closed to visitors from the moment it is ingested ('intake', waiting): inserted with the intake marker closed,
    // proven (identity + quoted parent) in one server call, and never shown on its own by the public group-source reader.
    const groupReply = groupReplyPendingAdmission(m, src.channel);
    const caption = m.caption || m.fileMessageData?.caption || "";
    const bodyText = m.textMessage || m.extendedTextMessage?.text || giluiYomiQuotedText(m, src.channel) || caption || "";

    if (isBlockedText(bodyText, blockText)) {
      trace.push({ msgId, step: "blocked-text", channel: src.channel });
      continue;
    }

    // A public source group's incoming message: text gets the text proof (unchanged); plain image, video or Ogg audio gets the media proof.
    const route = waGroupMessageRoute({ worldGroup: WORLD_GROUP_CHANNELS.has(src.channel), outgoing, chatId, typeMessage: typ, mediaKind });
    // Targeted recovery of an EXISTING private group media (opened for the media path by a reviewed backfill file): re-read the bytes
    // only, the private original already exists. Without the opened intake marker the server refuses the proof and nothing changes.
    // A reply is never recovered into the public media path (#1514 option 2): it stays closed until Community admission.
    const groupBackfill = !!dup && targeted && route.groupMedia && waIsPrivateMediaRef(dup.image_url) && !groupReply;
    const verifiedBackfill = groupBackfill && verifiedRecovery;
    if (verifiedRecovery && !groupBackfill) { trace.push({ msgId, step: "verified-recovery-not-recoverable" }); continue; }
    if (verifiedBackfill && (m.type !== "incoming" || dup.channel !== src.channel || Date.parse(dup.created_at) !== ts * 1000)) {
      trace.push({ msgId, step: "group-media-source-envelope-mismatch" }); continue;
    }
    const keep: { media?: MediaBytes } = {};
    let imageUrl: string | null = null;
    if (verifiedBackfill) {
      try {
        const media = await waReadPrivateGroupMedia({ sb, updateId: dup.id, objectRef: dup.image_url, kind: route.kind });
        if (verifyOnly) {
          const assetId = await waStableAssetId(src.channel, msgId);
          const path = waPublicMediaPath(route.kind, assetId, ts, media.ext);
          const publicCopy = await waInspectPublicGroupMedia({ sb, bucket: MEDIA_2029_BUCKET, path, media });
          trace.push({ msgId, step: "group-media-verified-read", sender_jid_sha256: await waGroupSenderFingerprint(senderId), source: { mime: media.ct, size: media.buf.byteLength, sha256: media.sha256 }, publicCopy });
          continue;
        }
        keep.media = media;
      } catch (e) { trace.push({ msgId, step: "group-media-source-check-failed", reason: String(e) }); break; }
    }
    // A targeted duplicate that already has its media is not downloaded or stored again (no second private copy), unless it is a backfill.
    if (!verifiedBackfill && (isImg || isVid || isAud) && (!dup || !dup.image_url || groupBackfill)) {
      let dl = m.downloadUrl || m.fileMessageData?.downloadUrl || "";
      if (!dl) {
        try {
          const d = await waAdmin("downloadFile", { chatId, idMessage: msgId }, "POST") as { result?: { downloadUrl?: string }; downloadUrl?: string };
          dl = d?.result?.downloadUrl || d?.downloadUrl || "";
        } catch { /* noop */ }
      }
      if (dl && groupBackfill) {
        const media = await fetchMedia(dl, msgId, mediaKind as "image" | "video");
        if (media) keep.media = media;
      } else if (dl) imageUrl = await rehost(
        dl,
        msgId,
        mediaKind as "image" | "video" | "audio",
        channelStatus(src.channel) !== "live",
        ts,
        src.channel,
        route.groupMedia ? keep : undefined,
      );
    }

    // Do not turn a failed image into a text-only publication or advance the poll watermark past it.
    if (isImg && STORY_LIVE_CHANNELS.has(src.channel) && !dup?.image_url && !imageUrl) {
      trace.push({ msgId, step: "public-image-retry" });
      retryImageAt = Math.min(retryImageAt, ts);
      continue;
    }

    if (dup) {
      if (targeted && imageUrl && !dup.image_url) {
        const { error: repairError } = await sb.from("channel_updates").update({ image_url: imageUrl }).eq("id", dup.id);
        if (repairError) trace.push({ msgId, step: "targeted-media-repair-fail", error: String(repairError.message || repairError) });
        else { n++; trace.push({ msgId, step: "targeted-media-repaired", channel: src.channel }); }
      } else if (groupBackfill && keep.media && route.kind) {
        const r = await waProveAndPublishGroupMedia({ sb, trace, bucket: MEDIA_2029_BUCKET, updateId: dup.id, source: src, msgId, chatId,
          senderId, typeMessage: typ, kind: route.kind, sourceTs: ts, media: keep.media, verifyCopy: verifiedRecovery || route.kind === "audio" });
        if (r.published) n++;
        else if (verifiedRecovery) break;
      } else {
        trace.push({ msgId, step: "targeted-duplicate-no-repair", channel: src.channel });
      }
      continue;
    }

    if (!bodyText && !imageUrl) continue;
    const text = bodyText || (isVid ? "🎬 עדכון וידאו" : isAud ? "🎧 הקלטה" : "📷 עדכון");
    const isBotApi = outgoing && !!m.sendByApi;
    const rawCredit = isBotApi
      ? BOT_CREDIT
      : (outgoing
        ? (outgoingContributor || brandCredit)
        : (useSenderName ? (senderName || brandCredit) : brandCredit));
    const credit = isBotApi ? rawCredit : canonicalCredit(rawCredit, aliasMap);
    const source = isBotApi ? "ai" : "auto";
    // Stable writer id only on an unambiguous human alias hit; bot/API, ambiguous and unmatched stay null.
    const contributorId = resolveWriterContributorId(rawCredit, writerIndex, { isBotApi });

    const ins = await sb.from("channel_updates").insert({
      channel: src.channel,
      text,
      image_url: imageUrl,
      source,
      credit,
      contributor_id: contributorId,
      group_source_intake_public: groupReply ? false : waGroupIntakePublic(route, imageUrl),
      priority: src.priority ?? 50,
      status: channelStatus(src.channel),
      ext_msg_id: msgId,
      created_at: new Date(ts * 1000).toISOString(),
    }).select("id").single();
    if (ins.error) {
      trace.push({ msgId, step: "insert-fail", error: String(ins.error.message || ins.error) });
      if (isImg && STORY_LIVE_CHANNELS.has(src.channel))
        retryImageAt = Math.min(retryImageAt, ts);
    } else {
      n++;
      // #1448 (ZURIEL 24.11.2026): a new "אור הגאולה" item is titled from its source right away (official YouTube title,
      // then its caption). No AI here; without a source title the item stays visible and is HELD for search.
      if (STORY_LIVE_CHANNELS.has(src.channel)) {
        try {
          const seo = await orGeulaIntakeUpdate({ channel: src.channel, text, image_url: imageUrl, link_url: null, seo_title: null, thumb_url: null });
          if (seo?.update) {
            const { error: seoError } = await sb.from("channel_updates").update(seo.update).eq("id", ins.data?.id);
            trace.push({ msgId, step: "or-geula-seo", kind: seo.kind, source: seo.decision.source, held: seo.decision.held, error: seoError?.message || null });
          }
        } catch (e) { trace.push({ msgId, step: "or-geula-seo", error: String((e as Error)?.message || e) }); }
      }
      // Positive group provenance (private side table). Identity comes ONLY from senderId (JID) -> contributors.phone,
      // never from senderName/credit. Any failure leaves the row without proof => excluded from public World reads.
      if (route.groupSource && !imageUrl) {
        // A reply: identity proof and quoted parent in ONE call (v2), on a row that was inserted private. Any other message: v1, as before.
        const pr = groupReply
          ? await sb.rpc("record_channel_update_group_proof_v2", {
            p_update_id: ins.data?.id, p_source_id: src.id, p_ext_msg_id: msgId, p_group_chat_id: chatId,
            p_sender_jid: senderId, p_incoming: true, p_type_message: typ,
            p_quoted_parent_ext_msg_id: giluiYomiQuotedParent(m, src.channel),
          })
          : await sb.rpc("record_channel_update_group_proof_v1", {
            p_update_id: ins.data?.id, p_source_id: src.id, p_ext_msg_id: msgId, p_group_chat_id: chatId,
            p_sender_jid: senderId, p_incoming: true, p_type_message: typ,
          });
        // A failed proof leaves the row without proof => never in public World reads (a reply is private anyway).
        if (pr.error || pr.data?.ok !== true) trace.push({ msgId, step: "group-proof-skip", channel: src.channel, reason: String(pr.error?.message || pr.data?.error || "unknown") });
        else if (!groupReply) await admitGematria(ins.data?.id, text, msgId);
      } else if (route.groupMedia && route.kind && waIsPrivateMediaRef(imageUrl) && keep.media && !groupReply) {
        // A media reply is not proven or published here: it stays a private source (marker closed) until Community admission.
        // Image / video / audio: the same identity rule through the media proof; the public copy only if the server says publishable.
        await waProveAndPublishGroupMedia({ sb, trace, bucket: MEDIA_2029_BUCKET, updateId: ins.data?.id, source: src, msgId, chatId,
          senderId, typeMessage: typ, kind: route.kind, sourceTs: ts, media: keep.media, verifyCopy: route.kind === "audio" });
        await admitGematria(ins.data?.id, text, msgId);
      }
    }
  }

  // Keep independent messages moving, but leave the failed occurrence eligible on the next poll.
  // Rows already written are skipped by ext_msg_id. Never rewind a targeted repair.
  if (Number.isFinite(retryImageAt)) {
    if (!targeted && retryImageAt - 1 > minTs)
      await sb.from("channel_ingest_sources").update({ min_ts: retryImageAt - 1 }).eq("id", src.id);
    return { ingested: n, recoveryPending: true, recoveryBlocked: false, historyOk: false };
  }
  const upd: Record<string, unknown> = {};
  if (!targeted) {
    if (maxTs > minTs) upd.min_ts = maxTs - 120;
    // last_run_at means successful provider poll, including a valid empty history. During bounded
    // recovery we intentionally keep it stale until the whole known gap has been consumed.
    if (!recoveryPending) upd.last_run_at = new Date(nowSec * 1000).toISOString();
    if (Object.keys(upd).length) await sb.from("channel_ingest_sources").update(upd).eq("id", src.id);
  }
  return { ingested: n, recoveryPending, recoveryBlocked: false, historyOk: true };
}

// ── Wapito newsletter sources (ZURIEL 6.12.2026; channel reality-code). An EXTENSION of this mechanism, not a second one. ──────────────
// The logic lives in ../_shared/wapitoNewsletter.js (testable without Deno). A source row with provider='wapito' is read from the Wapito
// REST API with WAPITO_API_TOKEN (Edge secret, never logged, never in the DB). Each message becomes ONE private channel_updates row; nothing
// here publishes it or promotes it to the research tree. Green API sources never reach this code, and this code never calls Green.
const wapitoEnv = () => ({
  token: Deno.env.get("WAPITO_API_TOKEN") || "",
  base: Deno.env.get("WAPITO_API_BASE") || undefined,
  authScheme: Deno.env.get("WAPITO_AUTH_SCHEME") || "bearer",
});
const runWapito = (nowSec: number, force: boolean) => runWapitoSources({ sb, nowSec, force, trace, env: wapitoEnv() });
const probeWapito = (channel: string, nowSec: number) => probeWapitoSource({ sb, channel, nowSec, env: wapitoEnv() });

Deno.serve(async (req) => {
  if (!ADMIN_KEY) return new Response("not configured", { status: 503 });
  if (req.headers.get("x-fb-admin-key") !== ADMIN_KEY) return new Response("forbidden", { status: 403 });
  const u = new URL(req.url);
  trace = [];
  const nowSec = Date.now() / 1000;
  const force = u.searchParams.get("force") === "1";
  const recoverChannel = (u.searchParams.get("recover_channel") || "").trim();
  const recoverMessageId = (u.searchParams.get("recover_message_id") || "").trim();
  const recoverMessageIds = u.searchParams.getAll("recover_message_id").map(id => id.trim()).filter(Boolean);
  const targeted = !!recoverChannel || !!recoverMessageId;
  const verifyOnly = u.searchParams.get("recover_verify_only") === "1";
  const verifiedRecovery = verifyOnly || u.searchParams.get("recover_verified") === "1";
  if (recoverMessageIds.length > 50 || new Set(recoverMessageIds).size !== recoverMessageIds.length
    || (recoverMessageIds.length > 1 && !verifiedRecovery)) return new Response("invalid_verified_recovery_batch", { status: 400 });
  if (verifiedRecovery && !targeted) return new Response("verify_requires_target", { status: 400 });
  if (targeted && (!recoverChannel || !recoverMessageId)) {
    return new Response(JSON.stringify({ error: "targeted_recovery_requires_channel_and_message_id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Wapito (reality-code): independent of Green. A Green outage does not stop it, and a Wapito failure never changes the Green result.
  if (u.searchParams.get("wapito_probe") === "1") {
    const probeChannelName = (u.searchParams.get("channel") || "").trim();
    if (!probeChannelName) return new Response(JSON.stringify({ error: "wapito_probe_requires_channel" }), { status: 400, headers: { "Content-Type": "application/json" } });
    const p = await probeWapito(probeChannelName, nowSec);
    return new Response(JSON.stringify(p.body), { status: p.status, headers: { "Content-Type": "application/json" } });
  }
  const wapito = targeted ? null : await runWapito(nowSec, force);

  let providerState = "unknown";
  try {
    const state = await waAdmin("getStateInstance", {}, "GET") as { result?: { stateInstance?: string }; stateInstance?: string };
    providerState = String(state?.result?.stateInstance || state?.stateInstance || "unknown");
  } catch (e) {
    trace.push({ step: "provider-state-fail", error: String(e) });
  }
  if (providerState !== "authorized") {
    trace.push({ step: "provider-not-authorized", providerState });
    const body: any = {
      error: "green_not_authorized",
      providerState,
      ingested: 0,
      recoveryPending: 0,
      recoveryBlocked: 0,
      pollFailures: 0,
      ...(wapito ? { wapito } : {}),
    };
    if (u.searchParams.get("debug") === "1") body.trace = trace;
    return new Response(JSON.stringify(body), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }

  const aliasMap = await loadAliasMap();
  let sourceQuery = sb.from("channel_ingest_sources").select("*").eq("enabled", true);
  if (targeted) sourceQuery = sourceQuery.eq("channel", recoverChannel);
  const { data: allSources } = await sourceQuery;
  // Wapito sources were handled above; the Green loop below sees exactly the rows it saw before this extension.
  const sources = (allSources || []).filter((s: any) => providerOf(s) !== WAPITO_PROVIDER);
  if (targeted && !(sources || []).length) {
    return new Response(JSON.stringify({ error: "targeted_recovery_source_not_found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }
  let ingested = 0;
  let recoveryPending = 0;
  let recoveryBlocked = 0;
  let pollFailures = 0;
  for (const src of (sources || [])) {
    const every = Number(src.poll_every_min ?? 5);
    const last = src.last_run_at ? Date.parse(src.last_run_at) / 1000 : 0;
    if (!targeted && !force && last && (nowSec - last) < every * 60 - 10) {
      trace.push({ step: "skip", channel: src.channel, every });
      continue;
    }
    try {
      const r = await ingestSource(src, nowSec, aliasMap, targeted ? recoverMessageId : "", verifyOnly, verifiedRecovery, recoverMessageIds);
      ingested += r.ingested;
      if (r.recoveryPending) recoveryPending++;
      if (r.recoveryBlocked) recoveryBlocked++;
      if (!r.historyOk) pollFailures++;
    } catch (e) {
      pollFailures++;
      trace.push({ step: "src-throw", channel: src.channel, error: String(e) });
    }
  }
  const body: any = {
    ingested,
    aliases: aliasMap.size,
    recoveryPending,
    recoveryBlocked,
    pollFailures,
    targetedRecovery: targeted ? { channel: recoverChannel, messageId: recoverMessageId } : null,
    ...(wapito ? { wapito } : {}),
  };
  if (u.searchParams.get("debug") === "1") body.trace = trace;
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
});
