import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";
import { contextFromResearchPathSnapshot, resumeHrefFromResearchPath } from "../src/lib/research/researchPathSave2029.js";
import { normalizeResearchPathStep } from "../src/lib/research/researchContext.js";
import { gallerySourceHref2029 } from "../src/lib/research/gallerySourceHref2029.js";

// supabase/proposed/journeys-14a-337 against a REAL throwaway PostgreSQL that holds the repository's own research-path migrations.
// Nothing here touches the project database. Skipped when no local PostgreSQL exists. As root initdb refuses, so:
//   unshare -U --map-user=1000 --map-group=1000 node --test test/journeys-14a-db-337.test.mjs
const file = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
// The order of the packet: the station gate first (it depends on the source tables only), then the journeys that call it; back in the opposite order.
const GATE = "supabase/proposed/journeys-14a-337-station-gate/", PACKET = "supabase/proposed/journeys-14a-337/";
const APPLY = file(`${GATE}01-station-gate.sql`) + "\n" + file(`${PACKET}01-journeys.sql`), ROLLBACK = file(`${PACKET}01-rollback.sql`) + "\n" + file(`${GATE}01-rollback.sql`);
const bin = localPgBin();
const [ANNA, BEN, BOSS] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "99999999-9999-4999-8999-999999999999"];

// Bodies of rd_is_admin and suggest_add are the live ones, letter for letter: the packet checks them before it changes anything.
const FIXTURE = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table public.users(id uuid primary key, role text, display_name text, email text);
insert into public.users values ('${ANNA}','user','חוקרת אחת','anna@example.invalid'),('${BEN}','user','חוקר שני','ben@example.invalid'),('${BOSS}','admin','מנהל','boss@example.invalid');
create table public.site_flags(key text primary key, enabled boolean not null default false, message text, updated_at timestamptz not null default now(), mode text not null default 'all');
create table public.els_records(slug text, title text, visibility text, status text, self_published boolean);
create table public.contributors(slug text, display_name text, active boolean, locked boolean, building boolean, merged_into text, dossier_settings jsonb);
create table public.gematria_methods(method_key text, version integer, active boolean, deterministic boolean);
insert into public.gematria_methods values('רגיל', 1, true, true);
create function public.fn_method_value(p_method_key text, p_phrase text) returns bigint language sql immutable as $$ select null::bigint $$;
create table public.community_account_standing_v1(user_id uuid primary key, state text, suspended_until timestamptz);
create table public.system_suggestions(id bigserial primary key, created_at timestamptz default now(), category text, detector text, title text, reason text, observed jsonb,
  confidence smallint, sample_size int, estimated_impact text, status text not null default 'pending', decided_at timestamptz, decision_note text, dedupe_key text);
CREATE OR REPLACE FUNCTION public.rd_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin');
$function$;
CREATE OR REPLACE FUNCTION public.suggest_add(p_category text, p_detector text, p_title text, p_reason text, p_observed jsonb, p_confidence integer, p_sample integer, p_impact text, p_dedupe text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint;
begin
  if exists (select 1 from system_suggestions
             where dedupe_key = p_dedupe and (status in ('pending','later')
                or (status='rejected' and decided_at > now() - interval '30 days'))) then
    -- כבר קיים ממתין / נדחה לאחרונה → רק רענן נתונים אם ממתין
    update system_suggestions set observed = p_observed, confidence = p_confidence, sample_size = p_sample, estimated_impact = p_impact
      where dedupe_key = p_dedupe and status in ('pending','later');
    return null;
  end if;
  insert into system_suggestions (category, detector, title, reason, observed, confidence, sample_size, estimated_impact, dedupe_key)
  values (p_category, p_detector, p_title, p_reason, p_observed, greatest(0,least(100,p_confidence)), p_sample, p_impact, p_dedupe)
  returning id into v_id;
  return v_id;
end; $function$;`;
const MIGRATIONS = ["20260907142000_research_path_foundation_v1", "20260913160507_g2_bedrock_research_path_outcome_envelope_v1", "20260922205800_g3_research_path_resumability_runtime_v1"]
  .map(n => file(`supabase/migrations/${n}.sql`)).join("\n");
// The research-path part of the live erasure_my_account_prepare_v2, as it stands in the repository.
const erasureSource = file("supabase/migrations/20260929225411_g3_h2_legacy_subscription_export_erasure_coverage_v1.sql");
const ERASE = uid => {
  const from = erasureSource.indexOf("  update public.research_path_revisions r"), to = erasureSource.indexOf("get diagnostics v_paths", from);
  assert.ok(from > 0 && to > from);
  return erasureSource.slice(from, to).replace(/get diagnostics[^;]*;/g, "").replaceAll("v_uid", `'${uid}'::uuid`);
};

const lit = v => v == null ? "null" : typeof v === "object" ? `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb` : typeof v === "string" ? `'${v.replaceAll("'", "''")}'` : String(v);
const number = (n, extra = {}) => ({ entity_type: "number", entity_ref: String(n), label_key: `מספר ${n}`, href: `/number/${n}`, station_key: `n-${n}`, ...extra });

async function lab(run, { apply = APPLY, open = true } = {}) {
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect();
    await db.query(FIXTURE); await db.query(MIGRATIONS);
    if (apply) await db.query(apply);
    if (apply && open) await db.query("update public.site_flags set enabled=false where key='lock_journeys'");
    // One call as one person, with the real role switch: a missing grant fails here exactly as it would through the API.
    const as = (uid, conn = db) => async (name, args = {}) => {
      await conn.query(`begin; set local role ${uid === "service" ? "service_role" : uid ? "authenticated" : "anon"}; set local request.jwt.claim.sub='${uid && uid !== "service" ? uid : ""}'`);
      try {
        const rows = await conn.query(`select public.fn_research_path_${name}_v1(${Object.entries(args).map(([k, v]) => `p_${k} => ${lit(v)}`).join(", ")})`);
        await conn.query("commit"); return JSON.parse(rows[0][0]);
      } catch (error) { await conn.query("rollback"); throw error; }
    };
    const start = async (who, steps = [number(1), number(2), number(3)], extra = {}) => (await who("append", { steps, identity_metadata: { root_type: "number", root_ref: "1", root_label: "מספר 1" }, ...extra })).path_id;
    await run({ pg, db, as, anna: as(ANNA), ben: as(BEN), boss: as(BOSS), guest: as(null), start });
  } finally { pg.stop(); }
}
const it = (name, run, options) => test(name, { skip: !bin }, () => lab(run, options));
const code = expected => error => error.code === expected;

