// The live database definitions against the source files (foundation 20). Pure functions: what was read, as ordered SQL, as an index without private content, and the difference between two readings.
import { createHash } from "node:crypto";

export const md5 = text => createHash("md5").update(text).digest("hex");
const name = value => `"${value.replaceAll('"', '""')}"`;
const key = (kind, id) => `${kind}:${createHash("sha256").update(`${kind}|${id}`).digest("hex").slice(0, 20)}`;

/** The JSON inside a saved answer: plain, or wrapped by the read tool. */
export function readAnswer(text) {
  let body = text.trim();
  try { const whole = JSON.parse(body); if (typeof whole?.result === "string") body = whole.result; else return Array.isArray(whole) && whole[0]?.j ? whole[0].j : whole; } catch { /* the wrapped form */ }
  const inner = /<untrusted-data-([0-9a-f-]+)>\s*(\[[\s\S]*\])\s*<\/untrusted-data-\1>/.exec(body);
  const rows = JSON.parse(inner ? inner[2] : body);
  return rows[0]?.j ?? rows;
}

/** One reading out of its parts: the function ranges and the schema. */
export function gather(answers) {
  const functions = answers.filter(Array.isArray).flat(), schemas = answers.filter(answer => !Array.isArray(answer));
  if (schemas.length !== 1 || !functions.length) throw new Error("live_schema_incomplete: one schema part and every function range are needed");
  const seen = new Set();
  for (const f of functions) f.b ??= md5(/\nAS (\$[a-z]*\$)([\s\S]*)\1\s*$/.exec(f.d)?.[2] ?? f.d);
  for (const f of functions) { const id = `${f.n}(${f.a})`; if (seen.has(id)) throw new Error(`live_schema_twice:${id}`); seen.add(id); }
  return { functions, schema: schemas[0] };
}

