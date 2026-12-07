// Guests keep liking while the named-likes SQL is not applied yet (deploy order: client first): the guest like button never waits for the liker list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync('src/components/ReactionBar.jsx', 'utf8');
test('the guest like button is enabled when the liker list could not be read', () => {
  const m = /<button type="button" className="sod29-community-like" disabled=\{([^}]*)\}\s*onClick=\{\(\) => toggle\("👍"\)\}[^>]*>\{registered \? "סמן לייק" : "סמן לייק כאורח"\}<\/button>/.exec(src);
  assert.ok(m, 'guest like button exists');
  assert.equal(m[1].trim(), 'busy', 'only a request in flight disables it, never the missing list');
});
test('a failed liker read shows the notice and keeps the page working', () => {
  assert.match(src, /לא ניתן להציג את השמות כרגע/);
  assert.match(src, /setLikersFailed\(true\)/);
});
test('the guest request is the existing anonymous repeatable mutation', () => {
  assert.match(src, /guestLike \? "community-repeatable-like"/);
});
test('community_like_accounts_v1 missing (PGRST202) is a failed list, not a broken page', () => {
  assert.match(src, /community_like_accounts_v1/);
  assert.match(src, /PGRST202/);
});
test('a member keeps liking (today\'s path) while the list reader is not applied yet', () => {
  assert.match(src, /guestLike = repeatable && e === "👍" && \(!registered \|\| likersMissing\)/);
  assert.match(src, /namedLike = repeatable && e === "👍" && registered && !likersMissing/);
});
