// The community SQL package of task 337 (proposals only). The privacy, rights, like and rollback checks run on an empty local Postgres that the
// runner creates and stops; nothing here connects to the live project.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { activityBySlug, byActivity, readWriterActivity } from "../src/lib/community/communityWriterActivity.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(root + path, "utf8");
const dir = "supabase/proposed/";
const ORDER = ["20261219000000_community_group_source_arrivals_v1", "20261219000200_community_like_anchor_v1", "20261222000000_community_mail_reader_speed", "20261223000000_community_writer_activity_v1"];

test("every step of the package is a proposal with its own rollback, and the isolated run applies and undoes them in order", () => {
  const fixture = read(dir + "COMMUNITY_PACKAGE_337_ISOLATED_TEST.sql");
  let applied = -1, undone = fixture.length;
  for (const name of ORDER) {
    assert.match(read(`${dir}${name}_PROPOSAL.sql`), /^-- PROPOSAL ONLY — NOT APPLIED/, name);
    assert.match(read(`${dir}ROLLBACK_${name}.sql`), /^-- ROLLBACK PROPOSAL ONLY · NOT APPLIED/, name);
    const up = fixture.indexOf(`${name}_PROPOSAL.sql`), down = fixture.indexOf(`ROLLBACK_${name}.sql`);
    assert.ok(up > applied && down < undone && down > up, `${name}: out of order in the isolated run`);
    applied = up; undone = down;
    assert.ok(!readdirSync(root + "supabase/migrations").some(file => file.includes(name)), `${name} is still a proposal`);
  }
});

test("the unscrubbed list of letters is closed to visitors and accounts, and the client never names it", () => {
  assert.match(read(`${dir}20261222000000_community_mail_reader_speed_PROPOSAL.sql`), /revoke all on function public\.community_mail_admitted_v1\(\) from public, anon, authenticated;/);
  assert.doesNotMatch(read("public-reading-deploy/transport.js"), /community_mail_admitted_v1/);
});

test("before the SQL is applied the writers keep their own order (community_writer_activity_v1 answers PGRST202)", async () => {
  const calls = [];
  const activity = await readWriterActivity({ rpc: async (name, args) => { calls.push([name, args]); return { data: null, error: { code: "PGRST202" } }; } });
  assert.deepEqual(calls, [["community_writer_activity_v1", { p_limit: 500 }]]);
  assert.equal(activity.size, 0);
  assert.deepEqual(byActivity([{ slug: "b" }, { slug: "a" }], activity).map(person => person.slug), ["b", "a"]);
  assert.equal((await readWriterActivity({})).size, 0);
});

test("with the reader the most recently active writer is first; a broken date never counts", () => {
  const activity = activityBySlug([{ contributor_slug: "a", last_at: "2026-12-22T09:00:00Z", last_kind: "reply" }, { contributor_slug: "b", last_at: "x" }]);
  assert.deepEqual(byActivity([{ slug: "b" }, { slug: "a" }], activity).map(person => person.slug), ["a", "b"]);
});

test("isolated Postgres: privacy, rights, likes, counter, takedown and rollback", {
  skip: !process.env.PG_BIN && !(existsSync("/usr/lib/postgresql") && readdirSync("/usr/lib/postgresql").length) && "local PostgreSQL unavailable",
  timeout: 180000,
}, () => {
  const run = spawnSync("bash", ["scripts/run-community-package-337-sql-test.sh"], { cwd: root, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr + run.stdout.slice(-800));
  assert.match(run.stdout, /ALL CHECKS PASSED/);
  assert.ok((run.stdout.match(/^ok · /gm) || []).length >= 110, "no check was dropped");
});