it("edit: reorder, change and remove make a new revision; keys stay; conflict, replay and key rules", async ({ pg, db, as, anna, ben, boss, start }) => {
  const path_id = await start(anna, [number(1), number(2), number(3), { entity_type: "phrase", entity_ref: "אור", label_key: "אור" }]);
  const [one, two, three, old] = (await anna("resume", { path_id })).steps;
  assert.equal(old.station_key, undefined);
  const edited = { path_id, steps: [three, { ...one, label_key: "ההתחלה" }, old], expected_revision_no: 1, save_key: "edit-1" };
  const saved = await anna("save_revision", edited);
  assert.equal(saved.revision_no, 2);
  assert.deepEqual(saved.steps.map(s => s.station_key).slice(0, 2), ["n-3", "n-1"]);
  assert.deepEqual(saved.steps.map(s => s.step_index), [0, 1, 2]);
  assert.match(saved.steps[2].station_key, /^st-[0-9a-f]{32}$/, "a station that never had a key gets one now");
  assert.equal(normalizeResearchPathStep(saved.steps[2]).station_key, saved.steps[2].station_key, "and the site keeps it as it is");

  assert.deepEqual({ ...(await anna("save_revision", edited)), idempotent_replay: false }, saved, "a retry with the same key is the same revision");
  const conflict = await anna("save_revision", { ...edited, save_key: "edit-2" });
  assert.deepEqual([conflict.ok, conflict.error, conflict.current_revision_no], [false, "revision_conflict", 2]);
  await assert.rejects(anna("save_revision", { path_id, steps: [one], expected_revision_no: null }), code("22023"));
  const race = await Promise.all([1, 2].map(async n => as(ANNA, await pg.connect())("save_revision", { path_id, steps: [one, two], expected_revision_no: 2, save_key: `race-${n}` })));
  assert.deepEqual(race.map(r => r.ok).sort(), [false, true], "two devices: exactly one wins");

  const again = steps => anna("save_revision", { path_id, steps, expected_revision_no: 3 });
  assert.equal((await again([one, one])).error, "station_key_duplicate");
  assert.equal((await again([{ ...number(9), station_key: "n-3" }])).error, "station_key_reused", "a removed station's key never moves to another entity");
  assert.equal((await again([{ ...one, station_key: "777" }])).error, "station_key_invalid");
  await assert.rejects(again([]), code("22023"));
  await assert.rejects(again(Array.from({ length: 501 }, (_, i) => ({ ...number(i + 10) }))), code("22023"));

  // The site can open what was saved, also when the editor sent no representation.
  const context = contextFromResearchPathSnapshot(await anna("resume", { path_id }));
  assert.equal(context.subject.id, "2"); assert.equal(context.journey.root.id, "1");
  assert.equal(resumeHrefFromResearchPath(await anna("resume", { path_id })), "/number/2");

  for (const other of [ben, boss]) assert.equal((await other("save_revision", { path_id, steps: [one], expected_revision_no: 3 })).error, "not_found", "not even an administrator edits a member's journey");
  assert.equal((await db.query(`select count(*) from public.research_path_revisions where path_id='${path_id}'`))[0][0], "3");
  assert.equal((await anna("append", { path_id, steps: [number(4)], expected_revision_no: 3 })).revision_no, 4, "the existing writer continues after an edit");
});

