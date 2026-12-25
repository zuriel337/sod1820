// Royal Community tour v5 (337, 24.12.2026): the community shows messages as they came in. A message is not a finding in the tree.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tourEntries } from "../src/lib/community/communityRoyalTour2029.js";
import { ALTS5, isAlt5, DEFAULT_ALT5, chatText, mediaOf, messageRow, shareHrefOf, byDay5, voiceChanges, writersOf, sortNewest } from "../src/lib/community/communityRoyalTour5.js";

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const entries = tourEntries();

test("two alternatives, the existing chat is the default", () => {
  assert.deepEqual(ALTS5.map(a => a.id), ["chat", "stream"]);
  assert.equal(DEFAULT_ALT5, "chat");
  assert.ok(isAlt5("stream") && !isAlt5("tree"));
});

test("a picture or a video of the message is always shown, never replaced by a letter", () => {
  const withMedia = entries.filter(e => e.image || e.video);
  assert.ok(withMedia.length >= 20);
  for (const e of withMedia) {
    const m = mediaOf(e), row = messageRow(e);
    assert.ok(m && m.url, e.id);
    assert.equal(row.media.url, e.video || e.image);
    if (e.video) { assert.equal(m.kind, "video"); assert.equal(m.thumbUrl, e.image || null); } else assert.equal(m.kind, "image");
  }
  assert.equal(mediaOf({}), null);
});

test("the text is the message as it arrived: the title line is not dropped, nor doubled", () => {
  assert.equal(chatText({ text: "כותרת\nגוף", rawTitle: "כותרת" }), "כותרת\nגוף");
  assert.equal(chatText({ text: "גוף", rawTitle: "כותרת" }), "כותרת\n\nגוף");
  assert.equal(chatText({ text: "", rawTitle: "כותרת" }), "כותרת");
  assert.equal(chatText({ text: "רק טקסט" }), "רק טקסט");
  for (const e of entries) assert.ok(messageRow(e).body.length > 0 || messageRow(e).media, e.id);
});

test("gematria and hints keep the researcher's own words and carry no research status", () => {
  const gm = entries.filter(e => e.source === "gematria");
  assert.ok(gm.length >= 3);
  for (const e of gm) {
    const row = messageRow(e);
    assert.ok(row.body.includes(String(e.rawTitle || e.text).split("\n")[0]));
    for (const k of ["sealed", "state", "research", "approved", "tree", "gate", "stages", "findingKey"]) assert.ok(!(k in row), k);
  }
});

test("a message row has no finding fields and no owner name", () => {
  for (const e of entries) {
    const row = messageRow(e);
    assert.ok(!/צוריאל|ZURIEL/i.test(row.authorName), e.id + " " + row.authorName);
    assert.equal(row.isDeleted, false);
  }
});

test("share only at a public address of this site", () => {
  assert.equal(shareHrefOf({ link: "/post/x" }), "/post/x");
  assert.equal(shareHrefOf({ link: "https://sod1820.co.il/post/x" }), "/post/x");
  assert.equal(shareHrefOf({ link: "//evil.example/x" }), null);
  assert.equal(shareHrefOf({ link: "https://evil.example/" }), null);
  assert.equal(shareHrefOf({}), null);
});

test("day grouping, voice runs and the writers list are plain projections", () => {
  const list = sortNewest(entries);
  for (let i = 1; i < list.length; i++) assert.ok(Date.parse(list[i - 1].at) >= Date.parse(list[i].at));
  const days = byDay5(list);
  assert.equal(days.reduce((n, d) => n + d.list.length, 0), list.length);
  const heads = voiceChanges(days[0].list);
  assert.equal(heads[0], true);
  const w = writersOf(list);
  assert.ok(w.every((x, i) => i === 0 || w[i - 1].n >= x.n));
});

test("the view reuses the existing message component and adds no store, reader, finding or research state", () => {
  const view = read("src/components/community2029/CommunityRoyalTour5.jsx");
  const lib = read("src/lib/community/communityRoyalTour5.js");
  assert.match(view, /import \{ LiveThread \} from "\.\/CommunityLive2029\.jsx"/);
  assert.match(view, /showSitePublications\(params\)/);
  for (const src of [view, lib]) {
    assert.doesNotMatch(src, /fetch\(|supabase|createContext|localStorage|sessionStorage|\.rpc\(/i);
    assert.doesNotMatch(src, /communityFindings|findingKey|claimUid|researchState|treeHref|RoyalTourFindings/);
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  }
  assert.doesNotMatch(read("src/components/community2029/communityRoyalTour5.css"), /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
});

test("the route is gated: tour5 exists only in the owner-review build", () => {
  const page = read("src/pages/Community2029Page.jsx");
  assert.match(page, /CommunityRoyalTour5 = import\.meta\.env\.VITE_ROYAL_HERE_REVIEW === "owner-only"/);
  assert.match(page, /tour5: CommunityRoyalTour5/);
});
