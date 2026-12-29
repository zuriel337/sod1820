// The live database definitions against the source files (foundation 20): the index stays true to the files, holds nothing private, and a change in the live database is seen.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { difference, gather, md5, readAnswer, sourceIndex, toIndex, toSteps } from "../scripts/live-schema/lib.mjs";

const root = new URL("../", import.meta.url).pathname, read = path => readFileSync(join(root, path), "utf8");
const index = JSON.parse(read("supabase/live-schema.json"));
const fn = (n, a, body) => ({ n, a, d: `CREATE OR REPLACE FUNCTION public.${n}(${a})\n RETURNS integer\n LANGUAGE sql\nAS $function$${body}$function$\n`, acl: "{=X/postgres,postgres=X/postgres,authenticated=X/postgres}" });
const sample = () => ({ functions: [fn("open_one", "a integer", "select a+1"), fn("quiet_one", "", "select 7")], schema: {
  tables: [{ t: "notes", rls: true, force: false, acl: "{postgres=arwdDxtm/postgres,anon=r/postgres}", cols: [{ n: "id", ty: "integer", nn: true, def: null, gen: "", id: "a" }, { n: "body", ty: "text", nn: false, def: "'x'::text", gen: "", id: "" }, { n: "n", ty: "integer", nn: false, def: "open_one(1)", gen: "", id: "" }],
    cons: [{ n: "notes_pkey", t: "p", d: "PRIMARY KEY (id)" }], idx: [{ n: "notes_pkey", d: "CREATE UNIQUE INDEX notes_pkey ON public.notes USING btree (id)", con: true }, { n: "notes_body", d: "CREATE INDEX notes_body ON public.notes USING btree (body)", con: false }] }],
  views: [{ v: "a_view", kind: "v", opts: "{security_invoker=true}", acl: null, d: " SELECT b.id FROM b_view b;", idx: null }, { v: "b_view", kind: "v", opts: null, acl: null, d: " SELECT id FROM notes;", idx: null }],
  policies: [{ s: "public", t: "notes", n: "all may read", perm: "PERMISSIVE", roles: "{anon,authenticated}", cmd: "SELECT", q: "(id > 0)", w: null }], triggers: [], sequences: null, cron: [{ n: "a job", s: "* * * * *", c: "0", on: true }] } });

test("the index matches the files: every body it says a file holds is there", () => {
  const files = [...new Set(Object.values(index.functions).map(f => f.file).filter(Boolean))];
  const { bodies } = sourceIndex(files.map(path => [path, read(path)]));
  assert.deepEqual(Object.entries(index.functions).filter(([, f]) => f.file && !bodies.has(f.body)).map(([id]) => id), []);
  const { counts } = index;
  assert.equal(counts.functions, counts.same_as_file + counts.newer_than_file + counts.held_privately);
  assert.equal(Object.values(index.functions).filter(f => f.file).length, counts.same_as_file);
  assert.equal(Object.keys(index.held).length, counts.held_privately + counts.table + counts.view + counts.policy + counts.trigger + counts.cron);
});

test("nothing private stands in the index: only names that the files hold already, and digests", () => {
  const { names } = sourceIndex(execFileSync("git", ["ls-files", "*.sql"], { cwd: root, encoding: "utf8" }).trim().split("\n").map(path => [path, read(path)]));
  for (const id of Object.keys(index.functions)) assert.ok(names.has(id.split("(")[0].toLowerCase()), id);
  for (const [key, value] of Object.entries(index.held)) { assert.match(key, /^(function|table|view|policy|trigger|cron):[0-9a-f]{20}$/); assert.match(value, /^[0-9a-f]{32}$/); }
  assert.deepEqual(Object.keys(index).sort(), ["counts", "functions", "held", "read", "schema_version"]);
});

