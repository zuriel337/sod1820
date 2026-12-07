-- Release proposal. Keep the existing cipher_feed dispatch, source and first-publication rule.
-- Use the same public admission predicate as the central library before sending a title or URL.
create or replace function public.notify_on_cipher_publish()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if new.status = 'published'
     and new.visibility = 'public'
     and new.source in ('admin','community')
     and (tg_op = 'INSERT' or coalesce(old.status,'') <> 'published') then
    perform public.dispatch('cipher_feed', 'all', 'code_new', new.id::text,
      'צופן חדש עלה 🔐', coalesce(nullif(new.title,''), nullif(new.search_term,''), 'צופן חדש'),
      '/codes/' || new.slug);
  end if;
  return new;
end $function$;
