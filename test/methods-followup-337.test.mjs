// Package 11, the two follow-ups: Reverse Reduction after the scanner is corrected, and one Atbach after the site shows Rabenu Hananel.
// The proposal SQL runs only on a throwaway local PostgreSQL (as root: unshare -U --map-user=1000 --map-group=1000 node --test …).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const live = JSON.parse(read("test/fixtures/live-method-trace-scanner-functions-20261224.json"));
const packet = path => read(`supabase/proposed/${path}.sql`);
const RR = "english-reverse-reduction-337-20261224", RETIRE = "atbach-canonical-337-20261223/02-retire-historical";
const bin = ["18", "17", "16", "15"].map(v => `/usr/lib/postgresql/${v}/bin`).find(dir => existsSync(join(dir, "initdb")));
const skip = !bin ? "no local PostgreSQL" : process.getuid?.() === 0 ? "PostgreSQL refuses root; run through unshare" : false;

function definition(file, name) {
  const source = read(`supabase/migrations/${file}`), at = source.toLowerCase().lastIndexOf(`create or replace function public.${name}(`);
  return source.slice(at).match(/^[\s\S]*?\bas\s+(\$\w*\$)[\s\S]*?\1[^;]*;/i)[0];
}
const governance = "20260829151530_engine_governance_predicates_and_composite_engine.sql";
const SCHEMA = `
set check_function_bodies = off;
create table public.gematria_methods (id uuid primary key default gen_random_uuid(), sort_order int not null, method_key text not null unique, display_label text not null,
  category text not null, sub text, soul text, db_column text, in_engine boolean not null default true, created_at timestamptz default now(), function text,
  active boolean not null default false, deterministic boolean not null default true, source_of_truth text, required_entitlement text not null default 'public',
  input_schema jsonb, output_schema jsonb, token_cost int not null default 0, version int not null default 1, mathematical_family text, order_sensitive boolean,
  word_boundary_sensitive boolean, per_word_reset boolean, full_phrase_continuation boolean, final_letter_sensitive boolean, whitespace_normalization text,
  punctuation_normalization text, derived_from text[], dependency_rules jsonb not null default '[]', dependency_version int not null default 1,
  dependency_verified_at timestamptz, scannable boolean not null default false, execution_kind text, operator text, dependency_versions jsonb not null default '{}');
${["fn_method_is_executable", "fn_method_is_engine_verified", "fn_method_is_scannable", "fn_method_value"].map(name => definition(governance, name)).join("\n")}
${definition("20260830150000_mfx2_dispatch_method_lifecycle_enforcement.sql", "fn_dispatch_method")}
${read("supabase/migrations/20260911_register_english_method_identities_v1.sql")}
${read("supabase/migrations/20260911_english_golden_engine_v1.sql")}
${Object.values(live).map(f => f.sql + ";").join("\n")}
insert into public.gematria_methods (sort_order, method_key, display_label, category, function, execution_kind, active, version, sub) values
  (9, 'אלבם', 'אלבם', 'cipher', 'fn_ragil', 'sql_function', true, 1, null), (10, 'אטבח', 'אטבח', 'cipher', 'fn_atbach', 'sql_function', true, 1, 'history'),
  (31, 'אטבח_רבנו_חנאל', 'אטב״ח', 'cipher', 'fn_atbach_rabenu_hananel', 'sql_function', true, 2, 'רבנו חננאל · כל אות מתחלפת בבת זוגה המשלימה');
create table public.language_links (id uuid primary key, hebrew text, foreign_word text, gematria_he int, method text, status text);
create table public.discoveries (ref_table text, ref_id text, status text);
create table public.nodes (type text, metadata jsonb, is_active boolean default true);
${[["5384cd04-c3b5-41fb-ab0b-b6252226369c", "טוב", "good", 17], ["123494f4-4892-4cbc-bf5a-7095e6d76db8", "הבטחה", "promise", 29]].map(([id, he, en, value]) => `insert into public.language_links values ('${id}', '${he}', '${en}', ${value}, 'Reverse Reduction', 'approved');
insert into public.discoveries values ('language_links', '${id}', 'active'); insert into public.nodes values ('language_bridge', jsonb_build_object('link_id', '${id}'), true);`).join("\n")}`;