const LETTERS = { X: "execute", r: "select", a: "insert", w: "update", d: "delete", D: "truncate", x: "references", t: "trigger", U: "usage" };
function grants(kind, object, acl) {
  if (acl == null) return [];
  const out = [`revoke all on ${kind} ${object} from public, anon, authenticated, service_role`];
  for (const [, who, letters] of acl.matchAll(/(?:^\{|,)"?([^=,{}]*)=([A-Za-z*]*)\/[^,}]*/g)) {
    const role = who.replace(/["\\]/g, "") || "public", rights = [...letters].map(letter => LETTERS[letter]).filter(Boolean);
    if (!["postgres", "supabase_admin"].includes(role) && rights.length) out.push(`grant ${rights.join(", ")} on ${kind} ${object} to ${role}`);
  }
  return out;
}

/** Every definition as statements, in the order an empty database can take them. */
export function toSteps({ functions, schema }) {
  const steps = { sequences: [], tables: [], functions: functions.map(f => f.d), defaults: [], constraints: [], foreign: [], indexes: [], views: [], policies: [], triggers: [], grants: [] };
  for (const s of schema.sequences || []) steps.sequences.push(`create sequence if not exists public.${name(s.n)} as ${s.ty} start ${s.start} increment ${s.inc}`);
  for (const t of schema.tables || []) {
    const table = `public.${name(t.t)}`;
    steps.tables.push(`create table ${table} (${(t.cols || []).map(c => `${name(c.n)} ${c.ty}${c.gen === "s" ? ` generated always as (${c.def}) stored` : c.id ? ` generated ${c.id === "a" ? "always" : "by default"} as identity` : ""}${c.nn ? " not null" : ""}`).join(", ")})`);
    for (const c of t.cols || []) if (c.def && !c.gen) steps.defaults.push(`alter table ${table} alter column ${name(c.n)} set default ${c.def}`);
    for (const k of t.cons || []) if ("fpuxc".includes(k.t)) steps[k.t === "f" ? "foreign" : "constraints"].push(`alter table ${table} add constraint ${name(k.n)} ${k.d}`);
    for (const i of t.idx || []) if (!i.con) steps.indexes.push(i.d);
    if (t.rls) steps.policies.push(`alter table ${table} enable row level security`);
    if (t.force) steps.policies.push(`alter table ${table} force row level security`);
    steps.grants.push(...grants("table", table, t.acl));
  }
  for (const v of schema.views || []) {
    const view = `public.${name(v.v)}`;
    steps.views.push(`create ${v.kind === "m" ? "materialized " : ""}view ${view} as ${v.d.trim().replace(/;$/, "")}`);
    if (v.opts && v.kind === "v") steps.views.push(`alter view ${view} set (${v.opts.replace(/^\{|\}$/g, "")})`);
    steps.views.push(...(v.idx || [])); steps.grants.push(...grants("table", view, v.acl));
  }
  for (const p of schema.policies || []) steps.policies.push(`create policy ${name(p.n)} on ${p.s}.${name(p.t)} as ${p.perm.toLowerCase()} for ${p.cmd.toLowerCase()} to ${p.roles.replace(/^\{|\}$/g, "")}${p.q ? ` using (${p.q})` : ""}${p.w ? ` with check (${p.w})` : ""}`);
  for (const t of schema.triggers || []) { steps.triggers.push(t.d); if (t.on === "D") steps.triggers.push(`alter table ${t.s}.${name(t.t)} disable trigger ${name(t.n)}`); }
  for (const f of functions) steps.grants.push(...grants("function", `public.${name(f.n)}(${f.a})`, f.acl));
  return steps;
}

const parts = { table: s => (s.tables || []).map(t => [t.t, t]), view: s => (s.views || []).map(v => [v.v, v]), policy: s => (s.policies || []).map(p => [`${p.s}.${p.t}.${p.n}`, p]),
  trigger: s => (s.triggers || []).map(t => [`${t.s}.${t.t}.${t.n}`, t]), cron: s => (s.cron || []).map(c => [c.n, c]) };

/** What the source files of the repository hold: function bodies by digest, and the function names that are already public there. */
export function sourceIndex(files) {
  const bodies = new Map(), names = new Set();
  const take = (text, file) => { for (const [, , body] of text.matchAll(/(\$[A-Za-z_0-9]*\$)([\s\S]*?)\1/g)) { for (const form of [body, body.replaceAll("\r\n", "\n"), body.replaceAll("''", "'")]) if (!bodies.has(md5(form))) bodies.set(md5(form), file); if (/\$[A-Za-z_0-9]*\$/.test(body)) take(body, file); } };
  for (const [file, text] of files) { take(text, file); for (const [, found] of text.toLowerCase().matchAll(/function\s+(?:public\.)?"?([a-z0-9_]+)"?\s*\(/g)) names.add(found); }
  return { bodies, names };
}

/** The index that may stand in a public repository. A function whose name no file holds, and every table, view, policy, trigger and job, is a digest only. */
export function toIndex(live, source, read) {
  const functions = {}, held = {};
  for (const f of live.functions) {
    const id = `${f.n}(${f.a})`, file = source.bodies.get(f.b);
    if (file) functions[id] = { body: f.b, file };
    else if (source.names.has(f.n.toLowerCase())) functions[id] = { body: f.b, file: null };
    else held[key("function", id)] = f.b;
  }
  for (const [kind, list] of Object.entries(parts)) for (const [id, value] of list(live.schema)) held[key(kind, id)] = md5(JSON.stringify(value));
  const sorted = object => Object.fromEntries(Object.entries(object).sort(([a], [b]) => (a < b ? -1 : 1)));
  const same = Object.values(functions).filter(f => f.file).length;
  return { schema_version: 1, read, counts: { functions: live.functions.length, same_as_file: same, newer_than_file: Object.keys(functions).length - same, held_privately: live.functions.length - Object.keys(functions).length,
    ...Object.fromEntries(Object.entries(parts).map(([kind, list]) => [kind, list(live.schema).length])) }, functions: sorted(functions), held: sorted(held) };
}

/** What changed in the live database since the index was written. Names are shown here, on the reader's own screen, and are not kept. */
export function difference(index, live) {
  const now = new Map(), out = { added: [], changed: [], gone: [] };
  for (const f of live.functions) { const id = `${f.n}(${f.a})`; now.set(index.functions[id] ? id : key("function", id), [`function ${id}`, f.b]); }
  for (const [kind, list] of Object.entries(parts)) for (const [id, value] of list(live.schema)) now.set(key(kind, id), [`${kind} ${id}`, md5(JSON.stringify(value))]);
  const before = new Map([...Object.entries(index.functions).map(([id, f]) => [id, f.body]), ...Object.entries(index.held)]);
  for (const [id, [title, body]] of now) if (!before.has(id)) out.added.push(title); else if (before.get(id) !== body) out.changed.push(title);
  for (const id of before.keys()) if (!now.has(id)) out.gone.push(id);
  return out;
}