it("my journeys, revisions and restore: only mine, paged, and nothing is lost", async ({ anna, ben, boss, guest, start }) => {
  const first = await start(anna), second = await start(anna, [number(5), number(6)]);
  await anna("save_revision", { path_id: first, steps: [number(3)], expected_revision_no: 1 });
  const list = await anna("list");
  assert.equal(list.total, 2); assert.deepEqual(list.items.map(i => i.path_id), [first, second]);
  assert.deepEqual([list.items[0].revision_no, list.items[0].station_count, list.items[0].state, list.items[0].slug], [2, 1, "private", null]);
  assert.deepEqual((await anna("list", { limit: 1, offset: 1 })).items.map(i => i.path_id), [second]);
  assert.equal((await ben("list")).total, 0); assert.equal((await boss("list")).total, 0);

  const back = await anna("restore", { path_id: first, revision_no: 1, expected_revision_no: 2, save_key: "back" });
  assert.deepEqual([back.revision_no, back.steps.map(s => s.station_key)], [3, ["n-1", "n-2", "n-3"]]);
  assert.equal((await anna("restore", { path_id: first, revision_no: 1, expected_revision_no: 2, save_key: "back" })).idempotent_replay, true);
  assert.equal((await anna("restore", { path_id: first, revision_no: 1, expected_revision_no: 2 })).error, "revision_conflict");
  assert.equal((await anna("restore", { path_id: first, revision_no: 9, expected_revision_no: 3 })).error, "not_found");
  const revisions = (await anna("revisions", { path_id: first })).items;
  assert.deepEqual(revisions.map(r => [r.revision_no, r.station_count, r.restored_from_revision_no]), [[3, 3, 1], [2, 1, null], [1, 3, null]]);
  assert.deepEqual((await anna("revisions", { path_id: first, before_revision_no: 3, limit: 1 })).items.map(r => r.revision_no), [2]);
  assert.equal((await anna("revisions", { path_id: first, revision_no: 2 })).items[0].steps[0].entity_ref, "3");
  for (const who of [ben, boss]) {
    assert.equal((await who("revisions", { path_id: first })).error, "not_found");
    assert.equal((await who("restore", { path_id: first, revision_no: 1, expected_revision_no: 3 })).error, "not_found");
    assert.equal((await who("publish", { path_id: first, revision_no: 1, title: "לא שלי" })).error, "not_found");
    assert.equal((await who("hide", { path_id: first })).error, "not_found");
  }
  for (const [name, args] of [["list", {}], ["revisions", { path_id: first }], ["save_revision", { path_id: first, steps: [number(1)], expected_revision_no: 3 }],
    ["restore", { path_id: first, revision_no: 1, expected_revision_no: 3 }], ["publish", { path_id: first, revision_no: 1, title: "אורח" }], ["hide", { path_id: first }],
    ["moderate", { slug: "x", action: "approve" }], ["fork_public", { slug: "x" }]]) await assert.rejects(guest(name, args), code("42501"), `guest: ${name}`);
});

it("publish: preview, private parts stay out, fixed address, later edits stay private, hide", async ({ db, anna, ben, guest, start }) => {
  const secret = "הערה פרטית שלי";
  const steps = [number(1, { reason: secret, note: secret, surface: "number", lens: "מה שחשבתי", context: { dimensions: { memo: secret } }, selection: { expression: "אור", method: "רגיל", findingId: "private-ref" } }),
    { entity_type: "post", entity_ref: "77", label_key: "פוסט", href: "/post/abc?unit=u1#u1", station_key: "p-77", transition: "source" },
    number(3, { href: "/2029/me/research?x=1" })];
  const path_id = await start(anna, steps, { representation: { context: { dimensions: { memo: secret } } } });
  const publish = (extra = {}) => anna("publish", { path_id, revision_no: 1, title: "  דרך   האור ", summary: "תקציר", ...extra });
  const preview = await publish({ preview: true });
  assert.equal(preview.slug, undefined ?? null);
  assert.equal((await anna("list")).items[0].state, "private", "a preview writes nothing");
  assert.equal((await publish({ title: " " })).error, "title_invalid");
  assert.equal((await publish({ summary: "א".repeat(601) })).error, "summary_too_long");

  const done = await publish();
  assert.deepEqual([done.slug, done.library], ["דרך-האור", "none"]);
  assert.equal((await publish()).unchanged, true);
  const page = await guest("public", { slug: done.slug });
  assert.deepEqual(page.stations, preview.stations, "the public page is exactly the preview");
  assert.deepEqual(page.stations[0], { step_index: 0, station_key: "n-1", entity_type: "number", entity_ref: "1", label_key: "מספר 1", href: "/number/1", selection: { expression: "אור", method: "רגיל" } });
  assert.equal(page.stations[1].href, "/post/abc?unit=u1#u1"); assert.equal(page.stations[2].href, undefined, "a personal address is not public");
  assert.deepEqual([page.title, page.author_name, page.in_library], ["דרך האור", null, false]);
  for (const hidden of [secret, "מה שחשבתי", "private-ref", ANNA, path_id, "example.invalid", "revision", "חוקרת"]) assert.ok(!JSON.stringify(page).includes(hidden), hidden);

  // An edit does not reach the public until it is published; then the address and the station keys are the same.
  await anna("save_revision", { path_id, steps: [number(3), number(1)], expected_revision_no: 1 });
  assert.equal((await guest("public", { slug: done.slug })).stations.length, 3);
  assert.deepEqual((({ revision_no, published_revision_no, state }) => [revision_no, published_revision_no, state])((await anna("list")).items[0]), [2, 1, "address"]);
  const second = await anna("publish", { path_id, revision_no: 2, title: "שם אחר לגמרי", show_name: true });
  assert.equal(second.slug, done.slug, "a new name keeps the address");
  const newer = await guest("public", { slug: done.slug });
  assert.deepEqual([newer.title, newer.author_name, newer.stations.map(s => s.station_key)], ["שם אחר לגמרי", "חוקרת אחת", ["n-3", "n-1"]]);
  assert.equal((await db.query("select count(*) from public.research_path_revisions where access_scope='public'"))[0][0], "1", "one public revision per journey");

  const replaced = JSON.parse((await db.query(`select provenance->'was_public' from public.research_path_revisions where path_id='${path_id}' and revision_no=1`))[0][0]);
  assert.deepEqual([replaced.publication.title, Boolean(replaced.published_at)], ["דרך האור", true], "the closed row remembers what was public");
  assert.ok(!JSON.stringify([await anna("revisions", { path_id }), newer]).includes("was_public"), "and no reader returns it");

  const other = await start(ben); // the same title in another journey gets its own address
  assert.equal((await ben("publish", { path_id: other, revision_no: 1, title: "דרך האור" })).slug, "דרך-האור-2");
  assert.equal((await ben("publish", { path_id: await start(ben), revision_no: 1, title: "New" })).slug, "journey-new");

  assert.equal((await anna("hide", { path_id })).state, "private");
  assert.deepEqual(await guest("public", { slug: done.slug }), { ok: false, error: "not_found" });
  assert.equal((await anna("hide", { path_id })).ok, true);
  assert.equal((await anna("revisions", { path_id })).items.length, 2, "hiding deletes nothing");
  assert.equal((await anna("publish", { path_id, revision_no: 1, title: "שוב" })).slug, done.slug);
});

