-- Restore the existing producer without changing preferences, receipts or history.
begin;
do $guard$
begin
  if md5(pg_get_functiondef('public.notify_on_or_geula_update()'::regprocedure)) <> '86b6a27ea2875f0f10925b0338517733'
    or not exists (
      select 1 from pg_trigger where tgrelid = 'public.channel_updates'::regclass and tgname = 'trg_or_geula_notify'
        and tgenabled = 'O'
        and pg_get_triggerdef(oid) = 'CREATE TRIGGER trg_or_geula_notify AFTER INSERT OR UPDATE OF status, page_only ON public.channel_updates FOR EACH ROW EXECUTE FUNCTION notify_on_or_geula_update()'
    ) then
    raise exception 'Or Geula Follow rollback basis changed';
  end if;
end
$guard$;
create or replace function public.notify_on_or_geula_update()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if coalesce(NEW.channel, '') <> 'or-geula' then return NEW; end if;
  if coalesce(NEW.status, 'live') <> 'live' then return NEW; end if;
  if coalesce(NEW.created_at, now()) < now() - interval '2 hours' then return NEW; end if;

  perform public.dispatch(
    'media_channel',
    'or-geula',
    'or_geula_new',
    NEW.id::text,
    'חדש באור הגאולה 🎬',
    left(coalesce(nullif(NEW.text, ''), 'עדכון חדש באור הגאולה'), 180),
    '/or-geula',
    null
  );
  return NEW;
end
$function$;
drop trigger trg_or_geula_notify on public.channel_updates;
create trigger trg_or_geula_notify after insert on public.channel_updates
for each row execute function public.notify_on_or_geula_update();
commit;
