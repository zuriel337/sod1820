// Package 11, the rest: the letter trace of the Atbach of Rabenu Hananel, and the one-place error of the old Reverse Reduction scanners.
// The proposal SQL runs only on a throwaway local PostgreSQL (as root: unshare -U --map-user=1000 --map-group=1000 node --test …).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const live = JSON.parse(read("test/fixtures/live-method-trace-scanner-functions-20261224.json"));
const packet = name => read(`supabase/proposed/methods-trace-scanner-337-20261224/${name}.sql`);
const bin = ["18", "17", "16", "15"].map(v => `/usr/lib/postgresql/${v}/bin`).find(dir => existsSync(join(dir, "initdb")));
const skip = !bin ? "no local PostgreSQL" : process.getuid?.() === 0 ? "PostgreSQL refuses root; run through unshare" : false;

function definition(file, name) {
  const source = read(`supabase/migrations/${file}`), at = source.toLowerCase().lastIndexOf(`create or replace function public.${name}(`);
  return source.slice(at).match(/^[\s\S]*?\bas\s+(\$\w*\$)[\s\S]*?\1[^;]*;/i)[0];
}
const LINKS = [["5384cd04-c3b5-41fb-ab0b-b6252226369c", "טוב", "good", 17, "Reverse Reduction", true], ["123494f4-4892-4cbc-bf5a-7095e6d76db8", "הבטחה", "promise", 29, "Reverse Reduction", false],
  ["00000000-0000-4000-8000-000000000001", "כבוד", "glory", 32, "Full Reduction", true]];
const SCHEMA = `
set check_function_bodies = off;
create table public.gematria_methods (method_key text primary key, function text, active boolean, version int default 1, mathematical_family text, execution_kind text default 'sql_function',
  input_schema jsonb, derived_from text[], order_sensitive boolean, word_boundary_sensitive boolean, per_word_reset boolean, full_phrase_continuation boolean, final_letter_sensitive boolean);
insert into public.gematria_methods (method_key, function, active) values ('אטבח','fn_atbach',true), ('אטבח_רבנו_חנאל','fn_atbach_rabenu_hananel',false), ('רגיל','fn_ragil',true), ('איק בכר','fn_ragil',true);
create function public.fn_method_is_executable(p text) returns boolean language sql stable as 'select coalesce((select active from public.gematria_methods where method_key = p), false)';
create function public.fn_method_value(k text, p text) returns bigint language plpgsql stable as $f$ declare r bigint; f text; begin
  select function into f from public.gematria_methods where method_key = k and active; if f is null then return null; end if;
  if k = 'איק בכר' then return public.fn_ragil(public.aiq_bekar_transform(p)); end if; execute format('select public.%I($1)', f) into r using p; return r; end $f$;
create table public.language_links (id uuid primary key, hebrew text, foreign_word text, gematria_he int, method text, status text, human_verified boolean, note text);
create table public.discoveries (ref_table text, ref_id text, status text);
create table public.nodes (type text, metadata jsonb, is_active boolean default true);
${Object.entries(live).map(([, f]) => f.sql + ";").join("\n")}
${definition("20260911_english_golden_engine_v1.sql", "fn_en_reverse_reduction")}
${LINKS.map(([id, he, en, value, method, verified]) => `insert into public.language_links values ('${id}', '${he}', '${en}', ${value}, '${method}', 'approved', ${verified}, 'note');
insert into public.discoveries values ('language_links', '${id}', 'active'); insert into public.nodes values ('language_bridge', jsonb_build_object('link_id', '${id}'), true);`).join("\n")}`;

