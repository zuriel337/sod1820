import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CONTENT_SERIES_2029 } from "../src/lib/research/contentSeries2029Identity.js";

const source = new URL("../supabase/proposed/follow-or-geula-20261129/apply.sql", import.meta.url);
const approvals = CONTENT_SERIES_2029.flatMap(series => (series.approvedSources || [])
  .filter(item => item.channel === "or-geula")
  .map(item => [item.sourceRef, item.publicAssetId, series.key]));
if (!approvals.length || approvals.some(([ref, id, key]) =>
  !/^channel_updates:[0-9a-f-]{36}$/.test(ref) || !/^[0-9a-f]{32}$/.test(id) || !/^[a-z0-9-]+$/.test(key))) {
  throw new Error("Invalid canonical Or Geula approvals");
}
export const sql = `-- Generated from contentSeries2029Identity.js. Review artifact only.
begin;
do $guard$
begin
  if md5(pg_get_functiondef('public.notify_on_or_geula_update()'::regprocedure)) <> 'e65d78369f04c363b3e2857759a959fe'
    or md5(pg_get_functiondef('public.dispatch(text,text,text,text,text,text,text,uuid)'::regprocedure)) <> 'c2bf5b273b5ef4644997786a95835553'
    or public.canonical_follow_subject('series','messages-from-righteous') <> 'series:messages-from-righteous'
    or not exists (
      select 1 from pg_trigger where tgrelid = 'public.channel_updates'::regclass and tgname = 'trg_or_geula_notify'
        and tgenabled = 'O'
        and pg_get_triggerdef(oid) = 'CREATE TRIGGER trg_or_geula_notify AFTER INSERT ON public.channel_updates FOR EACH ROW EXECUTE FUNCTION notify_on_or_geula_update()'
    ) then
    raise exception 'Or Geula Follow basis changed or series migration is missing';
  end if;
end
$guard$;

create or replace function public.notify_on_or_geula_update()
returns trigger language plpgsql security definer set search_path = public
as $function$
declare
  approved record;
  message text;
begin
  if NEW.channel is distinct from 'or-geula' or NEW.status is distinct from 'live'
    or NEW.page_only is distinct from false or NEW.created_at is null
    or NEW.created_at < now() - interval '2 hours' or NEW.created_at > now()
    or NEW.expires_at <= now() then return NEW; end if;
  if TG_OP = 'UPDATE' and OLD.channel = 'or-geula' and OLD.status = 'live' and OLD.page_only is false then
    return NEW;
  end if;

  message := left(coalesce(nullif(btrim(NEW.seo_title), ''), nullif(btrim(NEW.text), ''), 'עדכון חדש באור הגאולה'), 180);
  -- Channel and series share the event kind and source id for the existing unique receipt.
  perform public.dispatch('media_channel', 'or-geula', 'or_geula_new', NEW.id::text,
    'חדש באור הגאולה 🎬', message, '/or-geula');

  for approved in select candidate.asset_id, candidate.series_key
    from (values
      ${approvals.map(([ref, id, key]) => `('${ref.slice("channel_updates:".length)}'::uuid, '${id}', '${key}')`).join(",\n      ")}
    ) candidate(source_id, asset_id, series_key)
    where candidate.source_id = NEW.id
  loop
    if nullif(btrim(coalesce(NEW.seo_title, NEW.text)), '') is not null
      and NEW.image_url ~ '^https://linswmnnkjxvweumprav[.]supabase[.]co/storage/v1/object/public/(media|gallery|magar)/[A-Za-z0-9_./%-]+$'
      and strpos(NEW.image_url, '/..') = 0
      and exists (
        select 1 from public.video_media_assets_v1 a
        where a.public_id = approved.asset_id and a.primary_source_type = 'channel_update'
          and a.primary_source_id = NEW.id::text and a.media_url = NEW.image_url
          and nullif(btrim(a.asset_key), '') is not null
      ) then
      perform public.dispatch('series', approved.series_key, 'or_geula_new', NEW.id::text,
        'פרסום חדש בסדרה', message, '/video/' || approved.asset_id);
    end if;
  end loop;
  return NEW;
end
$function$;
drop trigger trg_or_geula_notify on public.channel_updates;
create trigger trg_or_geula_notify after insert or update of status, page_only on public.channel_updates
for each row execute function public.notify_on_or_geula_update();
commit;
`;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    if (readFileSync(source, "utf8") !== sql) throw new Error("Or Geula Follow artifact needs regeneration");
  } else writeFileSync(source, sql);
}