it("the life journey is never published: refused at the door, in history, by the table and by the reader", async ({ db, anna, guest, start }) => {
  const attempts = [
    number(2, { href: "/2029/journey" }), number(2, { href: "/journey?focus=hints" }), number(2, { href: "/journey-beta" }), number(2, { href: "/מסע" }),
    number(2, { context: { dimensions: { lifeJourneyPersonRef: "abc:self" } } }), number(2, { surface: "life_journey_2029" }),
    number(2, { context: { dimensions: { journey2029Kind: "person_life" } } }), number(2, { selection: { findingId: "life-journey-finding:abc" } }),
  ];
  for (const bad of attempts) {
    const path_id = await start(anna, [number(1), bad, number(3)]);
    const refused = await anna("publish", { path_id, revision_no: 1, title: "ניסיון" });
    assert.deepEqual([refused.ok, refused.error], [false, "life_journey_private"], JSON.stringify(bad));
    assert.equal((await anna("publish", { path_id, revision_no: 1, title: "ניסיון", preview: true })).error, "life_journey_private");
    // An edit that drops the trace (the same number, without its context) does not launder it.
    await anna("save_revision", { path_id, steps: [number(1), number(2), number(3)], expected_revision_no: 1 });
    assert.equal((await anna("publish", { path_id, revision_no: 2, title: "ניסיון" })).error, "life_journey_private");
  }
  assert.equal((await anna("list")).items.length, attempts.length, "they stay in the owner's own list");
  const rooted = await start(anna, undefined, { identity_metadata: { root_type: "person", root_ref: "life_journey:self" } });
  assert.equal((await anna("publish", { path_id: rooted, revision_no: 1, title: "שורש" })).error, "life_journey_private");
  const place = await start(anna, undefined, { representation: { href: "/2029/journey" } });
  assert.equal((await anna("publish", { path_id: place, revision_no: 1, title: "מקום" })).error, "life_journey_private");

  // The public library and a post about journeys are not the life journey.
  const fine = await start(anna, [number(1), { entity_type: "post", entity_ref: "8", label_key: "מסעות", href: "/post/journeys-and-numbers", station_key: "p" }]);
  assert.equal((await anna("publish", { path_id: fine, revision_no: 1, title: "מסע החיים של מספר" })).ok, true, "a title alone is only words");

  // The public kinds of the site: a gallery image, a video, an event in time and a place in the world, each with its own address.
  const kinds = [["image", "/gallery"], ["video", "/video/v1"], ["event", "/timeline"], ["world", "/world"]];
  const seen = await anna("publish", { path_id: await start(anna, kinds.map(([t, href], i) => ({ entity_type: t, entity_ref: `r${i}`, label_key: t, href, station_key: `k-${t}` }))), revision_no: 1, title: "תמונות וזמן" });
  assert.deepEqual((await guest("public", { slug: seen.slug })).stations.map(s => [s.entity_type, s.href]), kinds);

  // Other private things: a person, a name, a private cipher, an unknown type; and what is not yet a journey.
  for (const [steps, error, index] of [
    ...["name", "els", "note", "home"].map(t => [[number(1), { ...number(2), entity_type: t }], "station_type_not_public", 1]),
    [[number(1), { ...number(2), entity_type: "person" }], "pending_gate", 1],
    [[number(1)], "too_few_stations"], [[number(1), { ...number(2), station_key: undefined }], "station_key_missing", 1],
    [[number(1), number(1)], "station_key_duplicate", 1], [Array.from({ length: 2 }, () => ({ ...number(2), entity_ref: 5 })), "station_ref_invalid", 0]]) {
    const r = await anna("publish", { path_id: await start(anna, steps), revision_no: 1, title: "ניסיון" });
    assert.deepEqual([r.ok, r.error, r.station_index], [false, error, index]);
  }

  // Whoever writes the row directly meets the table check; the reader checks again even if the check were gone.
  const row = `where path_id='${rooted}'`;
  await db.query(`update public.research_paths set public_slug='raw' where id='${rooted}'`);
  const raw = steps => db.query(`update public.research_path_revisions set steps=${lit(steps)}, access_scope='public', published_at=now(), governance_status='approved', representation='{"publication":{"title":"x"}}' ${row}`);
  const life = [{ ...number(1), step_index: 0 }, { ...attempts[4], step_index: 1 }];
  await assert.rejects(raw(life), code("23514"));
  await db.query("alter table public.research_path_revisions drop constraint research_path_revisions_public_ck");
  await raw(life);
  assert.equal((await guest("public", { slug: "raw" })).error, "not_found");
  assert.ok(!JSON.stringify(await guest("library")).includes("lifeJourney"));
});

