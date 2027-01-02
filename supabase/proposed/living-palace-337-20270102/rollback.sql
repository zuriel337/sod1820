-- Closes the stream and removes its functions. The tables and their rows stay: deleting data is a separate decision.
begin;
update public.live_participation_config set enabled = false where id;
drop function if exists public.live_participation_remove_v1(uuid), public.live_participation_feed_v1(text, integer, timestamptz),
  public.live_participation_publish_v1(text, text, integer, text, boolean), public.live_participation_stop_v1(boolean),
  public.live_participation_join_v1(text, integer), public.live_participation_state_v1(), public.live_participation_open(),
  public.live_participation_public_name(uuid), public.live_participation_is_personal(text, integer), public.live_participation_plain(text);
commit;
