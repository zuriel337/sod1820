// Static contract for the PROPOSED member push sender and its SQL (no deploy, no network).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const fn = readFileSync('supabase/functions/notify-member-push/index.ts', 'utf8');
const sql = readFileSync('docs/reviews/personal-channels-delivery-20261207/C3b-push-projection.sql', 'utf8');
const sendPush = readFileSync('supabase/functions/send-push/index.ts', 'utf8');

test('auth is the header key only, no body/query fallback', () => {
  assert.match(fn, /req\.headers\.get\("x-fb-admin-key"\) !== ADMIN_KEY/);
  assert.match(fn, /FB_ADMIN_KEY/);
  assert.doesNotMatch(fn, /searchParams\.get\("(admin_)?key/);
  assert.doesNotMatch(fn, /admin_key/);
});
test('claims before sending and releases when nothing accepted', () => {
  assert.ok(fn.indexOf('notification_push_claim_v1') < fn.indexOf('sendNotification'));
  assert.match(fn, /notification_push_release_v1/);
});
test('sends only to the notification owner subscriptions, never the whole table', () => {
  assert.match(fn, /notification_push_subscriptions_v1", \{ p_user: t\.user_id/);
  assert.doesNotMatch(fn, /from\("push_subscriptions"\)|rest\/v1\/push_subscriptions\?select/);
});
test('send-push broadcast tool is not referenced or changed by the member sender', () => {
  assert.doesNotMatch(fn, /functions\/v1\/send-push/);
  assert.match(sendPush, /PUSH_ADMIN_KEY/);
});
test('SQL: service_role only, consent gate reused, dm body excluded, no spec guard', () => {
  assert.match(sql, /fn_notification_channel_allowed_v1\(n\.user_id, 'push'/);
  assert.match(sql, /n\.kind = 'dm' then null/);
  assert.doesNotMatch(sql, /SPEC-ONLY-GUARD|raise exception/);
  assert.equal((sql.match(/grant execute on function public\.notification_push_\w+\(.*\) to service_role;/g) || []).length, 4);
  assert.doesNotMatch(sql, /to (anon|authenticated|public)\b/);
});
