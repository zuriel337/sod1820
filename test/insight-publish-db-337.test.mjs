import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";

// supabase/proposed/insight-publish-337-20261225 (PROPOSAL, not applied) against a REAL throwaway PostgreSQL. Nothing here touches the project database.
// The ticker action, the revision trigger and the letter values are the live ones, read on 25.12.2026. The words here were written for the test.
// Skipped when no local PostgreSQL exists. As root initdb refuses, so run it as a plain user.
const file = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const DIR = "supabase/proposed/insight-publish-337-20261225/", APPLY = file(`${DIR}01-insight.sql`), ROLLBACK = file(`${DIR}01-rollback.sql`), LIVE = file("test/fixtures/insight-publish-live-functions-20261225.sql");
const bin = localPgBin();

const FIXTURE = `
create role anon; create role authenticated; create role service_role bypassrls; create role postgres superuser;
create schema auth; create function auth.uid() returns uuid language sql as 'select null::uuid';
create table public.galleries (id uuid primary key, wp_gallery_id int, name text);
insert into public.galleries values ('52dd781c-f1ca-486a-9167-9b1b9e2d7713', 10001, 'זרם');
create table public.gallery_images (id uuid primary key default gen_random_uuid(), wp_image_id int not null unique, gallery_id uuid not null references public.galleries, wp_gallery_id int not null, name text, description text, image_url text,
  published smallint, created_at timestamptz default now(), space text not null default 'core', ocr_status text default 'pending', occurred_at date, all_values int[], primary_value int, related_values int[], source text default 'update',
  curation_status text default 'raw', image_type text, ocr_meta jsonb, curator_hidden bool not null default false, min_tier smallint not null default 0, stream_at timestamptz default now(),
  retention text not null default 'image_and_text' check (retention in ('image_and_text','text_only','image_only')), primary_value_source text check (primary_value_source is null or primary_value_source in ('manual','auto_single_candidate')));
insert into public.gallery_images (wp_image_id, gallery_id, wp_gallery_id, image_url, published) values (900000137, '52dd781c-f1ca-486a-9167-9b1b9e2d7713', 10001, 'https://x/a.jpg', 1);
create table public.research_objects (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), kind text not null check (kind in ('fact','relation','observation','hypothesis','question')), statement text not null,
  terms text[] default '{}', value int, relates text[] default '{}', source text, source_ref text, contributor text, confidence int, engine_verified bool, engine_detail jsonb, evidence text,
  status text not null default 'candidate' check (status in ('candidate','approved','canonical','rejected')), promoted_node_id uuid, parent_id uuid, meta jsonb default '{}', owner_person_id uuid,
  privacy_scope text not null default 'private' check (privacy_scope in ('private','family_shared','public_candidate','public')), private_reason text);
create table public.research_object_revisions (id bigint generated always as identity primary key, research_object_id uuid not null, research_object_source_uid text, research_object_claim_uid text, change_kind text not null, changed_fields text[] not null default '{}',
  before_snapshot jsonb not null, statement_before text, successor_id uuid, actor uuid, actor_fallback text not null, occurred_at timestamptz not null default now());
create table public.channel_updates (id uuid primary key default gen_random_uuid(), text text not null, image_url text, source text default 'admin', status text default 'live', priority int default 100, expires_at timestamptz, created_at timestamptz default now(),
  credit text, channel text default 'main', link_url text, ext_msg_id text, thumb_url text, page_only bool not null default false, topics text[] not null default '{}', contributor_id uuid, group_source_intake_public bool not null default false);
create table public.work_log (id uuid primary key default gen_random_uuid(), topic text not null, what_we_did text, status text, from_actor text, to_actor text, dispatch_kind text, dispatch_state text, created_at timestamptz default now());
create function public.fn_research_claim_uid(p text) returns text language sql immutable as 'select md5(p)';
create function public.fn_research_source_uid(p text) returns text language sql immutable as 'select md5(p)';
${LIVE}
create function public.fn_ragil(phrase text) returns integer language sql immutable as $$ select coalesce(sum(public.fn_letter_val(ch)),0)::int from regexp_split_to_table(phrase, '') as ch $$;
create trigger trg_snapshot before update on public.research_objects for each row execute function public.fn_snapshot_research_object_revision();
grant usage on schema auth to service_role; grant select, insert, update on all tables in schema public to service_role;
`;
const WORDS = "לב הוא מילה אחת, ולב = 32.\n\nגם יחידה = 37 עומדת כאן.", FIXED = WORDS.replace("אחת", "יחידה");
const sha = (text) => createHash("sha256").update(text, "utf8").digest("hex");
const q = (v) => (v == null ? "null" : `'${(typeof v === "string" ? v : JSON.stringify(v)).replace(/'/g, "''")}'`);

