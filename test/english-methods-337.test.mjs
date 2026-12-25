// Package 11: the English methods. The same text gives the same number in the browser and on the server, and activating the three verified
// ones changes no value. The proposal SQL is exercised on a throwaway local PostgreSQL only (as root: unshare -U --map-user=1000 --map-group=1000 node --test …).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildEnglishLaneRows, ENGLISH_LANE_PENDING_NOTE, ENGLISH_LANE_UNVERIFIED_NOTE } from "../src/lib/research/calculator2029English.js";
import { fetchNumberMethodProfile } from "../src/lib/research/numberCoreProjection.js";
import { CALCULATOR_2029_FAST_CORE_KEYS } from "../src/lib/research/calculator2029FastPreview.js";
import { COMMUNITY_CALCULATOR_METHODS } from "../src/lib/research/communityCalculatorEquals2029.js";
import { canonicalMethodPublicLabel } from "../src/lib/presentation/canonicalPresentation.js";
import { METHODS } from "../src/lib/gematria.js";
import { EN_METHODS } from "../src/lib/englishGematria.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { methods, functionMd5, values, communityRegistry, reverseReductionConflict: conflict } = JSON.parse(read("test/fixtures/english-method-values-20261224.json"));
const VERIFIED = methods.slice(0, 3), HELD = "en_reverse_reduction";
const LOCAL = { en_ordinal: "ordinal", en_full_reduction: "reduction", en_reverse_ordinal: "reverse", en_reverse_reduction: "reverse_reduction" };
const local = (key, text) => EN_METHODS.find(m => m.key === LOCAL[key]).fn(text);
const phrases = Object.keys(values);

for (const [at, key] of methods.entries()) test(`${key}: the browser equals the live server on every expression`, () => {
  for (const phrase of phrases) assert.equal(local(key, phrase), values[phrase][at], phrase);
});

test("Reverse Reduction: the registered function reduces Reverse Ordinal; the old scanner is shifted by one and matches it on no letter", () => {
  const { letters, reverseOrdinal, registered, oldScanner, storedBridges } = conflict;
  for (const [i, letter] of [...letters].entries()) {
    assert.equal(local(HELD, letter), registered[i], letter);
    assert.equal(local("en_reverse_ordinal", letter), reverseOrdinal[i], letter);
    assert.notEqual(oldScanner[i], registered[i], letter);
    // A value that is already a single digit reduces to itself. The registered table keeps that; the scanner does not.
    if (reverseOrdinal[i] <= 9) { assert.equal(registered[i], reverseOrdinal[i], letter); assert.notEqual(oldScanner[i], reverseOrdinal[i], letter); }
  }
  for (const [word, stored] of Object.entries(storedBridges)) {
    assert.equal([...word].reduce((sum, c) => sum + oldScanner[letters.indexOf(c)], 0), stored, word);
    assert.notEqual(values[word][methods.indexOf(HELD)], stored, word);
  }
});

test("an unverified method is marked as such, and the others as waiting", () => {
  const rows = new Map(buildEnglishLaneRows("good").map(row => [row.methodKey, row]));
  for (const key of VERIFIED) assert.equal(rows.get(key).pendingNote, ENGLISH_LANE_PENDING_NOTE);
  assert.equal(rows.get(HELD).pendingNote, ENGLISH_LANE_UNVERIFIED_NOTE);
  assert.ok([...rows.values()].every(row => row.previewOnly && !row.canonical));
});

test("a surface that holds only the key still shows the registry's name, never the internal key", () => {
  assert.deepEqual(methods.map(key => canonicalMethodPublicLabel(key)), ["English Ordinal", "Full Reduction", "Reverse Ordinal", "Reverse Reduction"]);
});

test("no instant Hebrew value belongs to a method that is still held in the parity test", () => {
  const parity = read("test/one-engine-parity-337.test.mjs"), frozen = JSON.parse(read("test/fixtures/one-engine-method-values-20261223.json"));
  const held = JSON.parse(parity.match(/const HELD = (\[.*?\]);/)[1]);
  for (const key of CALCULATOR_2029_FAST_CORE_KEYS) { assert.ok(frozen.methods.includes(key), key); assert.ok(!held.includes(key), key); }
});

