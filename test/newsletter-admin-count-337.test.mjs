import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { mailingRecipients, readMailSubscribers, readMemberChannelEvidence } from '../src/lib/admin2029/adminFront2029.js';
import client, { sendNewsletter } from '../src/lib/supabaseApi2029.js';

const row = { active: true, email_purposes: ['general'], created_at: '2026-01-01T00:00:00Z' };
function rest(fetch) {
  return createClient('https://fixture.invalid', 'synthetic', { global: { fetch }, auth: { persistSession: false } });
}

test('the mail summary crosses the REST cap and tied timestamps without losing 3 of 375 recipients', async () => {
  const rows = Array.from({ length: 1060 }, (_, i) => ({
    ...row, id: 1060 - i, email: i + '@example.invalid', active: i < 372 || i >= 1057,
  }));
  assert.equal(mailingRecipients(rows.slice(0, 1000), 'general').length, 372);
  for (const cap of [1000, 320]) {
    const offsets = [];
    const db = rest(async (url, options) => {
      const q = new URL(url).searchParams;
      assert.equal(q.get('order'), 'created_at.desc,id.desc');
      assert.equal(new Headers(options.headers).get('prefer'), 'count=exact');
      const start = Number(q.get('offset')), end = Math.min(start + Math.min(cap, Number(q.get('limit'))), rows.length);
      offsets.push(start);
      return Response.json(rows.slice(start, end), { status: 206, headers: { 'content-range': start + '-' + (end - 1) + '/' + rows.length } });
    });
    const full = await readMailSubscribers(db);
    assert.deepEqual(offsets, cap === 1000 ? [0, 500, 1000] : [0, 320, 640, 960]);
    assert.equal(full.length, 1060);
    assert.equal(mailingRecipients(full, 'general').length, 375);
  }
});

test('read fails closed on missing count, interrupted or changing pages, and repeated rows', async () => {
  for (const response of [
    Response.json([]), Response.json([], { headers: { 'content-range': '*/2' } }),
    Response.json([{ id: 2 }], { headers: { 'content-range': '1-1/3' } }),
    Response.json([{ id: 1 }], { headers: { 'content-range': '1-1/2' } }),
    Response.json({ message: 'forbidden' }, { status: 403 }),
  ]) {
    const pages = [Response.json([{ id: 1 }], { headers: { 'content-range': '0-0/2' } }), response];
    await assert.rejects(readMailSubscribers(rest(async () => pages.shift())));
  }
  const empty = rest(async () => Response.json([], { headers: { 'content-range': '*/0' } }));
  assert.deepEqual(await readMailSubscribers(empty), []);
});

test('consent and removals precede normalized address deduplication', () => {
  const ok = { ...row, email: 'a@example.invalid', email_purposes: ['general', 'site-updates'] };
  const rows = [{ ...ok, active: false }, { ...ok, email: 'b@example.invalid', unsubscribed_at: row.created_at },
    { ...ok, email: ' ', site_updates_consented_at: row.created_at }, { ...ok, site_updates_consented_at: 'invalid' },
    { ...ok, email: ' A@example.invalid ', site_updates_consented_at: row.created_at }];
  assert.deepEqual(mailingRecipients(rows, 'general'), [rows[3]]);
  assert.deepEqual(mailingRecipients(rows, 'site-updates'), [rows[4]]);
  assert.deepEqual(mailingRecipients(rows, 'site-openings'), []);
});

test('actual SDK reports safe HTTP diagnostics without echoing server or provider text', async t => {
  const id = '12345678-1234-1234-1234-123456789012';
  const invoke = () => sendNewsletter({ subject: '', html: '', purpose: 'general', dryRun: true });
  const replies = [
    Response.json({ error: 'public_reading_operation_denied' }, { status: 403 }),
    Response.json({ error: 'subscriber_read_failed', detail: 'secret' }, { status: 503, headers: { 'sb-request-id': id } }),
    new Response('secret', { status: 502, headers: { 'x-request-id': 'secret' } }),
    Response.json({ error: 'secret' }), Response.json({ count: null }),
    Response.json({ count: 375, audience: { purpose: 'site-updates', source: null } }),
    Response.json({ count: 375 }),
  ];
  const offline = rest(async () => replies.shift());
  t.mock.getter(client, 'functions', () => offline.functions);
  for (const message of ['public_reading_operation_denied · HTTP 403', 'subscriber_read_failed · HTTP 503 · ' + id,
    'newsletter_request_failed · HTTP 502', 'newsletter_request_failed', 'invalid_newsletter_count', 'invalid_newsletter_count']) {
    await assert.rejects(invoke(), { message });
  }
  assert.equal((await invoke()).count, 375);
});

test('admin_member_channel_evidence_v1 before SQL returns unknown without exposing private records', async () => {
  const reader = response => readMemberChannelEvidence(rest(async (url) => {
    assert.equal(new URL(url).pathname, '/rest/v1/rpc/admin_member_channel_evidence_v1');
    return response;
  }));
  assert.equal(await reader(Response.json({code:'PGRST202',message:'function unavailable'},{status:404})), null);
  await assert.rejects(reader(Response.json({code:'42501',message:'forbidden'},{status:403})));
  const evidence = {channels:{email:{accepted_30d:0}}};
  assert.deepEqual(await reader(Response.json(evidence)), evidence);
});
