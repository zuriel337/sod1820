-- LOCAL ONLY. A small, named world: every row says what the D6 block must do with it.
insert into contributors(id, slug, display_name, kind, wa_names, active, locked, building, dossier_settings) values
  ('a0000000-0000-4000-8000-000000000001', 'tzvi-opoc', 'צבי (OPOC)', 'person', null, true, false, false, '{"visibility":"public"}'),
  ('a0000000-0000-4000-8000-000000000002', 'secret-one', 'סודי', 'person', null, true, false, false, '{"visibility":"private"}');
insert into channel_updates(id, contributor_id, created_at, status, channel) values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', now() - interval '60 days', 'live', 'research'),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', now() - interval '60 days', 'live', 'research'),
  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', now() - interval '60 days', 'live', 'or_hageula');
insert into posts(id, slug, tags, source, date) values (9001, 'a-post', '{}', 'site', now() - interval '40 days');
create function pg_temp.gov(published boolean, ago interval, key text default 'approved_at') returns jsonb language sql as $$
  select jsonb_build_object('governance', jsonb_build_object('published', published, key, to_char((now() - ago) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))) $$;
-- r1 gematria approved for publication, public researcher            -> discovery, credit tzvi
-- r2 approved, researcher's profile is private                        -> discovery, NO name
-- r3 approved, from a Post, no type, credit only by the contributor name of a public profile ("writer 5") -> type research, credit writer 5
-- r4 approved with a type no code knows (future_kind)                 -> type future_kind
-- r5 NOT approved for publication                                     -> absent
-- r6 approved but person_only                                         -> absent
-- r7 historical, connected to the tree by an edge (not "published")   -> attachment
-- r8 approved, from an Or HaGeula channel                             -> absent
insert into research_objects(id, created_at, source_ref, privacy_scope, status, meta, kind, statement, value, source, contributor, engine_verified, engine_detail) values
 ('b0000000-0000-4000-8000-000000000001', now() - interval '30 days', 'channel_updates:c0000000-0000-4000-8000-000000000001', 'public', 'approved', pg_temp.gov(true, interval '12 days'), 'fact', 's1', 111, 'x', 'tzvi', true, '{"claimed_method":"רגיל","claimed_expression":"ביטוי ראשון"}'),
 ('b0000000-0000-4000-8000-000000000002', now() - interval '30 days', 'channel_updates:c0000000-0000-4000-8000-000000000002', 'public', 'approved', pg_temp.gov(true, interval '11 days'), 'fact', 's2', 222, 'x', 'secret', true, '{"claimed_method":"רגיל","claimed_expression":"ביטוי סודי"}'),
 ('b0000000-0000-4000-8000-000000000003', now() - interval '30 days', 'posts:9001', 'public', 'approved',
   pg_temp.gov(true, interval '5 days', 'published_at') || '{"ext":{"presentation":{"variants":{"he":{"title":"ממצא כללי מפוסט"}}}}}', 'fact', 's3', null, 'x', 'writer 5', false, null),
 ('b0000000-0000-4000-8000-000000000004', now() - interval '30 days', 'channel_updates:c0000000-0000-4000-8000-000000000001', 'public', 'approved',
   pg_temp.gov(true, interval '10 days') || '{"ext":{"presentation":{"variants":{"he":{"title":"סוג מחקר עתידי"}}}}}', 'fact', 's4', null, 'x', 'tzvi', false, '{"type":"future_kind"}'),
 ('b0000000-0000-4000-8000-000000000005', now() - interval '30 days', 'channel_updates:c0000000-0000-4000-8000-000000000001', 'public', 'approved', pg_temp.gov(false, interval '9 days'), 'fact', 's5', 5, 'x', 'tzvi', true, '{"claimed_method":"רגיל","claimed_expression":"לא מאושר"}'),
 ('b0000000-0000-4000-8000-000000000006', now() - interval '30 days', 'channel_updates:c0000000-0000-4000-8000-000000000001', 'public', 'approved',
   pg_temp.gov(true, interval '9 days') || '{"ext":{"personal_scope":{"scope":"person_only"}}}', 'fact', 's6', 6, 'x', 'tzvi', true, '{"claimed_method":"רגיל","claimed_expression":"אישי"}'),
 ('b0000000-0000-4000-8000-000000000007', now() - interval '30 days', 'channel_updates:c0000000-0000-4000-8000-000000000001', 'public', 'approved', pg_temp.gov(false, interval '9 days'), 'fact', 's7', 620, 'x', 'tzvi', true, '{"claimed_method":"רגיל","claimed_expression":"עשרים"}'),
 ('b0000000-0000-4000-8000-000000000008', now() - interval '30 days', 'channel_updates:c0000000-0000-4000-8000-000000000003', 'public', 'approved', pg_temp.gov(true, interval '9 days'), 'fact', 's8', 8, 'x', 'tzvi', true, '{"claimed_method":"רגיל","claimed_expression":"אור הגאולה"}');
-- the historical link: number 620 -> the word "עשרים" (an eligible public gematria word), one atomic calculation, from the finding r7
insert into gematria_words(id, phrase, source, created_at, updated_at, is_encrypted, is_verified, is_published, visibility_tier, ragil)
  values ('d0000000-0000-4000-8000-000000000001', 'עשרים', 'tzvi', now() - interval '60 days', now(), false, true, true, 0, 620);
insert into nodes(id, type, label, identity_key) values
  ('e0000000-0000-4000-8000-000000000001', 'number', '620', 'num:620'),
  ('e0000000-0000-4000-8000-000000000002', 'word', 'עשרים', 'gw:d0000000-0000-4000-8000-000000000001');
insert into edges(from_node, to_node, relation_type, metadata, created_at) values
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002', 'equals',
   '{"scope":"atomic_calculation","space":"core","value":620,"source":"world_337_zvi_atomic_01","method_key":"רגיל","source_ref":"channel_updates:c0000000-0000-4000-8000-000000000001","research_object_id":"b0000000-0000-4000-8000-000000000007"}', now() - interval '1 hour');
-- ciphers of the central library
insert into els_records(id, title, slug, primary_number, author_name, status, visibility, home_hidden, created_at) values
 ('f0000000-0000-4000-8000-000000000001', 'צופן ציבורי', 'צופן-ציבורי-72', 72, 'writer 7', 'published', 'public', false, now() - interval '20 days'),
 ('f0000000-0000-4000-8000-000000000002', 'צופן מוסתר', 'hidden-1', 1, 'writer 7', 'hidden', 'public', false, now() - interval '20 days'),
 ('f0000000-0000-4000-8000-000000000003', 'צופן מוסתר מהבית', 'hidden-home', 2, 'writer 7', 'published', 'public', true, now() - interval '20 days'),
 ('f0000000-0000-4000-8000-000000000004', 'צופן פרטי', 'private-1', 3, 'writer 7', 'published', 'private', false, now() - interval '20 days'),
 ('f0000000-0000-4000-8000-000000000005', 'צופן של פרופיל פרטי', 'secret-cipher', 4, 'סודי', 'published', 'public', false, now() - interval '19 days'),
 ('f0000000-0000-4000-8000-000000000006', 'צופן עם https://x.example קישור', 'with-url', 5, 'writer 7', 'published', 'public', false, now() - interval '19 days');
