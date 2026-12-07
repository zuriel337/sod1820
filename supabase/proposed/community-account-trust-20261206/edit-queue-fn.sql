-- test helper (7b): simulate a later, unrelated edit of a staff queue function
do $x$
declare d text := pg_get_functiondef('public.community_guest_review(uuid,text)'::regprocedure);
begin
  if position('begin' in d) = 0 then raise exception 'no begin in function'; end if;
  execute replace(d, E'\nbegin', E'\nbegin /* later unrelated edit */');
end $x$;
