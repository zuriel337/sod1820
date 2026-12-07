-- Keep the canonical entry points, indexed stream relations and existing ACLs.
-- Check each candidate with a bounded anti-match. A mismatch (including a
-- missing letter) terminates that candidate without aggregating all its letters.
create or replace function public.els_verify_batch_core_v1(
  p_scope text, p_term text, p_skip integer[], p_dir integer[], p_start integer[]
)
returns table(ord integer, ok boolean)
language plpgsql
stable
set search_path to 'public'
as $function$
declare
  v_rel text := public.els_stream_relation_v1(p_scope);
  v_term text := translate(regexp_replace(coalesce(p_term,''),'[^א-ת]','','g'),'ךםןףץ','כמנפצ');
  v_len integer := length(v_term);
  v_hi integer;
begin
  if v_rel is null then
    raise exception 'unsupported ELS scope %', p_scope;
  end if;
  v_hi := public.els_stream_letters_v1(p_scope);
  return query execute format($sql$
    select c.ord::integer,
      case when $2 >= 2 and c.skip >= 2 and c.dir in (-1,1)
        and c.st >= 0 and c.st < $3
        and c.st + c.dir * c.skip::bigint * ($2 - 1) between 0 and $3 - 1
      then not exists (
        select 1 from generate_series(0, $2 - 1) as letter(offset0)
        where (select s.ch from public.%I s
               where s.idx = (c.st + 1 + c.dir * c.skip::bigint * letter.offset0)::integer)
          is distinct from substr($1, letter.offset0 + 1, 1)
      )
      else false end
    from unnest($4, $5, $6) with ordinality as c(skip, dir, st, ord)
    order by c.ord
  $sql$, v_rel) using v_term, v_len, v_hi, p_skip, p_dir, p_start;
end
$function$;
