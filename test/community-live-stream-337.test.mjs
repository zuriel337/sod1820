import test from "node:test";
import assert from "node:assert/strict";
import { liveActionOfSearch, liveAllowedPath, liveItemHref, liveRoomOfPath, liveState, shareOpen, shareSearch, stopLive } from "../src/lib/community/liveParticipation2029.js";
import { logSearch2029 } from "../src/lib/searchLog2029.js";
import { privacyStamp } from "../src/lib/privacyHold.js";
import { setAnon } from "../src/lib/privacy.js";

const calls = () => { const seen = []; return { seen, rpc: async (name, args) => { seen.push([name, args]); return { data: { published: true } }; } }; };

test("only a closed list of actions leaves, from pages that may share", async () => {
  assert.deepEqual(liveActionOfSearch("358", "gematria"), { action: "number_open", number: 358 });
  assert.deepEqual(liveActionOfSearch("אור", "gematria"), { action: "calculator_compute", text: "אור" });
  assert.deepEqual(liveActionOfSearch("אור", "els"), { action: "cipher_search", text: "אור" });
  assert.equal(liveActionOfSearch("אור", "site"), null);
  for (const path of ["/2029/calculator", "/2029/gematria/viral", "/number/358", "/2029/number/358", "/code", "/codes/x"]) assert.equal(liveAllowedPath(path), true, path);
  for (const path of ["/", "/community/calculator", "/2029/journey", "/journey", "/2029/me/profile", "/2029/control", "/name", "/daat", ""]) assert.equal(liveAllowedPath(path), false, path);
});

test("nothing is sent from a personal page or in private research", async () => {
  const a = calls();
  assert.equal(await shareSearch("אור", "gematria", privacyStamp(), { rpc: a.rpc, pathname: "/community/calculator" }), false);
  const typed = privacyStamp();
  setAnon(true);
  assert.equal(await shareSearch("אור", "gematria", typed, { rpc: a.rpc, pathname: "/2029/calculator" }), false);
  setAnon(false);
  assert.equal(await shareSearch("אור", "gematria", typed, { rpc: a.rpc, pathname: "/2029/calculator" }), false, "private at any moment after typing");
  assert.equal(a.seen.length, 0);
  assert.equal(await shareSearch("אור", "gematria", privacyStamp(), { rpc: a.rpc, pathname: "/2029/calculator" }), true);
  assert.deepEqual(a.seen, [["live_participation_publish_v1", { p_action: "calculator_compute", p_text: "אור", p_number: null, p_ref: null, p_private: false }]]);
});

test("a room reports only an opening from the closed list, and not in private research", async () => {
  const a = calls();
  const since = privacyStamp();
  assert.equal(await shareOpen("life_journey", "x", since, { rpc: a.rpc }), false);
  assert.equal(await shareOpen("book_open", "", since, { rpc: a.rpc }), false);
  setAnon(true);
  assert.equal(await shareOpen("book_open", "sefer-yetzira", privacyStamp(), { rpc: a.rpc }), false);
  setAnon(false);
  assert.equal(await shareOpen("book_open", "sefer-yetzira", privacyStamp(), { rpc: a.rpc }), true);
  assert.equal(await shareOpen("hall_run", "אור", privacyStamp(), { rpc: a.rpc }), true);
  assert.deepEqual(a.seen.map(([, args]) => [args.p_action, args.p_text, args.p_ref]), [["book_open", null, "sefer-yetzira"], ["hall_run", "אור", null]]);
});

test("a missing server function means closed, and stopping never waits for the server", async () => {
  const missing = async () => ({ error: { code: "PGRST202", message: "no function" } });
  assert.deepEqual(await liveState({ rpc: missing }), { open: false, joined: false });
  await assert.rejects(stopLive({ rpc: missing }));
});

test("each room and item leads to its place of discovery", () => {
  assert.equal(liveRoomOfPath("/2029/calculator"), "calculator");
  assert.equal(liveRoomOfPath("/code"), "els");
  assert.equal(liveRoomOfPath("/book/sefer-yetzira"), "books");
  assert.equal(liveRoomOfPath("/community"), null);
  assert.equal(liveItemHref({ action: "number_open", number: 358 }), "/number/358");
  assert.equal(liveItemHref({ action: "cipher_search", label: "אור" }), "/code?q=%D7%90%D7%95%D7%A8");
  assert.equal(liveItemHref({ action: "calculator_compute", label: "אור", masked: true }), null);
});

test("the search report point shares a settled search once, and never the site search", async () => {
  const shared = [];
  const options = { rpc: async () => ({}), trend: async () => {}, live: async (...args) => shared.push(args), settleMs: 1 };
  logSearch2029("אור", 207, "gematria", options);
  logSearch2029("תורה", null, "site", options);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(shared.map(([term, source]) => [term, source]), [["אור", "gematria"]]);
});