async function lab(run) {
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect();
    await db.query(FIXTURE); await db.query(APPLY); await db.query("set role service_role");
    const call = async (action, expected, patch, { id = db.id, request = randomUUID() } = {}) => JSON.parse((await db.query(`select public.sys_insight_v1(${q(request)}, ${q(id)}, ${q(action)}, ${q(expected)}, ${q(patch)}::jsonb)`))[0][0]);
    const all = async (sql) => JSON.parse((await db.query(`select coalesce(json_agg(x), '[]') from (${sql}) x`))[0][0]);
    db.id = randomUUID();
    await run({ db, call, all, id: db.id });
  } finally { pg.stop(); }
}
const it = (name, run) => test(name, { skip: !bin }, () => lab(run));
const PUBLISH = { sha256: sha(FIXED), numbers: [32, 37], main: 32, sums: [{ phrase: "לב", value: 32 }, { phrase: "יחידה", value: 37 }] };

it("words, approval, publish: one public record with the same id, and the words as handed over are kept beside it", async ({ call, all, id }) => {
  const draft = await call("draft", null, { words: WORDS });
  assert.equal(draft.stage, "draft");
  assert.equal((await all(`select 1 from public.gallery_images where id = '${id}'`)).length, 0, "a draft is not public");
  const approved = await call("approve", draft.version, { wording: FIXED, sha256: sha(FIXED) });
  assert.equal((await all(`select 1 from public.gallery_images where id = '${id}'`)).length, 0, "an approved wording is not public yet");
  const out = await call("publish", approved.version, { ...PUBLISH, discovered: "2026-12-20", layer: [{ kind: "verse", text: "פסוק לבדיקה", ref: "בראשית א, א" }], ticker: { line: "לב הוא מילה יחידה" } });
  assert.equal(out.stage, "published");
  const [row] = await all(`select * from public.gallery_images where id = '${id}'`);
  assert.deepEqual([row.description, row.image_url, row.retention, row.source, row.published, row.primary_value, row.all_values], [FIXED, null, "text_only", "update", 1, 32, [32, 37]]);
  assert.equal(row.occurred_at, null, "a day that was not given stays empty");
  assert.equal(row.ocr_meta.discovered_at, "2026-12-20");
  assert.deepEqual(row.ocr_meta.insight.layer, [{ kind: "verse", text: "פסוק לבדיקה", ref: "בראשית א, א" }], "the additions stand apart from the words");
  assert.ok(!JSON.stringify(row).includes("מילה אחת"), "the public record does not carry the earlier wording");
  const [kept] = await all(`select * from public.research_objects where id = '${id}'`);
  assert.deepEqual([kept.statement, kept.meta.insight.original, kept.privacy_scope, kept.status, kept.source_ref], [FIXED, WORDS, "private", "approved", `gallery_images:${id}`]);
  assert.ok((await all(`select statement_before from public.research_object_revisions where research_object_id = '${id}'`)).some((one) => one.statement_before === WORDS));
  const [line] = await all("select * from public.channel_updates");
  assert.deepEqual([line.text, line.link_url, line.status, line.topics], ["לב הוא מילה יחידה", "/number/32", "live", ["העת הזאת"]]);
  const hours = (Date.parse(line.expires_at) - Date.now()) / 36e5;
  assert.ok(hours > 47.9 && hours < 48.1, "48 hours unless another window was chosen");
  const log = await all("select * from public.work_log where status = 'INSIGHT_V1' order by created_at");
  assert.equal(log.length, 3);
  for (const one of log) assert.ok(one.to_actor === "ZURIEL" && one.dispatch_kind === null && one.dispatch_state === null && !one.what_we_did.includes("מילה"), "a passive receipt, without the words");
});

it("without corrections and without a ticker the words are published exactly as they were written", async ({ call, all, id }) => {
  const draft = await call("draft", null, { words: WORDS });
  const approved = await call("approve", draft.version, { wording: WORDS, sha256: sha(WORDS) });
  await call("publish", approved.version, { sha256: sha(WORDS), event: "2026-12-22" });
  const [row] = await all(`select * from public.gallery_images where id = '${id}'`);
  assert.deepEqual([row.description, row.occurred_at, row.primary_value], [WORDS, "2026-12-22", null]);
  assert.equal((await all("select 1 from public.channel_updates")).length, 0);
});