it("library: only approved journeys, sorted, paged, searched, and by entity; the queue, decline, hold and release", async ({ db, anna, ben, boss, guest, start }) => {
  const make = async (who, n, title, extra = {}) => {
    const path_id = await start(who, [number(1), number(n), { ...number(n), entity_type: "phrase", entity_ref: "אור", station_key: `w-${n}` }]);
    return { path_id, ...(await who("publish", { path_id, revision_no: 1, title, library: true, ...extra })) };
  };
  const a = await make(anna, 10, "אלף"), b = await make(ben, 20, "בית"), c = await make(anna, 30, "גימל", { library: false });
  assert.deepEqual([a.library, c.library], ["requested", "none"]);
  assert.equal((await guest("library")).total, 0, "asking is not being approved");
  assert.equal((await guest("public", { slug: a.slug })).in_library, false, "its own address already opens");
  const open = () => db.query("select observed->>'revision_id', observed->>'slug' from public.system_suggestions where detector='journey_library_request' and status='pending' order by id");
  const requests = await open();
  assert.deepEqual(requests.map(r => r[1]), [a.slug, b.slug]);
  assert.ok(!JSON.stringify(await db.query("select observed, title, reason from public.system_suggestions")).includes(ANNA));

  for (const member of [anna, ben]) await assert.rejects(member("moderate", { slug: a.slug, action: "approve", revision_id: requests[0][0] }), code("42501"), "nobody approves himself");
  assert.equal((await boss("moderate", { slug: a.slug, action: "approve", revision_id: requests[1][0] })).error, "revision_changed", "only the revision that was read");
  for (const [i, j] of [a, b].entries()) assert.equal((await boss("moderate", { slug: j.slug, action: "approve", revision_id: requests[i][0] })).ok, true);
  assert.equal((await open()).length, 0);
  assert.equal((await anna("list")).items.find(i => i.slug === a.slug).state, "library");
  const mine = await start(boss, [number(1), number(40)]);
  assert.equal((await boss("publish", { path_id: mine, revision_no: 1, title: "דלת", library: true })).library, "approved", "an administrator's own journey");
  await db.query(`update public.research_path_revisions set published_at = now() - make_interval(hours => case representation#>>'{publication,title}' when 'אלף' then 1 when 'בית' then 3 else 2 end) where access_scope='public'`);

  const titles = async args => (await guest("library", args)).items.map(i => i.title);
  assert.deepEqual(await titles(), ["אלף", "דלת", "בית"]);
  assert.deepEqual(await titles({ sort: "old" }), ["בית", "דלת", "אלף"]);
  assert.deepEqual(await titles({ sort: "title" }), ["אלף", "בית", "דלת"]);
  const page = await guest("library", { sort: "title", limit: 2, offset: 2 });
  assert.deepEqual([page.total, page.items.map(i => i.title), page.limit], [3, ["דלת"], 2]);
  assert.equal((await guest("library", { limit: 100000 })).limit, 50);
  assert.deepEqual(await titles({ query: "בי" }), ["בית"]); assert.deepEqual(await titles({ query: "%" }), []);
  await assert.rejects(guest("library", { sort: "id; drop" }), code("22023"));
  const through = await guest("library", { entity_type: "number", entity_ref: "20" });
  assert.deepEqual(through.items.map(i => [i.slug, i.station_key, i.station_count]), [[b.slug, "n-20", 3]]);
  assert.equal((await guest("library", { entity_type: "phrase", entity_ref: "אור", limit: 1 })).total, 2);
  assert.equal((await guest("library", { entity_type: "number", entity_ref: "30" })).total, 0, "an unapproved journey is not offered next to its number");
  await assert.rejects(guest("library", { entity_type: "number" }), code("22023"));
  for (const id of [ANNA, BEN, BOSS, a.path_id, "חוקר", "@"]) assert.ok(!JSON.stringify(await guest("library")).includes(id));

  // Approval belongs to the revision that was read: changed content waits again.
  await anna("save_revision", { path_id: a.path_id, steps: [number(1), number(11)], expected_revision_no: 1 });
  assert.equal((await titles()).includes("אלף"), true);
  await anna("publish", { path_id: a.path_id, revision_no: 2, title: "אלף", library: true });
  assert.equal((await titles()).includes("אלף"), false);
  assert.equal((await anna("list")).items.find(i => i.slug === a.slug).state, "library_requested");
  assert.equal((await boss("moderate", { slug: a.slug, action: "decline", revision_id: (await open())[0][0] })).ok, true);
  assert.equal((await guest("public", { slug: a.slug })).in_library, false); assert.equal((await open()).length, 0);

  assert.equal((await boss("moderate", { slug: b.slug, action: "withhold" })).ok, true);
  assert.equal((await guest("public", { slug: b.slug })).error, "not_found"); assert.equal((await titles()).includes("בית"), false);
  assert.equal((await ben("publish", { path_id: b.path_id, revision_no: 1, title: "בית" })).error, "withheld");
  assert.equal((await ben("list")).items[0].state, "withheld"); assert.equal((await ben("resume", { path_id: b.path_id })).ok, true, "it stays the member's own");
  await boss("moderate", { slug: b.slug, action: "release" });
  assert.equal((await guest("public", { slug: b.slug })).error, "not_found", "released is not republished");
  assert.equal((await ben("publish", { path_id: b.path_id, revision_no: 1, title: "בית" })).ok, true);
  await db.query(`insert into public.community_account_standing_v1 values ('${BEN}','suspended',now()+interval '1 day')`);
  assert.equal((await ben("publish", { path_id: b.path_id, revision_no: 1, title: "אחר" })).error, "account_suspended");
  assert.equal((await ben("hide", { path_id: b.path_id })).ok, true, "hiding is always possible");
});