test("a reading: the saved answer is read in both forms, and a missing or doubled part is refused", () => {
  const one = sample(), wrapped = JSON.stringify({ result: `note\n<untrusted-data-12ab>\n${JSON.stringify([{ j: one.functions }])}\n</untrusted-data-12ab>\nend` });
  assert.deepEqual(readAnswer(wrapped), one.functions);
  assert.deepEqual(readAnswer(JSON.stringify([{ j: one.schema }])), one.schema);
  assert.equal(gather([one.functions, one.schema]).functions[1].b, md5("select 7"));
  assert.throws(() => gather([one.functions]), /live_schema_incomplete/);
  assert.throws(() => gather([one.functions, one.functions, one.schema]), /live_schema_twice/);
});

test("the index of a reading keeps a public name and hides an unknown one; a later change is told by name", () => {
  const live = gather([sample().functions, sample().schema]), made = toIndex(live, sourceIndex([["a.sql", "create function public.open_one(a integer) returns integer language sql as $$select a+1$$"]]), "2026-12-27");
  assert.deepEqual(made.functions, { "open_one(a integer)": { body: md5("select a+1"), file: "a.sql" } });
  assert.ok(!JSON.stringify(made).includes("quiet_one") && !JSON.stringify(made).includes("notes"));
  assert.deepEqual(difference(made, live), { added: [], changed: [], gone: [] });
  const later = sample(); later.functions[1] = fn("quiet_one", "", "select 8"); later.functions.push(fn("new_one", "", "select 1")); later.schema.policies[0].q = "true"; later.schema.cron = [];
  const seen = difference(made, gather([later.functions, later.schema]));
  assert.deepEqual([seen.added, seen.changed, seen.gone.length], [["function new_one()"], ["function quiet_one()", "policy public.notes.all may read"], 1]);
});

test("the restore: an empty database takes the definitions, in whatever order they need each other, and a file that fails is told", { skip: !existsSync("/usr/lib/postgresql") && "PostgreSQL is not installed here" }, () => {
  const steps = toSteps(gather([sample().functions, sample().schema]));
  assert.deepEqual(steps.grants, ["revoke all on table public.\"notes\" from public, anon, authenticated, service_role", "grant select on table public.\"notes\" to anon",
    ...["open_one\"(a integer)", "quiet_one\"()"].flatMap(f => [`revoke all on function public."${f} from public, anon, authenticated, service_role`, `grant execute on function public."${f} to public`, `grant execute on function public."${f} to authenticated`])]);
  const place = mkdtempSync(join(tmpdir(), "live-schema-test-"));
  try {
    writeFileSync(join(place, "f.json"), JSON.stringify([{ j: sample().functions }])); writeFileSync(join(place, "s.json"), JSON.stringify([{ j: sample().schema }]));
    writeFileSync(join(place, "good.sql"), "create table public.more (id int);"); writeFileSync(join(place, "back.sql"), "drop table public.more;"); writeFileSync(join(place, "bad.sql"), "drop table public.nothing;");
    const run = (...args) => spawnSync(process.execPath, [join(root, "scripts/live-schema/index.mjs"), ...args], { encoding: "utf8" });
    assert.equal(run("collect", place, join(place, "f.json"), join(place, "s.json")).status, 0);
    const out = run("restore", place, join(place, "good.sql"), join(place, "back.sql"), join(place, "bad.sql"));
    assert.match(out.stdout, /2 of 2 functions identical/); assert.equal(out.status, 1, "a failing file is a failure");
    const states = [...out.stdout.matchAll(/^state ([0-9a-f]{32}) · (applied|FAILED|as the live database)/gm)].map(match => [match[1], match[2]]);
    assert.deepEqual(states.map(state => state[1]), ["as the live database", "applied", "applied", "FAILED"]);
    assert.notEqual(states[1][0], states[0][0]); assert.equal(states[2][0], states[0][0], "the way back returns to the same state");
  } finally { rmSync(place, { recursive: true, force: true }); }
});