test("where the browser names a method itself (the community calculator), the name and description are the registry's", () => {
  assert.deepEqual([...COMMUNITY_CALCULATOR_METHODS], Object.keys(communityRegistry));
  for (const [key, [label, sub]] of Object.entries(communityRegistry)) assert.deepEqual([canonicalMethodPublicLabel(key), METHODS.find(m => m.key === key).sub], [label, sub]);
});

// ── the proposal, on a throwaway database ───────────────────────────────────────────────────────────────────────────
const bin = ["18", "17", "16", "15"].map(v => `/usr/lib/postgresql/${v}/bin`).find(dir => existsSync(join(dir, "initdb")));
const skip = !bin ? "no local PostgreSQL" : process.getuid?.() === 0 ? "PostgreSQL refuses root; run through unshare" : false;
const packet = name => read(`supabase/proposed/english-methods-337-20261224/${name}.sql`);

// The live definitions, taken from the migrations that created them. The hashes below prove they are the live ones.
function definition(file, name) {
  const source = read(`supabase/migrations/${file}`), at = source.toLowerCase().lastIndexOf(`create or replace function public.${name}(`);
  const [body] = source.slice(at).match(/^[\s\S]*?\bas\s+(\$\w*\$)[\s\S]*?\1[^;]*;/i);
  return body;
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
${definition("20260910100242_f1_aggregator_canonical_dispatch_and_manifest_phase2.sql", "fn_method_profile")}
alter function public.fn_method_is_executable(text) set search_path to 'public';
alter function public.fn_method_is_engine_verified(text) set search_path to 'public';
alter function public.fn_method_is_scannable(text) set search_path to 'public';
alter function public.fn_method_value(text, text) set search_path to 'public';
${read("supabase/migrations/20260911_register_english_method_identities_v1.sql")}
${read("supabase/migrations/20260911_english_golden_engine_v1.sql")}`;

test("the proposal: opens three, changes no value, fails closed, and rolls back exactly", { skip }, async t => {
  const root = mkdtempSync(join(tmpdir(), "en337-")), env = { PATH: process.env.PATH, LC_ALL: "C", PGCLIENTENCODING: "UTF8" };
  const run = (tool, args, input) => spawnSync(join(bin, tool), args, { env, input, encoding: "utf8", timeout: 60000 });
  const ok = result => { assert.equal(result.status, 0, result.stderr || String(result.error)); return result.stdout; };
  t.after(() => { run("pg_ctl", ["-D", join(root, "data"), "-m", "immediate", "-w", "stop"]); rmSync(root, { recursive: true, force: true }); });
  // ICU, like the live database: lower() must treat every script the same way.
  ok(run("initdb", ["-D", join(root, "data"), "-U", "t", "-A", "trust", "-E", "UTF8", "--locale=C", "--locale-provider=icu", "--icu-locale=en-US"]));
  ok(run("pg_ctl", ["-D", join(root, "data"), "-l", join(root, "log"), "-o", `-c listen_addresses='' -c unix_socket_directories='${root}' -c fsync=off`, "-w", "start"]));
  const psql = sql => run("psql", ["-h", root, "-U", "t", "-d", "postgres", "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-f", "-"], sql);
  const json = sql => JSON.parse(ok(psql(sql)).trim());
  const quote = text => `'${text.replaceAll("'", "''")}'`;
  const rows = () => json("select jsonb_agg(to_jsonb(m) order by sort_order) from public.gematria_methods m;");
  const refused = (sql, reason) => { const before = rows(), result = psql(sql); assert.notEqual(result.status, 0); assert.match(result.stderr, reason); assert.deepEqual(rows(), before); };
  const direct = () => json(`select jsonb_object_agg(t, jsonb_build_array(${methods.map(k => `public.fn_${k}(t)`).join(",")})) from unnest(array[${phrases.map(quote).join(",")}]) t;`);
  const profile = text => json(`select coalesce(jsonb_agg(p), '[]') from public.fn_method_profile(${quote(text)}) p;`);
  // The site's own reader over the real server answer.
  const client = { rpc: async (name, args) => { assert.equal(name, "fn_method_profile"); return { data: profile(args.p_phrase), error: null }; } };
  const readSite = text => fetchNumberMethodProfile(text, { client, registryRows: rows() });

  ok(psql(SCHEMA));
  assert.deepEqual(json(`select jsonb_object_agg(proname, md5(pg_get_functiondef(oid))) from pg_proc where proname = any(array[${Object.keys(functionMd5).map(quote).join(",")}]);`), functionMd5, "these are the live functions");
  assert.deepEqual(direct(), values);
  const before = rows();
  // A Hebrew stand-in, so the profile holds both languages.
  const hebrew = "insert into public.gematria_methods (sort_order, method_key, display_label, category, function, execution_kind, active) values (1, 'רגיל', 'רגיל', 'base', 'fn_en_ordinal', 'sql_function', true);";
  assert.deepEqual(await readSite("good"), []);

  refused(packet("01-rollback"), /the activated state changed/);
  // Every drift stops the file before anything changes.
  for (const [change, reason] of [
    ["create or replace function public.fn_en_ordinal(p_text text) returns bigint language sql immutable as 'select 70::bigint';", /a function changed/],
    ["drop function public.fn_en_full_reduction(text);", /a function changed/],
    ["update public.gematria_methods set version = 2 where method_key = 'en_ordinal';", /the baseline changed/],
    ["update public.gematria_methods set dependency_verified_at = null where method_key = 'en_reverse_ordinal';", /the baseline changed/],
    ["update public.gematria_methods set scannable = true where method_key = 'en_full_reduction';", /the baseline changed/],
    ["update public.gematria_methods set dependency_verified_at = now() where method_key = 'en_reverse_reduction';", /the baseline changed/],
  ]) { const at = packet("01-activate").indexOf("begin;") + 6, sql = packet("01-activate"); refused(sql.slice(0, at) + change + sql.slice(at), reason); }

  ok(psql(packet("01-activate")));
  assert.deepEqual(direct(), values, "no value changed");
  const after = rows();
  assert.deepEqual(after.filter(row => row.active).map(row => row.method_key), VERIFIED);
  assert.deepEqual(after.map(row => ({ ...row, active: false, sub: null })), before.map(row => ({ ...row, sub: null })), "only the flag and the description changed");
  assert.deepEqual(after.at(-1), before.at(-1), "the conflicted method is untouched");
  assert.ok(after.filter(row => row.active).every(row => /[א-ת]/.test(row.sub) && !/inactive/.test(row.sub)));
  refused(packet("01-activate"), /the baseline changed/);

  ok(psql(hebrew));
  for (const phrase of phrases.filter(text => /[a-z]/i.test(text))) {
    const server = (await readSite(phrase)).filter(row => row.methodKey.startsWith("en_"));
    assert.deepEqual(server.map(row => row.methodKey), VERIFIED, phrase);
    const instant = buildEnglishLaneRows(phrase), settled = buildEnglishLaneRows(phrase, server);
    assert.deepEqual(settled.map(row => row.computedValue), instant.map(row => row.computedValue), `${phrase}: the number stays when the server answers`);
    assert.deepEqual(settled.filter(row => row.canonical).map(row => row.methodKey), VERIFIED, phrase);
  }
  // On Hebrew text the server itself answers 0 in English; the site's reader does not pass it on.
  assert.deepEqual(profile("צוריאל").filter(row => row.computed_value === 0).map(row => row.method_key).filter(key => key.startsWith("en_")), VERIFIED);
  assert.deepEqual((await readSite("צוריאל")).map(row => row.methodKey), ["רגיל"]);
  ok(psql("delete from public.gematria_methods where method_key = 'רגיל';"));

  ok(psql(packet("01-rollback")));
  assert.deepEqual(rows(), before, "the rollback restores every field");
  refused(packet("01-rollback"), /the activated state changed/);
});
