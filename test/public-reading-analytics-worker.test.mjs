// Public reading worker: exact admission of first-party visit (track_visit) and page engagement
// (ingest_event surface=page). All identities and responses are synthetic; no request reaches network.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { buildPublicReadingWorker } from "../public-reading-deploy/transport.js";
import { readingVisitBody, readingSearchBody, readingEngagementBody } from "../src/lib/publicReadingTelemetry2029.js";

const SITE = "https://sod1820.co.il";
const API = "https://linswmnnkjxvweumprav.supabase.co";
const ANON = "synthetic-public-anon-key";
const sha = "a".repeat(40);

function harness({ origin = SITE, anonKey = ANON, clientUrl = SITE + "/post/some-slug", clientType = "window" } = {}) {
  const listeners = {}, calls = [];
  vm.runInNewContext(buildPublicReadingWorker(sha, { anonKey }), { self: { location: { origin }, skipWaiting() {},
    clients: { claim: () => Promise.resolve(), get: async id => id.startsWith("window") ? { type: clientType, url: clientUrl } : undefined },
    addEventListener: (name, handler) => { listeners[name] = handler; } },
    URL, Response, Request, Set, Map, JSON, fetch: async (...args) => { calls.push(args); return new Response("{}", { status: 200 }); } });
  return { calls, async post(path, body, { clientId = "window", headers = {} } = {}) {
    let pending;
    const request = new Request(API + path, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
    Object.defineProperty(request, "destination", { value: "" });
    listeners.fetch({ request, clientId, respondWith(value) { pending = value; } });
    return pending ? await pending : null;
  } };
}

const visit = { p_path: "/post/:item", p_referrer: "www.google.com", p_visitor: "7b160de1-ff4c-4da2-a00a-421ed39a4996", p_device: "mobile", p_is_bot: false };
const engagement = { p_sod_id: null, p_surface: "page", p_event_type: "engagement", p_path: "/post/:item", p_session_id: null,
  p_app_context: "chrome", p_is_bot: false,
  p_props: { visible_ms: 12000, engaged_ms: 9000, max_scroll_pct: 64, flush_reason: "route_change", engagement_version: 1, idle_threshold_ms: 20000 } };

test("validators accept exactly the emitted shapes", () => {
  assert.equal(readingVisitBody(visit), true);
  assert.equal(readingVisitBody({ ...visit, p_referrer: null, p_visitor: null, p_device: null, p_is_bot: true }), true);
  assert.equal(readingEngagementBody(engagement), true);
  assert.equal(readingEngagementBody({ ...engagement, p_props: { ...engagement.p_props, flush_reason: "pagehide" } }), true);
});

test("visit is forwarded once with only the public anon key, from a window of the public site", async () => {
  const h = harness();
  const response = await h.post("/rest/v1/rpc/track_visit", visit, { headers: { apikey: ANON, Authorization: "Bearer member-session-token" } });
  assert.equal(response.status, 200);
  assert.equal(h.calls.length, 1);
  const forwarded = h.calls[0][0];
  assert.equal(new URL(forwarded.url).pathname, "/rest/v1/rpc/track_visit");
  assert.equal(forwarded.headers.get("authorization"), "Bearer " + ANON);
  assert.equal(forwarded.credentials, "omit");
  assert.deepEqual(JSON.parse(await forwarded.text()), visit);
});

// Client.url is the address the document was created with and does not follow in-app navigation (history.pushState): a visit sent
// after moving in the app from /gallery to a post must be counted. Until 13.11.2026 the worker required the visit's route to equal
// the creation address and refused it (measured in a real browser: test/measurement-visit-once-2029.browser.mjs).
test("visit after an in-app navigation is forwarded: the window was opened on another route, or on a route that is not measured", async () => {
  for (const clientUrl of [SITE + "/gallery", SITE + "/", SITE + "/login"]) {
    const h = harness({ clientUrl });
    assert.equal((await h.post("/rest/v1/rpc/track_visit", visit)).status, 200, clientUrl);
    assert.equal(h.calls.length, 1, clientUrl);
    assert.equal(h.calls[0][0].headers.get("authorization"), "Bearer " + ANON);
  }
});

test("visit is refused from a window of another origin and from a client that is not a window; the same visit from a site window passes", async () => {
  assert.equal((await harness({ clientUrl: "https://other-site.invalid/post/some-slug" }).post("/rest/v1/rpc/track_visit", visit)).status, 403);
  assert.equal((await harness({ clientType: "worker" }).post("/rest/v1/rpc/track_visit", visit)).status, 403);
  assert.equal((await harness().post("/rest/v1/rpc/track_visit", visit)).status, 200);
});

test("visits are capped at 120 per window per 10 minutes; another window has its own budget", async () => {
  const h = harness();
  let accepted = 0;
  for (let i = 0; i < 130; i++) if ((await h.post("/rest/v1/rpc/track_visit", visit)).status === 200) accepted++;
  assert.equal(accepted, 120);
  assert.equal((await h.post("/rest/v1/rpc/track_visit", visit, { clientId: "window-2" })).status, 200);
});

test("visit rejects raw slugs, extra fields, identity-like values, a query, a missing window or a non-public origin", async () => {
  const invalid = [{ ...visit, p_path: "/post/some-slug" }, { ...visit, p_path: "/post/:item?x=1" }, { ...visit, extra: 1 },
    { ...visit, p_visitor: "person@example.invalid" }, { ...visit, p_referrer: "https://evil.invalid/path" }, { ...visit, p_device: "tv" },
    { ...visit, p_is_bot: "false" }, { ...visit, p_path: "/me" }];
  for (const body of invalid) assert.equal(readingVisitBody(body), false, JSON.stringify(body));
  const h = harness();
  for (const body of invalid) assert.equal((await h.post("/rest/v1/rpc/track_visit", body)).status, 403, JSON.stringify(body));
  assert.equal((await h.post("/rest/v1/rpc/track_visit?select=*", visit)).status, 403);
  assert.equal((await h.post("/rest/v1/rpc/track_visit", visit, { clientId: "" })).status, 403);
  assert.equal((await harness({ origin: "https://sod1820-abc-sod1820-s-projects.vercel.app" }).post("/rest/v1/rpc/track_visit", visit)).status, 403);
  assert.equal((await harness({ anonKey: "" }).post("/rest/v1/rpc/track_visit", visit)).status, 403);
  assert.equal(h.calls.length, 0);
});

test("engagement is forwarded from a public window (route change or pagehide beacon) with only the anon key", async () => {
  const h = harness({ clientUrl: SITE + "/gallery" });
  assert.equal((await h.post("/rest/v1/rpc/ingest_event", engagement)).status, 200);
  const beacon = { ...engagement, p_props: { ...engagement.p_props, flush_reason: "pagehide" } };
  assert.equal((await h.post("/rest/v1/rpc/ingest_event?apikey=" + ANON, beacon)).status, 200);
  assert.equal(h.calls.length, 2);
  for (const [forwarded] of h.calls) assert.equal(forwarded.headers.get("authorization"), "Bearer " + ANON);
});

test("engagement rejects identity, generic events, out-of-range counters, foreign keys in the address and non-public origins", async () => {
  const p = engagement.p_props;
  const invalid = [{ ...engagement, p_sod_id: "visitor-id" }, { ...engagement, p_session_id: "7b160de1-ff4c-4da2-a00a-421ed39a4996" },
    { ...engagement, p_event_type: "view" }, { ...engagement, p_is_bot: true }, { ...engagement, p_path: "/post/raw-slug" },
    { ...engagement, p_app_context: "custom" }, { ...engagement, p_props: { ...p, email: "x@example.invalid" } },
    { ...engagement, p_props: { ...p, engaged_ms: p.visible_ms + 1 } }, { ...engagement, p_props: { ...p, max_scroll_pct: 101 } },
    { ...engagement, p_props: { ...p, flush_reason: "timer" } }, { ...engagement, p_props: { ...p, engagement_version: 3 } }];
  // 27.11.2026: version 2 (no automatic first-20-second credit) is valid next to version 1 (stale clients); nothing else is.
  assert.equal(readingEngagementBody({ ...engagement, p_props: { ...p, engagement_version: 2 } }), true);
  assert.equal(readingEngagementBody({ ...engagement, p_props: { ...p, engagement_version: 1 } }), true);
  for (const body of invalid) assert.equal(readingEngagementBody(body), false, JSON.stringify(body));
  const h = harness();
  for (const body of invalid) assert.equal((await h.post("/rest/v1/rpc/ingest_event", body)).status, 403, JSON.stringify(body));
  assert.equal((await h.post("/rest/v1/rpc/ingest_event?apikey=other-key", engagement)).status, 403);
  assert.equal((await h.post("/rest/v1/rpc/ingest_event?apikey=" + ANON + "&select=*", engagement)).status, 403);
  assert.equal((await h.post("/rest/v1/rpc/ingest_event", engagement, { clientId: "" })).status, 403);
  assert.equal((await harness({ origin: "https://sod1820-abc-sod1820-s-projects.vercel.app" }).post("/rest/v1/rpc/ingest_event", engagement)).status, 403);
  assert.equal(h.calls.length, 0);
});

test("the anon-key address never opens other ingest_event surfaces", async () => {
  const h = harness();
  const report = { p_sod_id: null, p_surface: "issue_report", p_event_type: "issue_report", p_path: "/post", p_props: { message: "synthetic" }, p_is_bot: false };
  assert.equal((await h.post("/rest/v1/rpc/ingest_event?apikey=" + ANON, report)).status, 403);
  assert.equal(h.calls.length, 0);
  // The existing explicit report path is unchanged (no address key, no anon rewrite).
  assert.equal((await h.post("/rest/v1/rpc/ingest_event", report)).status, 200);
  assert.equal(h.calls.length, 1);
});

// The private search wall (log_search_2029, ZURIEL 21.11.2026) was written for every visitor, but the worker refused the call,
// so searches in the calculator and the cipher were hardly ever recorded (found 25.12.2026).
const search = { p_term: "משיח", p_value: 358, p_source: "gematria" };
test("a settled search is forwarded once, with the public key only, also when somebody is signed in", async () => {
  for (const body of [search, { ...search, p_source: "els" }, { ...search, p_source: "site", p_value: null }]) {
    const h = harness();
    assert.equal((await h.post("/rest/v1/rpc/log_search_2029", body, { headers: { apikey: ANON, Authorization: "Bearer member-session-token" } })).status, 200);
    assert.equal(h.calls.length, 1);
    const forwarded = h.calls[0][0];
    assert.equal(new URL(forwarded.url).pathname, "/rest/v1/rpc/log_search_2029");
    assert.equal(forwarded.headers.get("authorization"), "Bearer " + ANON);
    assert.equal(forwarded.credentials, "omit");
    assert.deepEqual(JSON.parse(await forwarded.text()), body);
  }
});
test("a search with anything more than its words, value and place is refused, and nothing is sent", async () => {
  const h = harness();
  const invalid = [{ ...search, p_visitor: "x" }, { p_term: "משיח" }, { ...search, p_source: "admin" }, { ...search, p_term: "" }, { ...search, p_term: "!!" },
    { ...search, p_term: "א".repeat(121) }, { ...search, p_value: -1 }, { ...search, p_value: 1.5 }, { ...search, p_value: 2147483648 }, { ...search, p_value: "358" }];
  for (const body of invalid) {
    assert.equal(readingSearchBody(body), false, JSON.stringify(body));
    assert.equal((await h.post("/rest/v1/rpc/log_search_2029", body)).status, 403, JSON.stringify(body));
  }
  assert.equal((await h.post("/rest/v1/rpc/log_search_2029?select=term", search)).status, 403);
  assert.equal((await harness({ clientUrl: "https://other-site.invalid/" }).post("/rest/v1/rpc/log_search_2029", search)).status, 403);
  assert.equal(h.calls.length, 0);
});
test("one window records at most 60 searches in ten minutes, and the page never waits for it", async () => {
  const h = harness();
  let accepted = 0;
  for (let i = 0; i < 70; i++) if ((await h.post("/rest/v1/rpc/log_search_2029", { ...search, p_term: `חיפוש ${i}` })).status === 200) accepted++;
  assert.equal(accepted, 60);
  assert.equal((await h.post("/rest/v1/rpc/log_search_2029", search, { clientId: "window-2" })).status, 200);
});