it("fork: a private copy of the public part, up to a station; nothing of the source leaks or moves", async ({ anna, ben, guest, start }) => {
  const path_id = await start(anna, [number(1, { reason: "סוד" }), number(2), number(3)]);
  assert.equal((await ben("fork_public", { slug: "דרך" })).error, "not_found");
  await assert.rejects(ben("fork", { parent_path_id: path_id, parent_revision_id: (await anna("resume", { path_id })).revision_id, branch_point_step_index: 0 }), code("P0002"), "the existing branch stays for my own journeys");
  const { slug } = await anna("publish", { path_id, revision_no: 1, title: "דרך" });
  await anna("save_revision", { path_id, steps: [number(1), number(99)], expected_revision_no: 1 });
  const copy = await ben("fork_public", { slug, station_key: "n-2", fork_key: "k" });
  assert.deepEqual([copy.ok, copy.revision_no, copy.access_scope, copy.branch_point_step_index, copy.steps.map(s => s.station_key)], [true, 1, "private", 1, ["n-1", "n-2"]]);
  for (const hidden of ["סוד", "99", ANNA]) assert.ok(!JSON.stringify(copy.steps).includes(hidden));
  assert.equal(contextFromResearchPathSnapshot(copy).subject.id, "2");
  const retry = await ben("fork_public", { slug, station_key: "n-2", fork_key: "k" });
  assert.deepEqual([retry.path_id, retry.idempotent_replay], [copy.path_id, true]);
  assert.equal((await ben("fork_public", { slug })).steps.length, 3);
  assert.equal((await ben("fork_public", { slug, station_key: "missing" })).error, "station_not_found");
  assert.equal((await ben("list")).items[0].forked_from, slug);
  assert.equal((await ben("append", { path_id: copy.path_id, steps: [number(5)], expected_revision_no: 1 })).revision_no, 2, "the copy is an ordinary journey");
  const mine = await ben("publish", { path_id: copy.path_id, revision_no: 2, title: "המשך" });
  assert.deepEqual((await guest("public", { slug: mine.slug })).forked_from, { slug, title: "דרך" });
  await anna("hide", { path_id });
  assert.equal((await guest("public", { slug: mine.slug })).forked_from, null, "a hidden source is not named");
  assert.equal((await ben("fork_public", { slug })).error, "not_found");
  assert.equal((await anna("resume", { path_id })).steps.length, 2, "the source is untouched");
});

it("what a reader gets beyond the stations: the journey's style, a public note, the exact picture; and not one private word", async ({ anna, ben, boss, guest, start, db }) => {
  const image = "0a1b2c3d-4e5f-4a6b-8c7d-0123456789ab", exact = gallerySourceHref2029(81, image), secret = "הסיבה הפרטית שלי";
  const picture = (href, n) => ({ entity_type: "image", entity_ref: image, label_key: "תמונה", href, station_key: `pic-${n}` });
  const hrefs = [exact, gallerySourceHref2029(81), "/number/5", `/world?view=gallery&gallery=81&image=${image}#gallery-source-${image.replace("0a", "ff")}`, `${exact}&back=/2029/me`,
    `/world?view=gallery&gallery=81&image=${image}&member=1`, `/world?view=lab&gallery=81&image=${image}`, "/world?view=gallery&gallery=81&image=x", `//evil.example${exact}`,
    "/book/ahavat-torah/part-2#p12-abc_1", "/book/ahavat-torah/part-2#p12-<b>", "/book/ahavat-torah/part-2?x=1#p12", "/book/other/part-2#p12"];
  const steps = [number(1, { reason: secret, public_note: "  כאן מתחילים.\n\tהמספר\u202E הזה  חוזר " }), number(2, { public_note: "   " }), number(3, { public_note: null, reason: secret }),
    ...hrefs.map(picture)];
  const journey = (kind, house) => ({ representation: { schema: "research-context-v1", journey: { kind, house } } });
  const path_id = await start(anna, steps, journey("research", "sapphire"));
  const publish = (extra = {}) => anna("publish", { path_id, revision_no: 1, title: "דרך התמונה", library: true, ...extra });
  const preview = await publish({ preview: true });
  const { slug } = await publish();
  const page = await guest("public", { slug });
  assert.deepEqual([page.house, preview.house, page.stations], ["sapphire", "sapphire", preview.stations]);
  assert.deepEqual(page.stations.slice(0, 3).map(s => s.public_note), ["כאן מתחילים. המספר הזה חוזר", undefined, undefined], "the note as one clean line; an empty one is no note");
  assert.deepEqual(page.stations.slice(3).map(s => s.href), [exact, gallerySourceHref2029(81), "/number/5", "/world", "/world", "/world", "/world", "/world", undefined,
    "/book/ahavat-torah/part-2#p12-abc_1", "/book/ahavat-torah/part-2", "/book/ahavat-torah/part-2", "/book/other/part-2"], "the site's own address of one picture or one book passage, and nothing added to it");
  assert.ok(!JSON.stringify([page, preview]).includes(secret), "the private reason never stands in for a public note");
  await boss("moderate", { slug, action: "approve", revision_id: (await db.query("select observed->>'revision_id' from public.system_suggestions"))[0][0] });
  const [item] = (await guest("library")).items;
  assert.deepEqual([item.house, item.first.public_note], ["sapphire", page.stations[0].public_note]);

  // A copy takes the style, not the first writer's words.
  const copy = await ben("fork_public", { slug });
  assert.deepEqual([copy.representation.journey, copy.steps.length], [{ kind: "research", house: "sapphire" }, steps.length]);
  assert.ok(!JSON.stringify(copy).includes("public_note")); assert.equal(contextFromResearchPathSnapshot(copy).subject.id, image);

  for (const public_note of ["א".repeat(601), { html: "x" }, 5]) {
    const refused = await anna("publish", { path_id: await start(anna, [number(1), number(2, { public_note })]), revision_no: 1, title: "הערה" });
    assert.deepEqual([refused.error, refused.station_index], ["station_note_invalid", 1]);
  }
  const plain = await start(anna, undefined, journey("research", "<b>"));
  assert.equal((await guest("public", { slug: (await anna("publish", { path_id: plain, revision_no: 1, title: "בלי סגנון" })).slug })).house, null, "a style is a token or nothing");

  // After the account is erased, the approved journey keeps its public part: style and notes included, no private word.
  await db.query(ERASE(ANNA));
  assert.deepEqual((({ house, stations }) => ({ house, stations }))(await guest("public", { slug })), { house: "sapphire", stations: page.stations });
  assert.ok(!JSON.stringify(await db.query("select steps, representation from public.research_path_revisions where access_scope='public'")).includes(secret));
});

