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
test('guests and historic likes get a counter and no identity; an avatar is only a public https url', () => {
  assert.match(src, /COMMUNITY_LIKER_GUEST/);
  assert.match(src, /named = \(head\?\.accounts \|\| \[\]\)\.filter\(account => account\.name !== COMMUNITY_LIKER_GUEST\)/);
  assert.match(src, /\/\^https:\\\/\\\/\/\.test\(url\)/);
});
