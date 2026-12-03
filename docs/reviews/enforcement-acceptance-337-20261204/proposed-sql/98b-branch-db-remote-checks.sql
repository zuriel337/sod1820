-- RUN ONLY ON A SUPABASE BRANCH DATABASE after 01, 02 and 04 were applied there (never production first). Read-only: calls the verifier as the table owner and checks the answers.
-- Expected: (1) main exists with a recent tip; (2) a branch that does not exist answers exists=false; (3) a malformed name is refused; (4) with outbound HTTPS blocked or the extension absent the call
-- raises REMOTE_UNVERIFIABLE (check by running it in a session where the network policy denies api.github.com, or by temporarily renaming the host in a COPY of the function: never in the real one).
select public.closure_remote_head('claude/enforcement-completion-337-h5zrno') as existing_branch;     -- expect exists=true, committed_at near the last push
select public.closure_remote_head('claude/this-branch-does-not-exist-0000') as missing_branch;        -- expect {"exists": false}
do $$ begin
  begin perform public.closure_remote_head('main; drop table work_log'); raise exception 'FAILED: a malformed name was accepted';
  exception when others then if sqlerrm like 'REMOTE_UNVERIFIABLE%' then raise notice 'malformed name refused: ok'; else raise; end if; end;
end $$;
-- the narrow role must not be able to call it directly
set local role closure_gate_writer;
do $$ begin
  begin perform public.closure_remote_head('claude/x'); raise exception 'FAILED: the narrow role called the verifier';
  exception when insufficient_privilege then raise notice 'narrow role refused: ok'; end;
end $$;
reset role;