const personal = { representation: { journey: { kind: "personal", house: "night" } } };
it("a journey marked personal is not published, also after another page of the site added a station to it", async ({ anna, guest, start }) => {
  const path_id = await start(anna, undefined, personal);
  const publish = (revision_no, extra = {}) => anna("publish", { path_id, revision_no, title: "שלי", ...extra });
  for (const extra of [{}, { preview: true }]) assert.equal((await publish(1, extra)).error, "personal_journey");
  await anna("append", { path_id, steps: [number(4)], expected_revision_no: 1, representation: { schema: "research-context-v1", href: "/number/4" } });
  await anna("save_revision", { path_id, steps: [number(4), number(1)], expected_revision_no: 2 });
  assert.deepEqual((({ kind, house, revision_no }) => [kind, house, revision_no])((await anna("list")).items[0]), ["personal", "night", 3]);
  for (const n of [2, 3]) assert.equal((await publish(n)).error, "personal_journey");
  await anna("save_revision", { path_id, steps: [number(4), number(1)], expected_revision_no: 3, representation: { journey: { kind: "research" } } });
  const done = await publish(4);
  assert.equal(done.ok, true, "its owner turned it into a research journey"); assert.equal((await guest("public", { slug: done.slug })).house, "night");
  assert.equal((await publish(3)).error, "personal_journey", "an earlier personal revision stays personal");
});

it("locked at birth, closed tables, exact grants", async ({ db, anna, boss, guest, as, start }) => {
  const path_id = await start(anna);
  assert.equal((await anna("publish", { path_id, revision_no: 1, title: "דרך" })).error, "publishing_locked");
  assert.equal((await anna("save_revision", { path_id, steps: [number(1), number(2)], expected_revision_no: 1 })).ok, true, "private work does not wait for the library");
  const own = await start(boss);
  const { slug } = await boss("publish", { path_id: own, revision_no: 1, title: "בדיקה", library: true });
  assert.equal((await boss("public", { slug })).ok, true);
  for (const who of [guest, anna, as("service")]) { assert.equal((await who("public", { slug })).error, "not_found"); assert.equal((await who("library")).total, 0); }
  await db.query("update public.site_flags set enabled=false where key='lock_journeys'");
  assert.equal((await as("service")("library")).total, 1);
  await db.query("delete from public.site_flags"); assert.equal((await guest("library")).total, 0, "a missing flag is closed");

  for (const role of ["anon", "authenticated"]) for (const table of ["research_paths", "research_path_revisions"])
    await assert.rejects(db.query(`begin; set local role ${role}; select * from public.${table}`), code("42501")).finally(() => db.query("rollback"));
  const grants = await db.query(`select replace(replace(proname,'fn_research_path_',''),'_v1',''), concat_ws(',', case when has_function_privilege('anon',oid,'execute') then 'anon' end,
    case when has_function_privilege('authenticated',oid,'execute') then 'auth' end, case when has_function_privilege('service_role',oid,'execute') then 'service' end), prosecdef, proconfig is not null
    from pg_proc where proname like 'fn_research_path_%' order by 1`);
  const doors = Object.fromEntries(grants.map(([n, g]) => [n, g]));
  assert.deepEqual(doors, { append: "auth,service", fork: "auth,service", resume: "auth,service", steps_valid: "service",
    fork_public: "auth", hide: "auth", list: "auth", moderate: "auth", publish: "auth", restore: "auth", revisions: "auth", save_revision: "auth",
    library: "anon,auth,service", public: "anon,auth,service", life_trace: "service", publishable: "service",
    public_gate_steps: "service", station_gate: "service", station_gate_one: "service", station_gate_open: "service",
    owner_detached: "", look: "", place: "", public_open: "", public_steps: "", resolve_request: "", reused_key: "", unpublish: "", write: "" });
  for (const [n, g, definer, path] of grants) { assert.equal(path, "t", `${n}: fixed search_path`); if (g.includes("auth")) assert.equal(definer, "t", n); }
}, { open: false });

it("account erasure: private and unapproved journeys go, an approved one keeps only its public part", async ({ db, anna, boss, guest, start }) => {
  const paths = [];
  for (const [title, library] of [["פרטי", false], ["בכתובת", false], ["מאושר", true]]) {
    const path_id = await start(anna, [number(1, { reason: "סוד" }), number(2)]); paths.push(path_id);
    if (title !== "פרטי") await anna("publish", { path_id, revision_no: 1, title, library, show_name: true });
  }
  const revision_id = (await db.query("select observed->>'revision_id' from public.system_suggestions"))[0][0];
  await boss("moderate", { slug: "מאושר", action: "approve", revision_id });
  await db.query(ERASE(ANNA));
  assert.deepEqual(await db.query("select access_scope, steps::text, representation::text, p.public_slug is null from public.research_path_revisions r join public.research_paths p on p.id=r.path_id where access_scope='private'"),
    [["private", "[]", "{}", "t"], ["private", "[]", "{}", "t"]]);
  const kept = await guest("public", { slug: "מאושר" });
  assert.deepEqual([kept.ok, kept.author_name, kept.stations.length], [true, null, 2]);
  assert.ok(!JSON.stringify(await db.query("select to_jsonb(r), to_jsonb(p) from public.research_path_revisions r join public.research_paths p on p.id=r.path_id")).includes("סוד"));
  assert.equal((await guest("public", { slug: "בכתובת" })).error, "not_found");
});