test("package 11 packets: exact, fail closed, and roll back to the byte", { skip }, async t => {
  const root = mkdtempSync(join(tmpdir(), "mts337-")), env = { PATH: process.env.PATH, LC_ALL: "C", PGCLIENTENCODING: "UTF8" };
  const run = (tool, args, input) => spawnSync(join(bin, tool), args, { env, input, encoding: "utf8", timeout: 60000 });
  const ok = result => { assert.equal(result.status, 0, result.stderr || String(result.error)); return result.stdout; };
  t.after(() => { run("pg_ctl", ["-D", join(root, "data"), "-m", "immediate", "-w", "stop"]); rmSync(root, { recursive: true, force: true }); });
  ok(run("initdb", ["-D", join(root, "data"), "-U", "t", "-A", "trust", "-E", "UTF8", "--locale=C"]));
  ok(run("pg_ctl", ["-D", join(root, "data"), "-l", join(root, "log"), "-o", `-c listen_addresses='' -c unix_socket_directories='${root}' -c fsync=off`, "-w", "start"]));
  const psql = sql => run("psql", ["-h", root, "-U", "t", "-d", "postgres", "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-f", "-"], sql);
  const json = sql => JSON.parse(ok(psql(sql)).trim());
  const state = () => json(`select jsonb_build_object('fn', (select jsonb_object_agg(proname, md5(pg_get_functiondef(oid))) from pg_proc where proname = any(array[${Object.keys(live).map(n => `'${n}'`).join(",")}])),
    'links', (select jsonb_agg(to_jsonb(l) order by id) from public.language_links l), 'disc', (select jsonb_agg(to_jsonb(d) order by ref_id) from public.discoveries d),
    'nodes', (select jsonb_agg(to_jsonb(n) order by metadata) from public.nodes n));`);
  const refused = (sql, reason) => { const before = state(), result = psql(sql); assert.notEqual(result.status, 0); assert.match(result.stderr, reason); assert.deepEqual(state(), before); };
  const trace = (key, text) => json(`select public.gematria_method_trace('${key}', '${text}');`);
  const drift = (name, change) => { const sql = packet(name), at = sql.indexOf("begin;") + 6; return sql.slice(0, at) + change + sql.slice(at); };

  ok(psql(SCHEMA));
  const start = state();
  assert.deepEqual(start.fn, Object.fromEntries(Object.entries(live).map(([name, f]) => [name, f.md5])), "these are the live functions");

  await t.test("the trace: before the switch nothing opens, after it every letter adds up", () => {
    const old = trace("אטבח", "משיח"), aiq = trace("איק בכר", "משיח");
    refused(packet("01-rollback"), /the applied function changed/);
    refused(drift("01-trace", "alter function public.fn_atbach_rabenu_hananel_transform(text) volatile;"), /a function changed/);
    ok(psql(packet("01-trace")));
    refused(packet("01-trace"), /a function changed/);
    assert.equal(trace("אטבח_רבנו_חנאל", "משיח").error, "METHOD_NOT_EXECUTABLE");
    ok(psql("update public.gematria_methods set active = true where method_key = 'אטבח_רבנו_חנאל';"));
    for (const [text, value] of [["משיח", 352], ["סוף יצר הרע", 844], ["יהוה ומשיח ילחמו", 776], ["מקדש אדני", 776], ["משיח בן יוסף בימינו", 776], ["", 0], ["abc 1", 0]]) {
      const got = trace("אטבח_רבנו_חנאל", text);
      assert.equal(got.result, value, text);
      assert.deepEqual([got.trace_kind, got.verification.parity], ["SUBSTITUTION_LEDGER", true], text);
      if (text) assert.equal(got.steps.length, [...text].length, text);
      assert.equal(got.steps.reduce((sum, step) => sum + step.contribution, 0), value, text);
    }
    assert.deepEqual(trace("אטבח_רבנו_חנאל", "משיח").steps.map(step => step.transformed_token), ["ס", "ר", "צ", "ב"]);
    assert.deepEqual([trace("אטבח", "משיח"), trace("איק בכר", "משיח")], [old, aiq], "the other substitution methods did not move");
    ok(psql(packet("01-rollback")));
    assert.deepEqual(state(), start);
    assert.equal(trace("אטבח_רבנו_חנאל", "משיח").trace_kind, "unavailable", "without the packet the breakdown is missing: this is what it repairs");
  });

  await t.test("the scanners: the registered formula, and exactly two bridges withdrawn", () => {
    // «good» is 13 by the registered method. The old scanner says 17, so it pairs the word with every 17 and misses every 13.
    const scan = () => json(`select coalesce(jsonb_agg(jsonb_build_array(he, method)), '[]') from public.direct_bridge_scan('[{"en":"good","he":"אהבה"},{"en":"good","he":"זי"}]'::jsonb);`);
    refused(packet("02-rollback"), /changed; stop/);
    refused(drift("02-scanner", "update public.language_links set status = 'rejected' where foreign_word = 'good';"), /expected the two approved bridges/);
    refused(drift("02-scanner", "delete from public.nodes where metadata ->> 'link_id' like '5384%';"), /expected their two bridge nodes/);
    refused(drift("02-scanner", "alter function public.run_direct_scan(text,text,jsonb) volatile parallel restricted;"), /changed; stop/);
    assert.deepEqual(scan(), [["זי", "Reverse Reduction"]]);
    ok(psql(packet("02-scanner")));
    refused(packet("02-scanner"), /changed; stop/);
    assert.deepEqual(scan(), [["אהבה", "Reverse Reduction"]]);
    const formula = "((25-(ascii(c)-97))%9)+1";
    assert.deepEqual(json("select jsonb_agg(position('" + formula + "' in prosrc) > 0) from pg_proc where proname in ('direct_bridge_scan', 'run_direct_scan');"), [true, true]);
    const letters = json(`select jsonb_agg(jsonb_build_array(chr(96 + i), (select ${formula} from (select chr(96 + i) c) x), public.fn_en_reverse_reduction(chr(96 + i)))) from generate_series(1, 26) i;`);
    for (const [letter, scanner, registered] of letters) assert.equal(scanner, registered, letter);
    const after = state();
    assert.deepEqual(after.links.map(l => [l.foreign_word, l.status]).sort(), [["glory", "approved"], ["good", "rejected"], ["promise", "rejected"]]);
    assert.deepEqual(after.links.map(l => ({ ...l, status: "approved" })), start.links, "only the status changed; the notes and the review mark stay");
    assert.equal(after.disc.filter(d => d.status === "active").length, 1);
    assert.equal(after.nodes.filter(n => n.is_active).length, 1);
    ok(psql(packet("02-rollback")));
    assert.deepEqual(state(), start);
  });
});
