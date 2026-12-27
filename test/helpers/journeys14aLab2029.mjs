// The throwaway PostgreSQL of package 14a, shared by the 14a SQL test and the cloud-journey test (337). Nothing here touches the project database.
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./els-matrix-reading-durable-jobs-local-pg.mjs";
import { loadLive } from "../../scripts/live-schema/load.mjs";

export const file = p => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
// The order of the packet: the station gate first (it depends on the source tables only), then the journeys that call it; back in the opposite order.
export const GATE = "supabase/proposed/journeys-14a-337-station-gate/", PACKET = "supabase/proposed/journeys-14a-337/";
export const APPLY = file(`${GATE}01-station-gate.sql`) + "\n" + file(`${PACKET}01-journeys.sql`), ROLLBACK = file(`${PACKET}01-rollback.sql`) + "\n" + file(`${GATE}01-rollback.sql`);
export const bin = localPgBin();
export const [ANNA, BEN, BOSS] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "99999999-9999-4999-8999-999999999999"];

// Bodies of rd_is_admin and suggest_add are the live ones, letter for letter: the packet checks them before it changes anything.
export const FIXTURE = `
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
// The same scenarios against every definition of the live database: LIVE_SCHEMA_DIR names the private folder that scripts/live-schema/index.mjs collected. Three invented people, no live row.
const LIVE = process.env.LIVE_SCHEMA_DIR;
const PEOPLE = [[ANNA, "user", "חוקרת אחת", "anna"], [BEN, "user", "חוקר שני", "ben"], [BOSS, "admin", "מנהל", "boss"]].map(([id, role, name, mail]) =>
  `insert into auth.users(id,email) values('${id}','${mail}@example.invalid'); insert into public.users(id,role,display_name,email) values('${id}','${role}','${name}','${mail}@example.invalid') on conflict(id) do update set role=excluded.role,display_name=excluded.display_name;`).join("\n")
  + "\ninsert into public.gematria_methods(sort_order,method_key,display_label,category,active,deterministic,version) values(1,'רגיל','רגיל','בסיס',true,true,1);";
export const MIGRATIONS = ["20260907142000_research_path_foundation_v1", "20260913160507_g2_bedrock_research_path_outcome_envelope_v1", "20260922205800_g3_research_path_resumability_runtime_v1"]
  .map(n => file(`supabase/migrations/${n}.sql`)).join("\n");
// The research-path part of the live erasure_my_account_prepare_v2, as it stands in the repository.
export const lit = v => v == null ? "null" : typeof v === "object" ? `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb` : typeof v === "string" ? `'${v.replaceAll("'", "''")}'` : String(v);

export const number = (n, extra = {}) => ({ entity_type: "number", entity_ref: String(n), label_key: `מספר ${n}`, href: `/number/${n}`, station_key: `n-${n}`, ...extra });

export async function lab(run, { apply = APPLY, open = true } = {}) {
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect();
    if (LIVE) {
      const live = JSON.parse(readFileSync(`${LIVE}/live-definitions.json`, "utf8"));
      await loadLive(sql => db.query(sql), live).then(() => db.query(PEOPLE));
      // Applied to the live database on 27.12.2026: a later reading already holds the packet. Its own rollback takes it off first, so every scenario starts where it always did.
      if (live.functions?.some(f => f.n === "fn_research_path_write_v1")) await db.query(ROLLBACK);
    }
    else { await db.query(FIXTURE); await db.query(MIGRATIONS); }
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
