// The original release packet and server transaction use the same frozen manifest.
export const CIPHER_MEDIA_APPROVAL_SHA256 = "83bb893de4b0e97899105035b9d7ef78f55e8b15ba2d9c78dfa9b6e8fa2f0096";
const ARCHIVE_SHA256 = "01bcd29b3d3c91dad11189b5e84bea6f2797fdfa0cd19b7ba18de2f9e98022ff";
const ARCHIVE_SIZE = 3350096;
const IMAGE_COUNT = 64;
const CIPHER_COUNT = 16;
const TRANSACTION = "admin_apply_cipher_media_337_v1";

async function sha256(bytes) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

// Only the exact checked archive reaches this reader. Its ZIP entries have
// local sizes, no data descriptors and either stored or deflated contents.
function entriesFor(bytes) {
  const view = new DataView(bytes);
  const decoder = new TextDecoder();
  const entries = new Map();
  let offset = 0;
  while (offset + 30 <= view.byteLength && view.getUint32(offset, true) === 0x04034b50) {
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const nameOffset = offset + 30;
    const begin = nameOffset + nameLength + view.getUint16(offset + 28, true);
    const name = decoder.decode(new Uint8Array(bytes, nameOffset, nameLength));
    const method = view.getUint16(offset + 8, true);
    if (view.getUint16(offset + 6, true) !== 0 || ![0, 8].includes(method)
      || begin + size > view.byteLength || entries.has(name)) throw new Error("archive_structure");
    entries.set(name, { bin: new Uint8Array(bytes, begin, size), method });
    offset = begin + size;
  }
  return entries;
}

async function readEntry(entries, name) {
  const entry = entries.get(name);
  if (!entry) throw new Error("archive_entry");
  if (entry.method === 0) return new Blob([entry.bin]);
  const stream = new Blob([entry.bin]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).blob();
}

export async function readApprovedCipherMedia(file) {
  if (file.size !== ARCHIVE_SIZE) throw new Error("archive_hash");
  const bytes = await file.arrayBuffer();
  if (await sha256(bytes) !== ARCHIVE_SHA256) throw new Error("archive_hash");
  const entries = entriesFor(bytes);
  const approval = await readEntry(entries, "approval.json");
  if (await sha256(await approval.arrayBuffer()) !== CIPHER_MEDIA_APPROVAL_SHA256) throw new Error("archive_hash");
  const plan = JSON.parse(await (await readEntry(entries, "storage-public-upload.json")).text());
  if (plan.objects.length !== IMAGE_COUNT) throw new Error("asset_count");
  return Promise.all(plan.objects.map(async asset => {
    const original = await readEntry(entries, asset.packetEntry);
    if (original.size !== asset.byteCount || await sha256(await original.arrayBuffer()) !== asset.sha256) {
      throw new Error("asset_hash");
    }
    return { ...asset, file: new Blob([original], { type: asset.mimeType }) };
  }));
}

async function callTransaction(client, apply) {
  const result = await client.rpc(TRANSACTION, {
    p_approval_sha256: CIPHER_MEDIA_APPROVAL_SHA256,
    p_apply: apply,
  });
  if (result.error?.code === "PGRST202") throw new Error("gate_unavailable");
  if (result.error?.code === "42501") throw new Error("admin_required");
  if (result.error) throw new Error("transaction_refused");
  if (result.data?.approvalSha256 !== CIPHER_MEDIA_APPROVAL_SHA256
    || result.data.checked !== CIPHER_COUNT || result.data.assets !== IMAGE_COUNT
    || (apply && result.data.changed + result.data.alreadyApplied !== CIPHER_COUNT)) {
    throw new Error("invalid_receipt");
  }
  return result.data;
}

export async function applyApprovedCipherMedia(client, assets, onProgress = () => {}, readPublic = fetch) {
  if (assets.length !== IMAGE_COUNT) throw new Error("asset_count");
  await callTransaction(client, false);
  const storage = client.storage.from("gallery");
  let completed = 0;
  for (const asset of assets) {
    // An occupied path can be reused only if its public bytes match exactly.
    await storage.upload(asset.objectPath, asset.file, { contentType: asset.mimeType, upsert: false });
    const response = await readPublic(asset.url, { cache: "no-store", credentials: "omit" });
    if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== asset.mimeType) throw new Error("asset_upload");
    const saved = await response.arrayBuffer();
    if (saved.byteLength !== asset.byteCount || await sha256(saved) !== asset.sha256) throw new Error("asset_readback");
    completed += 1;
    onProgress(completed);
  }
  return callTransaction(client, true);
}
