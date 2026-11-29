-- Restore the existing producer without changing preferences, receipts or history.
begin;
do $guard$
begin
  if md5(pg_get_functiondef('public.notify_on_or_geula_update()'::regprocedure)) <> '76f0cc03af97eb4880e1bf585f874636' then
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
commit;
