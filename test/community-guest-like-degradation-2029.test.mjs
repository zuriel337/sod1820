// Guests keep liking while the named-likes SQL is not applied yet (deploy order: client first): the guest like button never waits for the liker list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync('src/components/ReactionBar.jsx', 'utf8');
test('the like button records at once: no confirmation step, a guest is never blocked by the missing list', () => {
  // the press is a direct toggle; it opens nothing
  assert.match(src, /onClick=\{\(\) => toggle\(e\)\}/);
  assert.doesNotMatch(src, /onClick=\{namedLike \? openLikers/);
  assert.doesNotMatch(src, /סמן לייק כאורח/);
  assert.doesNotMatch(src, /בטל את הלייק שלי/);
  // a guest like never waits for the list: guestLike is computed from `registered`, not from the list
  assert.match(src, /guestLike = repeatable && e === "👍" && \(!registered \|\| readerMissing\)/);
});
test('a failed liker read shows the notice and keeps the page working', () => {
  assert.match(src, /לא ניתן להציג את השמות כרגע/);
  assert.match(src, /setLikersFailed\(result\.failed\)/);
});
test('the guest request is the existing anonymous repeatable mutation', () => {
  assert.match(src, /guestLike \? "community-repeatable-like"/);
});
test('community_like_accounts_v1 missing (PGRST202) is a failed list, not a broken page', () => {
  assert.match(src, /community_like_accounts_v1/);
  assert.match(src, /PGRST202/);
});
test('a member keeps liking (today\'s path) while the list reader is not applied yet', () => {
  assert.match(src, /guestLike = repeatable && e === "👍" && \(!registered \|\| readerMissing\)/);
  assert.match(src, /namedLike = repeatable && e === "👍" && registered && !readerMissing/);
});

test('overlapping liker avatars open the list; the list is read for visible rows only', () => {
  assert.match(src, /onClick=\{openLikers\}/);
  assert.match(src, /marginInlineStart: index === 0 \? 0 : -8/);
  assert.match(src, /new IntersectionObserver/);
  assert.match(src, /COMMUNITY_LIKER_STACK = 4/);
});
test('guests and historic likes get a counter and no identity; a picture is only a trusted public address', () => {
  assert.match(src, /COMMUNITY_LIKER_GUEST/);
  assert.match(src, /named = \(head\?\.accounts \|\| \[\]\)\.filter\(account => account\.name !== COMMUNITY_LIKER_GUEST\)/);
});

const loader = readFileSync('src/lib/community/communityLikeSummaries.js', 'utf8');
test('like avatars come from one batched read, bounded and cached, not one read per message', () => {
  assert.match(loader, /community_like_summaries_v1/);
  assert.match(loader, /BATCH_MAX = 40/);
  assert.match(loader, /setTimeout\(flush, BATCH_DELAY_MS\)/);
  assert.match(src, /loadLikeSummary\(id, myKey\)/);
  // the row never calls the per-message list reader except while the list is open or when a member needs the direction of a first press
  assert.equal((src.match(/readLikerList\(/g) || []).length, 3, 'definition + open list + first-press read');
});
test('a missing batch reader (PGRST202) is silent: rows keep the count and the direct like', () => {
  assert.match(loader, /PGRST202[\s\S]{0,80}missing = true/);
  assert.match(src, /result\.status === "ok"/);
});
test('avatars use the canonical display helpers and the same host allow-list as the database', () => {
  assert.match(loader, /displayAvatarUrl\(safe, \{ size: AVATAR_PX \}\)/);
  for (const host of ['/storage/v1/object/public/', 'sod1820.co.il', 'googleusercontent'])
    assert.ok(loader.includes(host), host);
  assert.doesNotMatch(loader, /europosters/);
});
test('the archive/historic remainder is explained, so the list and the counter reconcile', () => {
  assert.match(src, /ועוד \$\{count\("👍"\) - likers\.total\} לייקים מהארכיון ומהמערכת, ללא שמות/);
});