it("nothing but the approved wording is published", async ({ call, all, id }) => {
  const draft = await call("draft", null, { words: WORDS });
  await assert.rejects(call("publish", draft.version, { sha256: sha(WORDS) }), /wording_not_approved/);
  await assert.rejects(call("approve", draft.version, { wording: FIXED, sha256: sha(WORDS) }), /wording_mismatch/);
  await assert.rejects(call("approve", randomUUID(), { wording: FIXED, sha256: sha(FIXED) }), /not_owned_or_stale/);
  const first = await call("approve", draft.version, { wording: FIXED, sha256: sha(FIXED) });
  const second = await call("approve", first.version, { wording: WORDS, sha256: sha(WORDS) });
  await assert.rejects(call("publish", first.version, PUBLISH), /not_owned_or_stale/, "a screen that is behind does not publish");
  await assert.rejects(call("publish", second.version, PUBLISH), /wording_mismatch/, "the earlier approval no longer counts");
  assert.equal((await all(`select 1 from public.gallery_images where id = '${id}'`)).length, 0);
  const out = await call("publish", second.version, { sha256: sha(WORDS) });
  await assert.rejects(call("approve", out.version, { wording: FIXED, sha256: sha(FIXED) }), /published_words_are_fixed/);
  await assert.rejects(call("publish", out.version, { sha256: sha(WORDS) }), /wording_not_approved/);
});

it("a number, a sum, a source, a day or a ticker line that does not hold stops the whole publish", async ({ call, all, id }) => {
  const draft = await call("draft", null, { words: WORDS });
  const { version } = await call("approve", draft.version, { wording: FIXED, sha256: sha(FIXED) });
  for (const [patch, error] of [
    [{ numbers: [32, 683] }, /invalid_numbers/], [{ numbers: [3] }, /invalid_numbers/], [{ main: 38 }, /invalid_numbers/],
    [{ sums: [{ phrase: "לב", value: 33 }] }, /sum_not_verified/], [{ sums: [{ phrase: "כבוד", value: 32 }] }, /sum_not_verified/],
    [{ layer: [{ kind: "record", text: "בלי מקור" }] }, /invalid_layer/], [{ layer: [{ kind: "record", text: "x", href: "//evil.example" }] }, /invalid_layer/], [{ layer: [{ kind: "record", text: "x", href: "javascript:1" }] }, /invalid_layer/],
    [{ event: "2099-01-01" }, /invalid_date/], [{ event: "אתמול" }, /invalid_date/], [{ ticker: { line: "שורה שלא נכתבה" } }, /invalid_ticker/], [{ ticker: { line: "לב", hours: 12 } }, /invalid_ticker/], [{ title: "x" }, /invalid_fields/],
  ]) await assert.rejects(call("publish", version, { ...PUBLISH, ...patch }), error, JSON.stringify(patch));
  await assert.rejects(call("draft", null, { words: "  \n " }, { id: randomUUID() }), /invalid_words/);
  assert.equal((await all(`select 1 from public.gallery_images where id = '${id}'`)).length, 0);
  assert.equal((await all("select 1 from public.channel_updates")).length, 0);
});

it("a retry repeats the receipt and writes nothing twice; a withdrawal hides and keeps", async ({ call, all, id }) => {
  const draft = await call("draft", null, { words: WORDS }), request = randomUUID();
  const { version } = await call("approve", draft.version, { wording: FIXED, sha256: sha(FIXED) });
  const patch = { ...PUBLISH, ticker: { line: "לב הוא מילה יחידה", hours: 24 } };
  const out = await call("publish", version, patch, { request }), again = await call("publish", version, patch, { request });
  assert.deepEqual([again.version, again.replayed, out.replayed], [out.version, true, false]);
  await assert.rejects(call("publish", version, PUBLISH, { request }), /request_conflict/);
  await assert.rejects(call("draft", null, { words: WORDS }), /insight_exists/);
  assert.equal((await all("select 1 from public.gallery_images")).length, 2);
  assert.equal((await all("select 1 from public.channel_updates")).length, 1);
  assert.equal((await call("withdraw", out.version, {})).stage, "withdrawn");
  const [row] = await all(`select * from public.gallery_images where id = '${id}'`);
  assert.deepEqual([row.curator_hidden, row.description], [true, FIXED]);
  assert.equal((await all("select status from public.channel_updates"))[0].status, "hidden");
});

it("only the server may call it, a second apply stops, and the rollback keeps what was published", async ({ db, call, all, id }) => {
  const draft = await call("draft", null, { words: WORDS });
  const { version } = await call("approve", draft.version, { wording: WORDS, sha256: sha(WORDS) });
  await call("publish", version, { sha256: sha(WORDS) });
  for (const role of ["anon", "authenticated"]) {
    await db.query(`reset role; set role ${role}`);
    await assert.rejects(call("draft", null, { words: WORDS }, { id: randomUUID() }), /permission denied/);
  }
  await db.query("reset role");
  await assert.rejects(db.query(APPLY), /already applied/);
  await db.query("rollback"); await db.query(ROLLBACK);
  assert.equal((await db.query("select to_regprocedure('public.sys_insight_v1(uuid,uuid,text,uuid,jsonb)')"))[0][0], null);
  assert.equal((await all(`select 1 from public.gallery_images where id = '${id}'`)).length, 1);
});
