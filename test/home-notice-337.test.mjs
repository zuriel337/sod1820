// The word after the latest updates (ZURIEL 29.12.2026): right after them, lazy, in a held place, with the footer's own two ways to join.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const home = read("src/components/experience2029/HomeLiving2029.jsx"), notice = read("src/components/experience2029/HomeNotice2029.jsx");

test("it stands right after the updates, in both forms of the Home, and loads apart", () => {
  assert.match(home, /const HomeNotice337 = lazy\(\(\) => import\("\.\/HomeNotice2029\.jsx"\)\)/);
  assert.match(home, /children:\[updates,h\('div',\{className:'notice337',id:'home-newsletter',children/);
  assert.match(read("src/components/experience2029/royalHome337.css"), /\.notice337\{min-height:\d{3}px/);
  assert.match(home, /h\(PalaceReview337,\{under:afterUpdates\}\) : afterUpdates, riverEntry/);
});

test("it joins through the footer's one button only, and speaks as the system", () => {
  assert.match(notice, /<JoinUpdates2029 tone="is-primary" \/>/);
  assert.doesNotMatch(notice, /https?:\/\/|fetch\(|supabase\.|localStorage|<form|<input|<button|<a /);
  assert.doesNotMatch(notice.replace(/\/\/.*$/gm, ""), /בעלים|בעל האתר/);
});

test("one invitation on the page: the old card is gone from the short Home, and its address leads here", () => {
  const page = read("src/components/experience2029/HomeComposition2029.jsx");
  assert.match(page, /showSections && !gateHome && <>\s*<section id="home-newsletter"/);
  assert.equal(home.match(/id:'home-newsletter'/g).length, 1);
});