it("apply refuses drift and a second run; rollback closes everything, keeps every journey, and apply again finds the same address", async ({ db, anna, guest, start }) => {
  const tables = () => db.query("select id, path_id, revision_no, steps from public.research_path_revisions order by id");
  const shape = () => db.query(`select 'c', attrelid::regclass::text, attname from pg_attribute where attrelid in ('public.research_paths'::regclass,'public.research_path_revisions'::regclass) and attnum>0 and not attisdropped
    union all select 'k', conname, pg_get_constraintdef(oid) from pg_constraint where conrelid in ('public.research_paths'::regclass,'public.research_path_revisions'::regclass)
    union all select 'i', indexname, indexdef from pg_indexes where tablename like 'research_path%' union all select 't', tgname, '' from pg_trigger where not tgisinternal
    union all select 'f', oid::regprocedure::text, md5(prosrc)||proacl::text from pg_proc where proname like 'fn_research_path_%' union all select 's', key, '' from public.site_flags order by 1,2,3`);
  const before = await shape();
  const refused = async (sql, pattern) => { await assert.rejects(db.query(sql), pattern); await db.query("rollback"); };
  await refused(ROLLBACK, /not applied/);
  await db.query("alter function public.fn_research_path_resume_v1(uuid) rename to moved"); await refused(APPLY, /unexpected or missing .*resume/);
  await db.query("alter function public.moved(uuid) rename to fn_research_path_resume_v1");
  await db.query("alter table public.research_paths add column surprise text"); await refused(APPLY, /unexpected research_paths columns/); await db.query("alter table public.research_paths drop column surprise");
  await db.query("create policy open_all on public.research_paths using (true)"); await refused(APPLY, /expected to be closed/); await db.query("drop policy open_all on public.research_paths");
  assert.deepEqual(await shape(), before, "a refused run leaves nothing behind");

  const path_id = await start(anna);
  await db.query(APPLY); await refused(APPLY, /already applied/);
  await anna("save_revision", { path_id, steps: [number(2), number(1)], expected_revision_no: 1 });
  let rows = await tables();
  await db.query(ROLLBACK);
  assert.deepEqual(await shape(), before, "never published: the schema is exactly what it was");
  assert.deepEqual(await tables(), rows, "and the edited revisions stay");
  assert.equal((await anna("resume", { path_id })).revision_no, 2);

  const open = "update public.site_flags set enabled=false where key='lock_journeys'";
  await db.query(APPLY); await db.query(open);
  const { slug } = await anna("publish", { path_id, revision_no: 2, title: "דרך", library: true });
  rows = await tables();
  await db.query(ROLLBACK);
  await assert.rejects(guest("public", { slug }), code("42883"), "no public door is left");
  assert.deepEqual(await tables(), rows);
  assert.equal((await anna("append", { path_id, steps: [number(7)], expected_revision_no: 2 })).revision_no, 3, "the existing functions keep working");
  await db.query(APPLY); assert.equal((await guest("public", { slug })).error, "not_found", "closed again at birth");
  await db.query(open); assert.equal((await guest("public", { slug })).ok, true, "the same address");
}, { apply: null });

// The guards are what the tests above rest on: with each of these removed, the same act must go wrong.
const without = (from, to) => { assert.equal(APPLY.split(from).length, 2, `one place: ${from}`); return APPLY.replace(from, to); };
it("mutation: without the life-journey rule such a journey is published", async ({ anna, guest, start }) => {
  const path_id = await start(anna, [number(1), number(2, { context: { dimensions: { lifeJourneyPersonRef: "abc:self" } } })]);
  const done = await anna("publish", { path_id, revision_no: 1, title: "ניסיון" });
  assert.equal(done.ok, true); assert.equal((await guest("public", { slug: done.slug })).ok, true);
}, { apply: APPLY.replace(/select coalesce\(p_value::text ~\* '[^']+', false\)/, "select false") });
it("mutation: without the revision check a second device overwrites silently", async ({ anna, start }) => {
  const path_id = await start(anna);
  await anna("save_revision", { path_id, steps: [number(1)], expected_revision_no: 1 });
  assert.equal((await anna("save_revision", { path_id, steps: [number(2)], expected_revision_no: 1 })).ok, true);
}, { apply: without("if v_latest.revision_no is distinct from p_expected_revision_no then", "if false then") });
it("mutation: without the approval condition an unapproved journey is in the library", async ({ anna, guest, start }) => {
  await anna("publish", { path_id: await start(anna), revision_no: 1, title: "דרך", library: true });
  assert.equal((await guest("library")).total, 1);
}, { apply: without("and r.governance_status in ('approved', 'canonical') and p.publication_withheld_at", "and p.publication_withheld_at") });
it("mutation: without the owner condition another member publishes my journey", async ({ anna, ben, start }) => {
  assert.equal((await ben("publish", { path_id: await start(anna), revision_no: 1, title: "דרך" })).ok, true);
}, { apply: without("select * into v_path from public.research_paths where id = p_path_id and created_by_user_id = v_uid for update;", "select * into v_path from public.research_paths where id = p_path_id for update;") });
it("mutation: without the personal rule a personal journey is published", async ({ anna, start }) => {
  assert.equal((await anna("publish", { path_id: await start(anna, undefined, personal), revision_no: 1, title: "שלי" })).ok, true);
}, { apply: without("if v_look->>'kind' = 'personal' then", "if false then") });
