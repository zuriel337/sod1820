// The classic community stays exactly as it was; the royal stream only leads to it (ZURIEL 24.12.2026, 337). Plus the stream's two community-area marks and its writers order.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { areaOf, newestByArea, unseenCounts, markText, markSeen, firstVisit, readSeen, writeSeen, SEEN_KEY, MARK_CAP } from "../src/lib/community/communityRoyalTour6Seen.js";
import { writersOf6 } from "../src/lib/community/communityRoyalTour6.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const outfile = resolve(`.test-classic-untouched-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../src/components/community2029/RoyalT6Menu2029.jsx", import.meta.url).pathname], bundle: true, format: "esm", platform: "node", outfile,
  external: ["react", "react-dom", "react-router-dom"], loader: { ".css": "empty" }, jsx: "automatic", logLevel: "silent", define: { "import.meta.env": "{}" } });
const { default: Menu6 } = await import(pathToFileURL(outfile).href);
rmSync(outfile, { force: true });
const menu = marks => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Menu6, { marks })));

test("the classic chat is not touched: the default route renders the chat alone, with no entry to the stream and no stream-only styling or behaviour", () => {
  const page = read("src/pages/Community2029Page.jsx");
  assert.ok(/PUBLIC_LAUNCH_READ_ONLY_PREVIEW \|\| params\.get\("data"\) === "live" \? <CommunityChatTransition2029Page \/> : <CommunityDesignPreview \/>/.test(page), "the default branch is the chat, as on main");
  assert.ok(!/ClassicWithStreamEntry|sod29-t6-entry|saveReturn|readReturn/.test(page), "no wrapper, entry or return logic on the chat page");
  const css = read("src/pages/community2029.css");
  assert.ok(!/t6-entry/.test(css), "no entry styling in the chat's stylesheet");
  for (const rule of [".sod29-community-video-card{border:1px solid var(--s29-line-strong);border-radius:6px", ".sod29-community-attachment-image{display:block;width:min(100%,520px);overflow:hidden;border:1px solid var(--s29-line);border-radius:8px",
    ".sod29-community-link-og-image{display:block;width:100%;max-height:220px;object-fit:cover"]) assert.ok(css.includes(rule), "the chat's own media rule is unchanged: " + rule);
  const tour = read("src/components/community2029/communityRoyalTour6.css");
  assert.ok(/\.t6 \.sod29-community-video-card\{[^}]*border-radius:0/.test(tour), "the stream's media look is scoped to the stream");
});

test("the Or HaGeula story strip in the chat is round again, as it was: the cover is a circle that fills its frame", () => {
  const css = read("src/components/experience2029/orGeulaStory2029.css");
  assert.ok(!/\.og29-cover\.r29-medal\{border-radius:0\}/.test(css), "the cover is not squared");
  assert.ok(/\.og29-cover img\{[^}]*object-fit:cover/.test(css), "the picture fills the circle");
  assert.ok(/\.r29-medal\{[^}]*border-radius:50%/.test(read("src/components/experience2029/royal2029.css")), "the medal itself is the circle");
});

test("the shared message component renders the chat exactly as before: every stream-only behaviour is gated on the stream's instance", () => {
  const live = read("src/components/community2029/CommunityLive2029.jsx");
  assert.ok(live.includes('const shareUrl = instance && typeof row.shareHref'), "source share address only in the stream");
  assert.ok(live.includes('!(instance && row.origin === "community_2029")'), "the cipher link of a chat row is unchanged in the chat");
  assert.ok(live.includes("{instance && row.media && mode !== \"edit\" ? <GroupSourceMedia"), "source media only in the stream");
  assert.ok(live.includes(": instance && row.media ? null : <p className=\"sod29-community-missing-parent\">"), "missing-parent note unchanged in the chat");
});

test("the way is one-way: the stream links to the chat at its plain address, the chat has no link to the stream", () => {
  const front = read("src/components/community2029/RoyalT6Front2029.jsx");
  assert.ok(!/targetHref\(returnStore\(\), "classic"\)/.test(front), "no return marker is added to the chat's address");
  assert.ok(front.includes('to="/community"') || read("src/components/community2029/RoyalT6Menu2029.jsx").includes('chatHref = "/community"'));
  for (const p of ["src/components/community2029/CommunityLive2029.jsx", "src/components/community2029/CommunityGroupStream2029.jsx", "src/pages/Community2029Page.jsx"]) assert.ok(!/view=stream/.test(read(p).replace(/\/\/.*$/gm, "")), p + " has no way into the stream");
});

