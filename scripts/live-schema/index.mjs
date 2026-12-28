#!/usr/bin/env node
// The live database definitions against the source files (foundation 20, ZURIEL 27.12.2026). It reads saved answers of read.sql and never connects to the live database itself.
//   node scripts/live-schema/index.mjs collect <private folder> <saved answer...>   one private file with every definition; never inside the repository
//   node scripts/live-schema/index.mjs compare <private folder>                     what changed in the live database since supabase/live-schema.json
//   node scripts/live-schema/index.mjs index <private folder> <date>                writes supabase/live-schema.json: digests, and names that are public already
//   node scripts/live-schema/index.mjs restore <private folder> [file.sql ...]      an empty local PostgreSQL with these definitions; then each file, with the state after it
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve, sep } from "node:path";
import { difference, gather, md5, readAnswer, sourceIndex, toIndex, toSteps } from "./lib.mjs";

const root = realpathSync(resolve(import.meta.dirname, "../..")), indexFile = join(root, "supabase/live-schema.json");
const [command, folder, ...rest] = process.argv.slice(2);
if (!command || !folder) { console.error(readFileSync(import.meta.filename, "utf8").split("\n").slice(1, 7).join("\n")); process.exit(2); }
const place = resolve(folder), file = join(place, "live-definitions.json");
const live = () => JSON.parse(readFileSync(file, "utf8"));

if (command === "collect") {
  mkdirSync(place, { recursive: true, mode: 0o700 });
  if (`${realpathSync(place)}${sep}`.startsWith(`${root}${sep}`)) throw new Error("live_schema_private: this repository is public; choose a folder outside it");
  const all = gather(rest.map(path => readAnswer(readFileSync(path, "utf8"))));
  writeFileSync(file, JSON.stringify(all), { mode: 0o600 });
  console.log(`${all.functions.length} functions, ${Object.entries(all.schema).map(([part, list]) => `${(list || []).length} ${part}`).join(", ")} → ${file}`);
} else if (command === "index") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rest[0] || "")) throw new Error("the date of the reading is needed, for example 2026-12-27");
  const files = execFileSync("git", ["ls-files", "*.sql"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).trim().split("\n").map(path => [path, readFileSync(join(root, path), "utf8")]);
  const index = toIndex(live(), sourceIndex(files), rest[0]);
  writeFileSync(indexFile, `${JSON.stringify(index, null, 1)}\n`); console.log(index.counts);
} else if (command === "compare") {
  const found = difference(JSON.parse(readFileSync(indexFile, "utf8")), live());
  for (const [kind, list] of Object.entries(found)) { console.log(`${kind}: ${list.length}`); for (const line of list) console.log(`  ${line}`); }
  process.exitCode = Object.values(found).some(list => list.length) ? 1 : 0;
} else if (command === "restore") {
  // PostgreSQL refuses to run as root; a container's root runs it as an ordinary user of its own name space.
  if (process.getuid?.() === 0) process.exitCode = spawnSync("unshare", ["-U", "--map-user=1000", "--map-group=1000", process.execPath, ...process.argv.slice(1)], { stdio: "inherit" }).status ?? 1;
  else restore(live(), rest);
} else throw new Error(`unknown command ${command}`);

