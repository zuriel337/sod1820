-- PROPOSED, NOT APPLIED, NOT TESTED LOCALLY (337, 4.12.2026): the server-side remote verifier that replaces the refusing default in 02-functions.sql. A SEPARATE approval from 02.
-- What it does: the database asks GitHub (read-only, one GET per named branch) whether a branch exists and when its tip commit was made. The caller supplies nothing; an answer the database cannot
-- obtain is REMOTE_UNVERIFIABLE (network error, timeout, rate limit, unexpected status, repository unreadable): nothing opens on missing information.
-- Needs: the `http` extension (installed in this project: pgsql-http, schema `extensions`) and outbound HTTPS from the database to api.github.com. The repository is PUBLIC (checked 4.12.2026: private=false), so no
-- secret is needed; unauthenticated calls are limited to 60 per hour per egress IP, which a takeover (rare, a few per day at most) stays far under; a rate-limit answer fails closed.
-- OPTIONAL, only if rate limits ever bite: a read-only fine-grained token (Contents: read, this repository only) saved by ZURIEL in the Supabase Vault under the name closure_github_read_token; this file
-- uses it when present and never creates, prints or stores one.
-- Cannot be proven here: this needs the real project (a Supabase branch database): see 98b-branch-db-remote-checks.sql for exactly what to run and what to expect.
create or replace function public.closure_remote_head(p_branch text) returns jsonb language plpgsql volatile security definer set search_path = pg_catalog, pg_temp as $$
declare v_tok text; v_hdr extensions.http_header[]; v_res extensions.http_response; v_body jsonb; v_repo constant text := 'zuriel337/sod1820';
begin
  if p_branch is null or p_branch !~ '^(?:(?:claude|codex|gpt|preview|release|perf|feat|fix)/[A-Za-z0-9_.-]{1,120}|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[A-Za-z0-9_-]{1,100})?)$' then
    raise exception 'REMOTE_UNVERIFIABLE: not a branch name this verifier will ask about';
  end if;
  begin execute 'select decrypted_secret from vault.decrypted_secrets where name = ''closure_github_read_token'' limit 1' into v_tok; exception when others then v_tok := null; end;
  v_hdr := array[extensions.http_header('Accept', 'application/vnd.github+json'), extensions.http_header('User-Agent', 'sod1820-closure-gate')];
  if v_tok is not null then v_hdr := v_hdr || extensions.http_header('Authorization', 'Bearer ' || v_tok); end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '8');
  -- the repository itself must be readable, or a 404 on a branch would mean nothing
  select * into v_res from extensions.http(('GET', 'https://api.github.com/repos/' || v_repo, v_hdr, null, null)::extensions.http_request);
  if v_res.status <> 200 then raise exception 'REMOTE_UNVERIFIABLE: repository answered %', v_res.status; end if;
  select * into v_res from extensions.http(('GET', 'https://api.github.com/repos/' || v_repo || '/branches/' || replace(p_branch, '/', '%2F'), v_hdr, null, null)::extensions.http_request);
  if v_res.status = 404 then return jsonb_build_object('exists', false); end if;
  if v_res.status <> 200 then raise exception 'REMOTE_UNVERIFIABLE: branch lookup answered %', v_res.status; end if;
  v_body := v_res.content::jsonb;
  if v_body #>> '{commit,sha}' is null or v_body #>> '{commit,commit,committer,date}' is null then raise exception 'REMOTE_UNVERIFIABLE: unexpected answer shape'; end if;
  return jsonb_build_object('exists', true, 'sha', v_body #>> '{commit,sha}', 'committed_at', v_body #>> '{commit,commit,committer,date}');
exception when others then
  if sqlerrm like 'REMOTE_UNVERIFIABLE%' then raise; end if;
  raise exception 'REMOTE_UNVERIFIABLE: %', left(sqlerrm, 200);
end $$;
revoke all on function public.closure_remote_head(text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on function public.closure_remote_head(text) from anon'; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on function public.closure_remote_head(text) from authenticated'; end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then execute 'revoke all on function public.closure_remote_head(text) from service_role'; end if;
end $$;
