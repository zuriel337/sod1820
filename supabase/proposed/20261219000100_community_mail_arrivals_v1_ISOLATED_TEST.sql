-- ISOLATED TEST (scratch Postgres 16, synthetic data only, never production): load this file into an empty database, then apply 20261219000100_community_mail_arrivals_v1_PROPOSAL.sql and run the checks listed in docs/reviews of 19.12.
-- Cases: verified / curated / unverified / archive-attested / image-only / forward to a flagged original / unparseable forward / self-forward / reply with and without admitted parent / system mailbox / stranger / privacy_exclude / vcard / duplicate message_id / unflagged writer / empty / new identities 64,65.
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create table users(id uuid primary key, email text);
create table contributors(id uuid primary key default gen_random_uuid(), slug text not null unique, display_name text not null, kind text not null default 'community', email text,
  active boolean not null default true, locked boolean not null default false, source text, dossier_settings jsonb not null default '{}', user_id uuid, merged_into text);
create table inbound_emails(id bigint primary key, from_email text, from_name text, subject text, body_text text, body_html text, message_id text, in_reply_to text, received_at timestamptz, meta jsonb default '{}');
create table decision_ledger(id uuid primary key default gen_random_uuid(), decision_type text not null, subject_type text, subject_ref text, human_decision text, human_reason text, decided_by text, status text not null default 'pending', result_ref jsonb, provenance jsonb);
insert into users values
 ('00000000-0000-0000-0000-0000000000a1','zion@example.test'),('2702ccc0-705e-46c7-8455-a26c80fcaf72','fish@example.test'),('00000000-0000-0000-0000-0000000000a3','avr@example.test'),
 ('00000000-0000-0000-0000-0000000000a4','yaniv@example.test'),('00000000-0000-0000-0000-0000000000a5','hokher@example.test'),('00000000-0000-0000-0000-0000000000a6','owner@example.test');
insert into contributors(id,slug,display_name,email,user_id,source,dossier_settings,merged_into) values
 (gen_random_uuid(),'zion-siboni','ציון סיבוני','zion@example.test','00000000-0000-0000-0000-0000000000a1','x','{}',null),
 ('ff2e5ab1-7c20-4d58-9c65-3d29e008cde5','mail-source-ff2e5ab17c204d589c653d29e008cde5','"סוד החשמל הרב פיש"','fish@example.test','2702ccc0-705e-46c7-8455-a26c80fcaf72','x','{"visibility":"public"}',null),
 (gen_random_uuid(),'yaniv-levi','יניב לוי',null,'00000000-0000-0000-0000-0000000000a4','x','{"visibility":"public"}',null),
 (gen_random_uuid(),'avraham-hirsch','אברהם הירש',null,'00000000-0000-0000-0000-0000000000a3','x','{"visibility":"public"}',null),
 (gen_random_uuid(),'r-ca27556fd9014555a78397b627adc123','חוקר',null,'00000000-0000-0000-0000-0000000000a5','x','{"visibility":"public"}',null),
 (gen_random_uuid(),'lior-shitrit','ליאור שטרית',null,null,'x','{"visibility":"public"}',null),
 (gen_random_uuid(),'r-b6ce542a2b0747498aba532c886f6de7','sod1820',null,'00000000-0000-0000-0000-0000000000a6','x','{}',null),
 (gen_random_uuid(),'openweb-u-3kub1womg6wz','Yosi Viner',null,null,'x','{}','r-b6ce542a2b0747498aba532c886f6de7'),
 (gen_random_uuid(),'other-writer','אחר','other@example.test',null,'x','{"visibility":"public"}',null);
insert into inbound_emails(id,from_email,from_name,subject,body_text,message_id,in_reply_to,received_at,meta) values
 (1,'zion@example.test','Zion','נושא ציון','שלום, גילוי: 1146 קשר. כתבו ל zion@example.test או 050-123-4567 https://x.example/p','m1',null,'2026-12-01 10:00+00','{"verified_webhook":"true"}'),
 (2,'zion@example.test','Zion','curated','חומר מקורי','m2',null,'2026-12-01 11:00+00','{"source_email_v1":{},"held":true}'),
 (3,'zion@example.test','Zion','unverified','אין הוכחה','m3',null,'2026-12-01 12:00+00','{}'),
 (4,'fish@example.test','Fish','ארכיון','גוף ארכיון','m4',null,'2026-08-01 10:00+00','{"raw_from":"x","raw_to":"y"}'),
 (5,'fish@example.test','Fish','תמונה בלבד נושא',null,'m5',null,'2026-08-02 10:00+00','{"raw_from":"x"}'),
 (6,'fish@example.test','Fish','מאומת','תוכן מאומת','m6',null,'2026-08-03 10:00+00','{"verified_webhook":"true"}'),
 (7,'fish@example.test','Fish','FW: לידיעת','---- Forwarded ----
From: אברהם <avr@example.test>
תוכן מקורי','m7',null,'2026-08-04 10:00+00','{"raw_from":"x"}'),
 (8,'fish@example.test','Fish','FW: לא ניתן','אין כותרת מקורית','m8',null,'2026-08-05 10:00+00','{"raw_from":"x"}'),
 (9,'fish@example.test','Fish','Fwd: העברה עצמית','From: Fish <fish@example.test>
גוף','m9',null,'2026-08-06 10:00+00','{"raw_from":"x"}'),
 (10,'zion@example.test','Zion','Re: נושא ציון','תודה!','m10','m1','2026-12-02 10:00+00','{"verified_webhook":"true"}'),
 (11,'zion@example.test','Zion','Re: לא בתיבה','תשובה להורה שלא בתיבה','m11','mX','2026-12-03 10:00+00','{"verified_webhook":"true"}'),
 (12,'zion@example.test','Zion','Re: לא בתיבה 2','עוד תשובה','m12','mX','2026-12-03 11:00+00','{"verified_webhook":"true"}'),
 (13,'owner@example.test','Yosi Viner','מערכת','תוכן מכתובת המערכת','m13',null,'2026-12-04 10:00+00','{"verified_webhook":"true"}'),
 (14,'stranger@example.test','X','זר','זר מאומת','m14',null,'2026-12-04 11:00+00','{"verified_webhook":"true"}'),
 (15,'zion@example.test','Zion','מוחרג','יוחרג','m15',null,'2026-12-04 12:00+00','{"verified_webhook":"true","privacy_exclude":true}'),
 (16,'zion@example.test','Zion','כרטיס','vcard BEGIN','m16',null,'2026-12-04 13:00+00','{"verified_webhook":"true"}'),
 (17,'zion@example.test','Zion','כפילות','כפילות של הודעה 1','m1',null,'2026-12-05 10:00+00','{"verified_webhook":"true"}'),
 (18,'other@example.test','Other','לא מסומן','כותב מאושר אך בלי דגל','m18',null,'2026-12-05 11:00+00','{"verified_webhook":"true"}'),
 (19,'zion@example.test','Zion','','   ','m19',null,'2026-12-05 12:00+00','{"verified_webhook":"true"}'),
 (64,'lior@example.test','lior shitrit','ליאור','ליאור כותב','m64',null,'2026-12-06 10:00+00','{"verified_webhook":"true"}'),
 (65,'haim@example.test','חיים שטרית','חיים','חיים כותב','m65',null,'2026-12-06 11:00+00','{"verified_webhook":"true"}'),
 (66,'haim@example.test','חיים שטרית','Re: ליאור','תודה לליאור','m66','m64','2026-12-06 12:00+00','{"verified_webhook":"true"}');