test("package 11 follow-ups: in order only, fail closed, and roll back exactly", { skip }, async t => {
  const root = mkdtempSync(join(tmpdir(), "mfu337-")), env = { PATH: process.env.PATH, LC_ALL: "C", PGCLIENTENCODING: "UTF8" };
  const run = (tool, args, input) => spawnSync(join(bin, tool), args, { env, input, encoding: "utf8", timeout: 60000 });
  const ok = result => { assert.equal(result.status, 0, result.stderr || String(result.error)); return result.stdout; };
  t.after(() => { run("pg_ctl", ["-D", join(root, "data"), "-m", "immediate", "-w", "stop"]); rmSync(root, { recursive: true, force: true }); });
  ok(run("initdb", ["-D", join(root, "data"), "-U", "t", "-A", "trust", "-E", "UTF8", "--locale=C"]));
  ok(run("pg_ctl", ["-D", join(root, "data"), "-l", join(root, "log"), "-o", `-c listen_addresses='' -c unix_socket_directories='${root}' -c fsync=off`, "-w", "start"]));
  const psql = sql => run("psql", ["-h", root, "-U", "t", "-d", "postgres", "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-f", "-"], sql);
  const json = sql => JSON.parse(ok(psql(sql)).trim());
  const rows = () => json("select jsonb_agg(to_jsonb(m) order by method_key) from public.gematria_methods m;");
  const row = key => rows().find(r => r.method_key === key);
  const value = (key, text) => json(`select coalesce(to_jsonb(public.fn_method_value('${key}', '${text}')), 'null');`);
  const refused = (sql, reason) => { const before = rows(), result = psql(sql); assert.notEqual(result.status, 0); assert.match(result.stderr, reason); assert.deepEqual(rows(), before); };
  const drift = (path, change) => { const sql = packet(path), at = sql.indexOf("begin;") + 6; return sql.slice(0, at) + change + sql.slice(at); };
  ok(psql(SCHEMA));

  await t.test("Reverse Reduction opens only after the scanner is corrected, and scanning stays closed", () => {
    const key = "en_reverse_reduction", start = rows();
    refused(packet(`${RR}/01-activate`), /02-scanner was not applied/);
    ok(psql(packet("methods-trace-scanner-337-20261224/02-scanner")));
    assert.deepEqual(rows(), start, "the scanner file does not touch the registry");
    refused(packet(`${RR}/01-rollback`), /the activated state changed/);
    refused(drift(`${RR}/01-activate`, "update public.language_links set status = 'approved' where foreign_word = 'good';"), /still rests on the old scanner/);
    refused(drift(`${RR}/01-activate`, `update public.gematria_methods set version = 2 where method_key = '${key}';`), /the baseline changed/);
    assert.equal(value(key, "good"), null);
    ok(psql(packet(`${RR}/01-activate`)));
    assert.deepEqual([value(key, "good"), value(key, "promise"), value(key, "abcdefghi")], [13, 40, 8 + 7 + 6 + 5 + 4 + 3 + 2 + 1 + 9]);
    const now = row(key), was = start.find(r => r.method_key === key), moved = Object.keys(was).filter(field => JSON.stringify(was[field]) !== JSON.stringify(now[field]));
    assert.deepEqual(moved.sort(), ["active", "dependency_verified_at", "input_schema", "output_schema", "source_of_truth", "sub"]);
    assert.deepEqual([now.scannable, now.input_schema.formula_status, now.output_schema.status], [false, "engine_verified", "engine_verified"]);
    refused(packet(`${RR}/01-activate`), /the baseline changed/);
    ok(psql(packet(`${RR}/01-rollback`)));
    assert.deepEqual(rows(), start);
  });

  await t.test("the historical Atbach stops being offered, and the site's Atbach takes its place in the order", () => {
    const start = rows();
    refused(drift(RETIRE, "update public.gematria_methods set active = false where method_key = 'אטבח_רבנו_חנאל';"), /the baseline changed/);
    ok(psql(packet(RETIRE)));
    assert.deepEqual([value("אטבח_רבנו_חנאל", "משיח"), value("אטבח", "משיח")], [352, null]);
    assert.deepEqual(rows().filter(r => r.active).sort((a, b) => a.sort_order - b.sort_order).map(r => r.method_key), ["אלבם", "אטבח_רבנו_חנאל"]);
    assert.equal(json("select to_jsonb(public.fn_atbach('משיח'));"), 202, "the old function still answers for stored results");
    refused(packet(RETIRE), /the baseline changed/);
    ok(psql("begin;" + packet(RETIRE).split("-- Rollback (one transaction):")[1].replaceAll("\n-- ", "\n") + "commit;"));
    assert.deepEqual(rows(), start);
  });
});
