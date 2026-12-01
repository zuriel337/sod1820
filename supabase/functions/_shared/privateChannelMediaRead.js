// Private channel media read for an authorised chat session (video_transcription_law v3 §2/§2א).
// Extends the existing private-audio owner (privateChannelAudioTranscript.js) with a READ-ONLY action:
// the bound private original (audio, video or image) is returned as bounded base64 chunks to the
// admin-key caller (public.video_translate is executable only by the database owner).
// Invariants, as in the audio owner:
//   - no signed URL, Storage credential or public copy is ever returned or created;
//   - the source row and Storage object are never written; no transcript, finding or identity write;
//   - the source binding (status=private, image_url=storage-object:<id>, exact message id and time,
//     exact size) is checked before and after every read.
// Transcription itself happens in the chat session (local model), never through an external-token automation.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KINDS = {
  'audio/ogg': { dir: 'audio', ext: 'ogg' },
  'video/mp4': { dir: 'video', ext: 'mp4' },
  'image/jpeg': { dir: 'image', ext: 'jpg' },
};
export const PRIVATE_MEDIA_READ_ACTION = 'read_private_channel_media';
export const MAX_PRIVATE_MEDIA_CHUNK = 4 * 1024 * 1024;
export const MAX_PRIVATE_MEDIA_SIZE = 64 * 1024 * 1024;
export const privateMediaReadAction = action => action === PRIVATE_MEDIA_READ_ACTION;

const fail = error => ({ ok: false, error });
const pathFor = kind => new RegExp(`^sod1820\\/2029\\/unresolved\\/\\d{4}\\/\\d{2}\\/[0-9a-f-]{36}\\/${kind.dir}\\/original\\.${kind.ext}$`);
const witness = row => row ? JSON.stringify([row.id, row.image_url, row.status, row.created_at, row.ext_msg_id, row.contributor_id, row.channel]) : null;
const sha256 = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  v => v.toString(16).padStart(2, '0')).join('');
const toBase64 = bytes => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

// mode 'receipt': full read, returns size + sha256 only (verifies the reassembled copy later).
// mode 'chunk'  : returns bytes [offset, offset+length) as base64, plus the chunk's sha256.
export async function readPrivateChannelMedia(body, io) {
  if (!privateMediaReadAction(body.action)) return fail('invalid_action');
  const id = String(body.channel_update_id || ''), objectId = String(body.storage_object_id || '');
  if (!UUID.test(id) || !UUID.test(objectId)) return fail('invalid_private_media_reference');
  const expectedSize = Number(body.expected_size);
  if (!Number.isSafeInteger(expectedSize) || expectedSize <= 0 || expectedSize > MAX_PRIVATE_MEDIA_SIZE) return fail('invalid_expected_size');
  const mode = body.mode === 'receipt' ? 'receipt' : body.mode === 'chunk' ? 'chunk' : null;
  if (!mode) return fail('invalid_mode');
  const offset = mode === 'chunk' ? Number(body.offset) : 0;
  const length = mode === 'chunk' ? Number(body.length) : expectedSize;
  if (mode === 'chunk' && (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length)
    || length <= 0 || length > MAX_PRIVATE_MEDIA_CHUNK || offset + length > expectedSize)) return fail('invalid_range');

  const source = await io.readSource(id);
  if (!source || source.id !== id || source.status !== 'private'
    || source.image_url !== `storage-object:${objectId}`
    || source.ext_msg_id !== body.expected_message_id
    || Date.parse(source.created_at) !== Date.parse(body.expected_created_at)) return fail('source_binding_mismatch');
  const before = witness(source);
  const resolved = await io.resolvePrivate(id, objectId);
  const kind = KINDS[resolved?.mime];
  if (!resolved?.ok || resolved.bucket !== 'submission-inbox' || !kind || !pathFor(kind).test(resolved.path || '')
    || Number(resolved.size) !== expectedSize) return fail('private_media_metadata_mismatch');

  const blob = mode === 'receipt'
    ? await io.download(resolved.bucket, resolved.path)
    : await io.downloadRange(resolved.bucket, resolved.path, offset, length);
  if (!blob || blob.size !== length) return fail('private_media_bytes_mismatch');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (witness(await io.readSource(id)) !== before) return fail('source_changed');

  const receipt = { channel_update_id: id, storage_object_id: objectId, mime: resolved.mime,
    size: expectedSize, public: false, source_unchanged: true };
  if (mode === 'receipt') return { ok: true, state: 'receipt', receipt: { ...receipt, sha256: await sha256(bytes) } };
  return { ok: true, state: 'chunk', receipt, offset, length,
    chunk_sha256: await sha256(bytes), chunk_base64: toBase64(bytes), done: offset + length === expectedSize };
}
