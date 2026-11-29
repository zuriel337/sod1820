// Disposable QA backend only. Reuse the reviewed live Follow definitions and
// exact candidate; GoTrue, PostgREST, accounts and notification RLS stay real.
import { readFileSync, writeFileSync } from "node:fs";
import { migrationPath } from "./generate-follow-content-series-only.mjs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const fixture = read("tests/sql/follow_category_series_alignment_v1.sql");
const channelFixture = read("tests/sql/follow_or_geula_acceptance.sql");
const channelSchema = channelFixture.slice(channelFixture.indexOf("create table public.channel_updates"), channelFixture.indexOf("\\i tests/fixtures/follow-or-geula-live-definition.sql"));
if (!channelSchema.includes("create view public.video_media_assets_v1")) throw new Error("Missing QA channel schema");
const defs = names => names.map(name => {
  const definition = fixture.match(new RegExp(`^create table ${name}\\([^;]*;`, "m"))?.[0];
  if (!definition) throw new Error(`Missing QA Follow table: ${name}`);
  return definition;
}).join("\n");

writeFileSync(new URL("../qa/supabase/migrations/20260101000200_qa_follow.sql", import.meta.url), [
  defs(["persons", "identity_edges", "subscribe_events", "notification_events", "posts"]),
  read("tests/fixtures/follow-engine-live-20261026.sql"),
  read("tests/fixtures/watch-toggle-live-20261129.sql"),
  "revoke execute on function public.dispatch(text,text,text,text,text,text,text,uuid), public.resolve_topics(text,text) from public, anon, authenticated;",
  "create trigger trg_posts_notify after insert on public.posts for each row execute function public.notify_on_post_publish();",
  read(migrationPath),
  channelSchema,
  read("tests/fixtures/follow-or-geula-live-definition.sql"),
  "create trigger trg_or_geula_notify after insert on public.channel_updates for each row execute function public.notify_on_or_geula_update();",
  read("supabase/proposed/follow-or-geula-20261129/apply.sql"),
  "grant select, insert on public.posts, public.qa_video_assets to service_role;",
  "grant select, insert, update on public.channel_updates to service_role;",
  "notify pgrst, 'reload schema';",
].join("\n"));
