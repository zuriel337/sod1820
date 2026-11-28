import test from 'node:test';
import assert from 'node:assert/strict';
import { waGroupMessageRoute, waProveAndPublishGroupMedia } from '../supabase/functions/_shared/waGroupMedia.js';
import { groupMediaFromRow } from '../src/lib/research/worldGroupSource.js';

test('reviewed audio requires explicit opt-in and the incoming plain-group envelope', () => {
  const input = { worldGroup: true, chatId: 'test@g.us', typeMessage: 'audioMessage', mediaKind: 'audio' };
  assert.equal(waGroupMessageRoute(input).groupMedia, false);
  assert.equal(waGroupMessageRoute({ ...input, reviewedAudio: true }).kind, 'audio');
  for (const delta of [{ outgoing: true }, { worldGroup: false }, { typeMessage: 'quotedMessage' }, { mediaKind: 'video' }, { chatId: 'test@c.us' }])
    assert.equal(waGroupMessageRoute({ ...input, reviewedAudio: true, ...delta }).groupMedia, false);
});

test('audio copy keeps exact bytes, requires a server proof and verifies the public copy', async () => {
  const bytes = new Uint8Array(32); bytes.set(new TextEncoder().encode('OggS'));
  const args = { trace: [], bucket: 'media', updateId: 'source', source: { id: 'group', channel: 'torat-haremez' },
    msgId: 'message', chatId: 'group@g.us', senderId: 'sender@c.us', typeMessage: 'audioMessage', kind: 'audio',
    sourceTs: 1794897278, media: { buf: bytes, ct: 'audio/ogg', ext: 'ogg' }, verifyCopy: true };
  for (const allowed of [false, true]) {
    const calls = []; let stored = false;
    const sb = { rpc: async name => { calls.push(name); return { data: { ok: true, publishable: allowed } }; },
      storage: { from: () => ({ download: async () => stored ? { data: new Blob([bytes], { type: 'audio/ogg' }) } : { error: { status: 404 } },
        upload: async (_path, data, options) => { calls.push('upload'); assert.equal(data, bytes); assert.equal(options.upsert, false); stored = true; return {}; } }) } };
    const result = await waProveAndPublishGroupMedia({ ...args, sb });
    assert.equal(result.published, allowed);
    assert.equal(calls.includes('upload'), allowed);
    if (allowed) { assert.equal(result.receipt.verified, true); assert.match(result.path, /\/audio\/.*\/original\.ogg$/); }
    calls.length = 0;
    assert.equal((await waProveAndPublishGroupMedia({ ...args, sb, verifyCopy: false })).published, false);
    assert.equal(calls.length, 0);
  }
});

test('private and signed audio URLs never reach the public player', () => {
  for (const url of ['storage-object:0918a412-d77a-47a6-aa1d-39caf0151a83', 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/sign/submission-inbox/a.ogg?token=x'])
    assert.equal(groupMediaFromRow({ media_kind: 'audio', media_url: url }), null);
});