/** An empty server of its own, on a socket of its own, thrown away at the end. Nothing here can reach the live database. */
function restore(definitions, files) {
  const bin = process.env.PG_BIN || readdirSync("/usr/lib/postgresql").sort((a, b) => b - a).map(version => `/usr/lib/postgresql/${version}/bin`).find(existsSync);
  const home = mkdtempSync(join(tmpdir(), "live-schema-")), data = join(home, "data"), run = (program, args) => execFileSync(join(bin, program), args, { stdio: ["ignore", "ignore", "inherit"] });
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("PG"))), PGHOST: home, PGUSER: "postgres" };
  const sql = (database, input, extra = []) => spawnSync(join(bin, "psql"), ["-X", "-q", "-At", "-v", "VERBOSITY=terse", "-d", database, ...extra], { input, encoding: "utf8", env, maxBuffer: 1 << 28 });
  run("initdb", ["-D", data, "-U", "postgres", "-A", "trust", "-E", "UTF8", "--locale=C.UTF-8"]);
  run("pg_ctl", ["-D", data, "-l", join(home, "log"), "-w", "-o", `-k ${home} -c listen_addresses='' -c max_locks_per_transaction=512`, "start"]);
  try {
    const platform = sql("postgres", readFileSync(join(import.meta.dirname, "platform.sql"), "utf8"), ["-v", "ON_ERROR_STOP=1"]);
    if (platform.status) throw new Error(`platform: ${platform.stderr}`);
    if (sql("postgres", "create extension vector schema public;").stderr.includes("ERROR")) console.log("pgvector is not installed here: what needs it will not load (postgresql-<version>-pgvector)");
    // A view may need another view, a default may need a function: what did not load is asked for again until nothing moves.
    let left = Object.entries(toSteps(definitions)).flatMap(([step, list]) => list.map(text => [step, text])), total = left.length, why = [];
    for (;;) {
      const answer = sql("postgres", `set check_function_bodies=off; set search_path=public,extensions;\n${left.map(([, text], at) => `\\warn @@${at}@@\n${text.trim().replace(/;$/, "")}\n;\n`).join("")}`);
      const failed = new Map(); let at = -1;
      for (const line of answer.stderr.split("\n")) { const mark = /^@@(\d+)@@$/.exec(line); if (mark) at = Number(mark[1]); else if (line.includes("ERROR") && !failed.has(at)) failed.set(at, line); }
      why = [...failed].map(([index, line]) => `${left[index][0]}: ${line.slice(0, 200)}`);
      const next = [...failed.keys()].map(index => left[index]); if (!next.length || next.length === left.length) { left = next; break; } left = next;
    }
    const got = new Set(sql("postgres", "select md5(p.proname||'('||pg_get_function_identity_arguments(p.oid)||')'||pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind in ('f','p') and not exists (select 1 from pg_depend d where d.objid=p.oid and d.deptype='e');").stdout.split("\n"));
    const same = definitions.functions.filter(f => got.has(md5(`${f.n}(${f.a})${f.d}`))).length;
    console.log(`${total - left.length} of ${total} statements loaded · ${same} of ${definitions.functions.length} functions identical`); for (const line of why.slice(0, 20)) console.log(`  ${line}`);
    if (left.length || same !== definitions.functions.length) process.exitCode = 1;
    const STATE = `select md5(string_agg(x,'|' order by x)) from (select 'f'||p.proname||pg_get_function_identity_arguments(p.oid)||md5(pg_get_functiondef(p.oid))||coalesce(p.proacl::text,'') x from pg_proc p join pg_namespace n on n.oid=p.pronamespace where nspname='public' and prokind in ('f','p')
      union all select 'p'||schemaname||tablename||policyname||roles::text||cmd||coalesce(qual,'')||coalesce(with_check,'') from pg_policies union all select 'k'||conrelid::regclass||conname||pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace
      union all select 'c'||attrelid::regclass||attname||format_type(atttypid,atttypmod)||coalesce(c.relacl::text,'') from pg_attribute a join pg_class c on c.oid=a.attrelid where c.relnamespace='public'::regnamespace and relkind in ('r','v','m') and attnum>0 and not attisdropped
      union all select 't'||tgrelid::regclass||pg_get_triggerdef(oid) from pg_trigger where not tgisinternal) z;`;
    if (files.length) console.log(`state ${sql("postgres", STATE).stdout.trim()} · as the live database`);
    for (const path of files) {
      const answer = sql("postgres", readFileSync(path, "utf8"), ["-v", "ON_ERROR_STOP=1"]);
      if (answer.status) process.exitCode = 1;
      console.log(`state ${sql("postgres", STATE).stdout.trim()} · ${answer.status ? "FAILED" : "applied"} ${basename(path)}${answer.status ? ` · ${answer.stderr.split("\n").find(line => line.includes("ERROR")) || ""}` : ""}`);
    }
  } finally { run("pg_ctl", ["-D", data, "-m", "immediate", "stop"]); rmSync(home, { recursive: true, force: true }); }
}
