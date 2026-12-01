import test from 'node:test';
import assert from 'node:assert/strict';
import { readPrivateChannelMedia, MAX_PRIVATE_MEDIA_CHUNK } from '../supabase/functions/_shared/privateChannelMediaRead.js';

const id = 'dc29c148-a3c7-45dd-9a6c-225ce6acc9f8', object = 'f5109193-6165-4ebc-8387-52b195f6edcc';
const SIZE = 1000;
const bytes = Uint8Array.from({ length: SIZE }, (_, i) => i % 251);
const base = { action: 'read_private_channel_media', channel_update_id: id, storage_object_id: object,
  expected_size: SIZE, expected_message_id: 'exact-message', expected_created_at: '2026-11-29T16:05:00Z' };

function fixture(mime = 'video/mp4', path = 'sod1820/2029/unresolved/2026/11/ed505ab1-aff7-4a5f-a697-a758b411f718/video/original.mp4') {
  const f = {
    source: { id, image_url: `storage-object:${object}`, status: 'private', ext_msg_id: base.expected_message_id,
      created_at: base.expected_created_at, contributor_id: null, channel: 'torat-haremez' },
    resolved: { ok: true, bucket: 'submission-inbox', path, mime, size: SIZE },
    calls: [],
  };
  f.io = {
    readSource: async () => ({ ...f.source }),
    resolvePrivate: async () => f.resolved,
    download: async () => { f.calls.push('full'); return new Blob([bytes], { type: mime }); },
    downloadRange: async (_b, _p, o, l) => { f.calls.push(`range:${o}:${l}`); return new Blob([bytes.slice(o, o + l)], { type: mime }); },
  };
  return f;
}

const b64decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

test('receipt returns size and sha256 only, never bytes, URL or credential', async () => {
  const f = fixture(), r = await readPrivateChannelMedia({ ...base, mode: 'receipt' }, f.io);
  assert.equal(r.state, 'receipt'); assert.match(r.receipt.sha256, /^[a-f0-9]{64}$/);
  assert.equal(r.receipt.public, false); assert.equal(r.receipt.size, SIZE);
  const text = JSON.stringify(r);
  for (const banned of ['signed', 'url', 'token', 'chunk_base64']) assert.ok(!text.toLowerCase().includes(banned), banned);
  assert.deepEqual(f.calls, ['full']);
});

test('chunks reassemble byte-identically and match the receipt hash', async () => {
  const f = fixture();
  const receipt = await readPrivateChannelMedia({ ...base, mode: 'receipt' }, f.io);
  const parts = []; let offset = 0;
  while (offset < SIZE) {
    const length = Math.min(300, SIZE - offset);
    const r = await readPrivateChannelMedia({ ...base, mode: 'chunk', offset, length }, f.io);
    assert.equal(r.ok, true); assert.equal(r.offset, offset); assert.equal(r.length, length);
    parts.push(b64decode(r.chunk_base64)); offset += length;
    assert.equal(r.done, offset === SIZE);
  }
  const all = new Uint8Array(SIZE); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', all)), v => v.toString(16).padStart(2, '0')).join('');
  assert.equal(hash, receipt.receipt.sha256);
});

test('audio and image originals are readable under their exact canonical paths', async () => {
  const a = fixture('audio/ogg', 'sod1820/2029/unresolved/2026/11/ed505ab1-aff7-4a5f-a697-a758b411f718/audio/original.ogg');
  assert.equal((await readPrivateChannelMedia({ ...base, mode: 'receipt' }, a.io)).ok, true);
  const i = fixture('image/jpeg', 'sod1820/2029/unresolved/2026/10/ed505ab1-aff7-4a5f-a697-a758b411f718/image/original.jpg');
  assert.equal((await readPrivateChannelMedia({ ...base, mode: 'receipt' }, i.io)).ok, true);
});

test('wrong source binding, privacy, message id or time never reads bytes', async () => {
  for (const change of [{ image_url: 'storage-object:other' }, { status: 'live' }, { ext_msg_id: 'other' }, { created_at: '2026-11-30T16:05:00Z' }]) {
    const f = fixture(); Object.assign(f.source, change);
    assert.equal((await readPrivateChannelMedia({ ...base, mode: 'receipt' }, f.io)).error, 'source_binding_mismatch');
    assert.deepEqual(f.calls, []);
  }
});

test('wrong bucket, path, kind/extension mismatch, MIME or size fails closed before reading', async () => {
  const cases = [
    { bucket: 'media' },
    { path: '../original.mp4' },
    { path: 'sod1820/2029/unresolved/2026/11/ed505ab1-aff7-4a5f-a697-a758b411f718/image/original.mp4' },
    { mime: 'application/pdf' },
    { size: SIZE + 1 },
  ];
  for (const change of cases) {
    const f = fixture(); Object.assign(f.resolved, change);
    assert.equal((await readPrivateChannelMedia({ ...base, mode: 'receipt' }, f.io)).error, 'private_media_metadata_mismatch');
    assert.deepEqual(f.calls, []);
  }
});

test('invalid action, mode, size or range is refused without any I/O', async () => {
  const f = fixture();
  assert.equal((await readPrivateChannelMedia({ ...base, action: 'transcribe_private_audio', mode: 'receipt' }, f.io)).error, 'invalid_action');
  assert.equal((await readPrivateChannelMedia({ ...base }, f.io)).error, 'invalid_mode');
  assert.equal((await readPrivateChannelMedia({ ...base, expected_size: 0, mode: 'receipt' }, f.io)).error, 'invalid_expected_size');
  for (const range of [{ offset: -1, length: 10 }, { offset: 0, length: 0 }, { offset: 990, length: 20 },
    { offset: 0, length: MAX_PRIVATE_MEDIA_CHUNK + 1 }]) {
    assert.equal((await readPrivateChannelMedia({ ...base, mode: 'chunk', ...range }, f.io)).error, 'invalid_range');
  }
  assert.deepEqual(f.calls, []);
});

test('short read or source change during the read fails closed', async () => {
  const f = fixture(); f.io.downloadRange = async () => new Blob([bytes.slice(0, 5)]);
  assert.equal((await readPrivateChannelMedia({ ...base, mode: 'chunk', offset: 0, length: 10 }, f.io)).error, 'private_media_bytes_mismatch');
  const g = fixture(); let n = 0;
  g.io.readSource = async () => ({ ...g.source, contributor_id: n++ ? 'changed' : null });
  assert.equal((await readPrivateChannelMedia({ ...base, mode: 'receipt' }, g.io)).error, 'source_changed');
});
