-- ROLLBACK PROPOSAL ONLY — NOT APPLIED. Removing the seal would let stored rows be opened again; decide per step.
drop policy if exists cu_closed_community on public.channel_updates;
drop trigger if exists zz_closed_community_seal on public.channel_updates;
drop function if exists public.closed_community_seal_v1(), public.closed_community_messages_v1(text, int, timestamptz, text),
  public.closed_community_join_v1(text, text), public.closed_community_set_password_v1(text, text);