const at = (min, source = "chat") => ({ source, at: new Date(Date.UTC(2026, 11, 24, 12, 0) + min * 60000).toISOString() });
test("a mark counts only what is newer than the last look, per area; the first visit marks nothing; clock oddities are never new", () => {
  const msgs = [at(1), at(5), at(9, "mail"), at(10, "torat-haremez"), at(11, "reality-stream"), { source: "chat", at: "2099-01-01T00:00:00Z" }, { source: "chat", at: "nope" }];
  const now = Date.UTC(2026, 11, 24, 13, 0);
  assert.equal(areaOf({ source: "chat" }), "chat"); assert.equal(areaOf({ source: "mail" }), "remez"); assert.equal(areaOf({ source: "reality-stream" }), "remez");
  const newest = newestByArea(msgs, now);
  assert.equal(newest.chat, Date.parse(at(5).at)); assert.equal(newest.remez, Date.parse(at(11).at));
  assert.deepEqual(unseenCounts(msgs, null, { now }).chat, { n: 0, capped: false }, "never looked: nothing is new");
  const seen = { chat: Date.parse(at(1).at), remez: Date.parse(at(9, "mail").at) };
  const c = unseenCounts(msgs, seen, { now });
  assert.equal(c.chat.n, 1); assert.equal(c.remez.n, 2);
  const first = firstVisit(newest);
  assert.equal(unseenCounts(msgs, first, { now }).chat.n + unseenCounts(msgs, first, { now }).remez.n, 0);
  const after = markSeen(seen, newest, ["remez"]);
  assert.equal(after.chat, seen.chat, "looking at the stream leaves the chat's mark"); assert.equal(after.remez, newest.remez);
  assert.equal(markSeen(after, { chat: 1, remez: 1 }, ["chat", "remez"]).chat, seen.chat, "seen times never move back");
});

test("a page that is all new says so with a plus; a large count is capped; the seen times live only in the device's storage and survive bad data", () => {
  const msgs = [at(1), at(2)];
  const now = Date.UTC(2026, 11, 24, 13, 0);
  assert.equal(markText(unseenCounts(msgs, { chat: 1, remez: 1 }, { hasMore: true, now }).chat), "2+");
  assert.equal(markText(unseenCounts(msgs, { chat: 1, remez: 1 }, { hasMore: false, now }).chat), "2");
  assert.equal(markText({ n: 250, capped: false }), MARK_CAP + "+");
  const store = new Map(); const storage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) };
  assert.equal(readSeen(storage), null);
  assert.ok(writeSeen(storage, { chat: 5, remez: 7 })); assert.deepEqual(readSeen(storage), { chat: 5, remez: 7 });
  assert.deepEqual(Object.keys(JSON.parse(store.get(SEEN_KEY))).sort(), ["chat", "remez"], "two times and nothing else");
  store.set(SEEN_KEY, "{broken"); assert.equal(readSeen(storage), null);
  assert.equal(writeSeen(null, { chat: 1, remez: 1 }), false);
});

test("the menu: the chat entry leads to the chat, the Remez entry is the current page, marks are read aloud and shown only where something is new", () => {
  const quiet = menu({ chat: { n: 0 }, remez: { n: 0 } });
  assert.ok(quiet.includes('href="/community"') && quiet.includes("צ׳אט הקהילה") && quiet.includes("קהילת הרמז"));
  assert.ok(quiet.includes('aria-current="page"') && !quiet.includes("t6-mark"), "no mark without news");
  const busy = menu({ chat: { n: 3, capped: false }, remez: { n: 1, capped: false } });
  assert.equal((busy.match(/t6-mark/g) || []).length, 2);
  assert.ok(busy.includes('aria-label="צ׳אט הקהילה, 3 הודעות חדשות"') && busy.includes('aria-label="קהילת הרמז, הודעה חדשה אחת"'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(/i.test(read("src/components/community2029/RoyalT6Menu2029.jsx")), "no literal colour");
});

test("the writers rail puts the people who write only through the community's other doors first, then those who also write in the chat", () => {
  const unit = (...msgs) => ({ msgs: msgs.map(msg => ({ msg })) });
  const units = [
    unit({ writer: "אמילי", source: "chat" }, { writer: "אמילי", source: "chat" }, { writer: "אמילי", source: "chat" }),
    unit({ writer: "צבי", slug: "tzvi", source: "torat-haremez" }, { writer: "צבי", slug: "tzvi", source: "torat-haremez" }),
    unit({ writer: "סלי", source: "mail" }),
    unit({ writer: "דן", source: "mail" }, { writer: "דן", source: "chat" }),
  ];
  const rail = writersOf6(units);
  assert.deepEqual(rail.map(w => w.name), ["צבי", "סלי", "אמילי", "דן"]);
  assert.deepEqual(rail.map(w => w.chat), [false, false, true, true]);
  assert.ok(rail[0].n >= rail[1].n, "within each group, by how much they wrote");
});
