// 337 · S1/S2 (8.12.2026): the canary proves the address it tests serves the sha it records evidence for, and reports the time of every read.
// No deadline, threshold or pass condition of the existing canary changes; the sha check exists only when a sha is supplied.
import assert from "node:assert/strict";
import { test } from "node:test";
import { runCanary, servedSourceSha } from "../scripts/post-deploy-canary.mjs";

const SHA = "374ce1a7f51562d1755249a9bafeb49e3daec589";
const OTHER = "155ff6d8e60d9f74880635d9c7e8e557839929b0";
const worker = (sha) => `self.__cfg=${JSON.stringify({ policy: "p", sourceSha: sha, anonKey: "" })};`;
const respond = (status, text) => ({ status, text: async () => text });
const site = ({ servedSha = SHA, swStatus = 200, swThrows = false } = {}) => async (url) => {
  const path = new URL(url).pathname;
  if (path === "/sw.js") { if (swThrows) throw new Error("network down"); return respond(swStatus, worker(servedSha)); }
  if (path === "/") return respond(200, '<style data-royal-first-frame></style><div id="root"></div><script src="/assets/index-abc.js"></script>');
  if (path === "/robots.txt") return respond(200, "User-agent: *");
  if (path === "/sitemap.xml") return respond(200, "<urlset></urlset>");
  return respond(200, "x".repeat(2000));
};
const find = (result, name) => result.checks.find((c) => c.name === name);

test("servedSourceSha reads the exact 40-hex sha of the worker config and nothing else", () => {
  assert.equal(servedSourceSha(worker(SHA)), SHA);
  assert.equal(servedSourceSha('{"sourceSha":"abc"}'), null);
  assert.equal(servedSourceSha(""), null);
  assert.equal(servedSourceSha(undefined), null);
});

test("S1: a domain that serves the recorded sha passes, and the check is part of the result", async () => {
  const result = await runCanary("https://e.test", { fetchImpl: site(), expectedSha: SHA });
  assert.equal(result.ok, true);
  const check = find(result, "served_version_matches_sha");
  assert.equal(check.ok, true);
  assert.match(check.detail, /served=374ce1a7 expected=374ce1a7 status=200 \d+ms/);
});

test("S1: a domain that serves another deployment fails the canary (no pass is recorded for a sha the domain is not serving)", async () => {
  const result = await runCanary("https://e.test", { fetchImpl: site({ servedSha: OTHER }), expectedSha: SHA });
  assert.equal(result.ok, false);
  const check = find(result, "served_version_matches_sha");
  assert.equal(check.ok, false);
  assert.match(check.detail, /served=155ff6d8 expected=374ce1a7/);
  assert.equal(find(result, "home_200").ok, true, "the other checks still run and report");
});

test("S1: an unreadable or unidentified worker fails closed", async () => {
  assert.equal((await runCanary("https://e.test", { fetchImpl: site({ swStatus: 404 }), expectedSha: SHA })).ok, false);
  const thrown = await runCanary("https://e.test", { fetchImpl: site({ swThrows: true }), expectedSha: SHA });
  assert.equal(thrown.ok, false);
  assert.match(find(thrown, "served_version_matches_sha").detail, /network down after \d+ms/);
  const noSha = await runCanary("https://e.test", { fetchImpl: async (url) => new URL(url).pathname === "/sw.js" ? respond(200, "self.x=1") : site()(url), expectedSha: SHA });
  assert.equal(find(noSha, "served_version_matches_sha").ok, false);
  assert.match(find(noSha, "served_version_matches_sha").detail, /served=none/);
});

test("S1: without a sha the existing canary is unchanged (no extra request, no extra check)", async () => {
  const seen = [];
  const result = await runCanary("https://e.test", { fetchImpl: async (url) => { seen.push(new URL(url).pathname); return site()(url); } });
  assert.equal(result.ok, true);
  assert.equal(find(result, "served_version_matches_sha"), undefined);
  assert.ok(!seen.includes("/sw.js"));
});

test("S2: every read reports its elapsed time, including a failed or timed-out one", async () => {
  const result = await runCanary("https://e.test", { fetchImpl: site(), expectedSha: SHA });
  for (const name of ["home_200", "entry_bundle_200", "robots_200", "sitemap_200"]) assert.match(find(result, name).detail, /\d+ms$/, name);
  const index = '<sitemapindex><sitemap><loc>https://e.test/sitemap.xml?part=catalog</loc></sitemap></sitemapindex>';
  const parts = await runCanary("https://e.test", {
    fetchImpl: async (url) => {
      const u = new URL(url);
      if (u.pathname === "/sitemap.xml" && u.search === "") return respond(200, index);
      if (u.pathname === "/sitemap.xml") throw Object.assign(new Error("The operation was aborted due to timeout"), { name: "TimeoutError" });
      return site()(url);
    },
  });
  assert.equal(parts.ok, false);
  assert.match(find(parts, "sitemap_part_1").detail, /\/sitemap\.xml\?part=catalog The operation was aborted due to timeout after \d+ms$/);
});

test("S1/S2 change no deadline: every request keeps the 15 second default", async (t) => {
  const deadlines = [];
  t.mock.method(AbortSignal, "timeout", (milliseconds) => { deadlines.push(milliseconds); return new AbortController().signal; });
  const result = await runCanary("https://e.test", { fetchImpl: site(), expectedSha: SHA });
  assert.equal(result.ok, true);
  assert.ok(deadlines.length >= 5);
  assert.ok(deadlines.every((milliseconds) => milliseconds === 15000));
});
