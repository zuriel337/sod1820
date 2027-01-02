-- Restores rc_public_read to the reviewed original and drops the helper. Idempotent; stops if the policy is neither the proposed nor the original.
BEGIN;
do $rp$
declare q text;
begin
  select qual into q from pg_policies where schemaname = 'public' and tablename = 'research_contributions' and policyname = 'rc_public_read' and cmd = 'SELECT';
  if q is not distinct from $a$((status = 'approved'::text) OR (author_user_id = auth.uid()))$a$ then raise notice 'CIPHER_READ_337 not applied; nothing to roll back'; return; end if;
  if q not like '%community_cipher_public_v1%' then raise exception 'CIPHER_READ_337 rollback: unknown policy text; nothing changed'; end if;
  alter policy rc_public_read on public.research_contributions using ((status = 'approved') or (author_user_id = auth.uid()));
  drop function public.community_cipher_public_v1(text);
end
$rp$;
COMMIT;
