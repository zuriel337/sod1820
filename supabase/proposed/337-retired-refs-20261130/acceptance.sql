-- Approved A–D are the predecessors. All changes stay inside the caller transaction.
alter table pg_temp.ref_changes add column new_owner text, add column text_edits jsonb;
insert into pg_temp.ref_changes (family,v,origin_id,digest,ignore_created,owner,replacements,routing_clause,new_owner,text_edits) values
  ('brand_spelling_law', 1, 'bf28aabf-5dfb-44a3-8ec0-ce69d76112f0', '38f862ad484f09016f2b4cb6deac027e', false, 'SOD1820_DESIGN_CONTRACT_V1.md', '{}', 'כתיב המותג מוכרע בחוק זה תחת זהות המותג; הצגתו בממשק צורכת את חוזה העיצוב הפעיל של 2029.', 'sod1820_canonical_identity_law', '{}'),
  ('worlds_color_law', 1, '2eff53d6-aa95-4bb6-b8b2-846c079feb89', 'c71547ed5c68fa5f76b1022d421ff6ba', false, 'SOD1820_DESIGN_CONTRACT_V1.md', '{}', 'משפחות הצבע של סיווג העולמות נקבעות כאן. רכיבי הממשק צורכים את הפלטה הסמנטית של Design V2.', 'SOD1820_DESIGN_CONTRACT_V2.md', '{}'),
  ('sod1820_canonical_identity_law', 5, '16502511-f625-4a95-b75b-9e14b537d3b0', 'd78e395a20baa8478bbff21f2dfd7963', false, 'SOD1820_DESIGN_CONTRACT_V1.md', '{"SOD1820_DESIGN_CONTRACT_V1.md": "SOD1820_DESIGN_CONTRACT_V2.md"}', '', 'SOD1820_DESIGN_CONTRACT_V2.md', '{"EXTEND_EXISTING only under SOD1820_DESIGN_CONTRACT_V1.md.": "Brand Core owns the protected identity across media. For the 2029 web projection use SOD1820_DESIGN_CONTRACT_V2.md."}'),
  ('logo_integrity_law', 3, '64f66776-0368-441e-88ca-dfc5ff75b90a', 'dfbc4b4dca968bebfc1dd532805f48d4', false, 'SOD1820_DESIGN_CONTRACT_V1.md', '{}', '', 'sod1820_canonical_identity_law', '{"EXTEND_EXISTING under SOD1820_DESIGN_CONTRACT_V1.md.": "EXTEND_EXISTING under sod1820_canonical_identity_law.", "SOD1820_DESIGN_CONTRACT_V1.md / sod1820_canonical_identity_law": "sod1820_canonical_identity_law"}'),
  ('canonical_colors_law', 2, 'a1a65bb3-6d88-4c83-8dbc-39e34daf6efa', '930754ecba1c220ff5384c5e034ddd36', false, 'SOD1820_DESIGN_CONTRACT_V1.md', '{}', '', 'SOD1820_DESIGN_CONTRACT_V2.md', '{"4. OWNERSHIP: palette.js/usePalette הוא owner של צבעי content+controls; chromeTheme.js נשאר owner של Navbar/Footer chrome; worlds.js נשאר owner של צבעי עולם/סיווג סמנטי; אין לערבב את שלושת התחומים.\\n5. MIGRATION: אין mass restyle עיוור. מעבירים קודם רכיבים משותפים ו-Golden Cases; legacy נשאר עד redesign/audit. צבע מקומי מותר רק כשהוא נושא משמעות סמנטית בעלת owner מפורש או בתוך legacy self-contained שלא הוכנס למיגרציה.\\n": "4. OWNERSHIP: Design V2 governs web controls and chrome through src/lib/paletteTokens2029.js and src/lib/palette2029.js. World classification colors stay with worlds_color_law and src/lib/worlds.js. Protected artwork stays with Brand Core.\\n5. MIGRATION: change shared components and Golden Cases first. A local color requires an explicit semantic owner. Legacy is retired.\\n"}'),
  ('legacy_content_protocol', 2, 'abcf62d2-24e6-4903-a47e-1128848b68f6', '4260c2759e89ce87aa01f5f36becf836', false, 'project_codex.publishing_conventions', '{"research_intake_foundation_contract_law@13": "research_intake_foundation_contract_law"}', 'במשימה שמצריכה שמירת מקור קוראים את הגרסה הפעילה של research_intake_foundation_contract_law לפי המזהה.', null, '{}'),
  ('ai_analyze_contract', 3, '88e8ce71-55d9-f3f4-bcff-20b6d8cc09b9', 'b3d81d6f4fd9f49b9e3267b0c28491f2', true, 'system_suggestions_law', '{}', '', null, '{"getAiAnalysis ב-src/lib/supabase.js": "getAiAnalysis ב-src/lib/supabaseApi2029.js"}'),
  ('deploy_on_request', 4, '0092c6c7-18a3-4ec9-9d2c-78a23e3f4185', 'ec91ef8985c2be49afb2bed2309b9cbb', false, 'deploy_on_request', '{}', '§10 — פריוויו מוגן לצורך בדיקת שינוי. אחרי אימוץ סעיף זה, בקשת פיתוח או בדיקה מצוריאל מאפשרת לסוכן שהוקצה למשימה ליצור פריוויו בלי אישור נפרד לכל יצירה, רק כשכל התנאים מתקיימים יחד:
1. אותו פרויקט, ענף מבודד בבעלות מאומתת וקומיט מדויק שנבדק. יעד Preview בלבד. אין מיזוג, קידום, שיוך דומיין ציבורי, שינוי הגדרות או הפעלת תהליך שכותב לייצור.
2. לפני יצירה מאמתים שהגישה מוגבלת לבעלי גישה מורשים, ושגם הבנייה וגם זמן הריצה מבודדים. משתמשים בנתונים סינתטיים או ציבוריים מאומתים ובשירותי בדיקה קיימים בלבד. אין גישה למסד, לחשבונות, ל־Storage או לסודות של ייצור ואין שליחת מידע פרטי, הודעות או אירועי מדידה חיים. הגנת כניסה לבדה אינה ראיית בידוד.
3. בודקים פריסות קיימות לפי פרויקט, ענף, SHA ותצורה. משתמשים שוב במועמד מתאים שכבר מוכן, וממתינים למועמד שכבר נבנה. הגבול הוא בנייה אחת במקביל בכל הפרויקט, כולל כל הענפים, המשימות והסוכנים. משתמשים בחריג רק אם קיימת הוכחה לאכיפה אטומית משותפת לכל יוצרי הבניות ולספירה של עד שתי יצירות למשימה בחלון נע של 24 שעות. בדיקת רשימה לפני יצירה לבדה אינה מונעת מרוץ. אם אין הוכחה, משתמשים בבדיקה המבודדת הקיימת ועוצרים יצירה. בנייה שנכשלה נספרת. אין ניסיון חוזר אוטומטי או רכישת מכסה.
4. לאחר הבנייה מאמתים יעד, מקור, READY והגנה על נתיב התצוגה מכל כתובת שמשמשת לבדיקה. אין קישור עוקף, אסימון שיתוף, הורדת הגנות בוטים או פתיחה לציבור. חריגה, תקציב או בידוד שאינם ניתנים לאימות עוצרים את היצירה. פונים תחילה לבדיקה המקומית או ל־QA המבודד הקיים.
5. מיזוג, פריסה חיה, רולבק, alias, שינוי מסד, הרשאות, דגל או הגדרת אבטחה דורשים אישור מפורש לפי §1. הוראת עצירה או איסור פריסה במשימה גוברים גם על פריוויו. מדווחים לצוריאל את הקומיט, היעד, הראיות ותוצאת הבדיקה.', null, '{"flag or protected Preview (exact statement/version)": "flag (exact statement/version). A protected Preview is governed only by §10; outside its conditions hold for a separate decision"}');

-- Reviewable, reversible edits to the two existing codex bodies. The full body hashes guard unrelated edits.
create temporary table codex_pointers(id bigint,slug text primary key,old_text text,new_text text,old_hash text,new_hash text) on commit drop;
insert into pg_temp.codex_pointers values
  (1, '_index', 'Public product language/visual language/typography/icons → SOD1820_DESIGN_CONTRACT_V1.md.', 'Public web-product visual language/typography/icons → SOD1820_DESIGN_CONTRACT_V2.md. Protected brand identity/artwork → sod1820_canonical_identity_law; spelling → brand_spelling_law; logo → logo_integrity_law. World classification colors → worlds_color_law (src/lib/worlds.js). Resolve each rule by its active ID.
- Work / ChatGPT / Codex / Claude: for a site check or visual change open docs/site-check-2029.md in the current repository. Follow the guest and isolated QA routes, and the relevant Design V2 acceptance cases.', 'fd0ac4629412ea51965cf9213fda18e2', '82cb954a4107f5c0b5b41b493d9d70b0'),
  (9, 'branches_deploy', 'A Preview deployment is created only as an explicitly approved, bounded action (CLAUDE.md rule 7: a protected Preview requires ZURIEL''s explicit approval), from an exact approved artifact head, never as production (`target=null`). Verify before sharing: source artifact known; Preview target; `READY`; requested route returns HTTP 200. Generate/share a protected Preview URL when Deployment Protection is enabled. Never merge or promote a preview carrier branch.', 'Protected Preview follows the active deploy_on_request and CLAUDE.md §0.4. Until the isolated Preview exception is active, obtain explicit approval for each creation. With the exception active, verify its scope, protection, isolation and quota before creating anything. Use the existing project, protected address and exact reviewed artifact. Keep custom domains unchanged. Never create or distribute an access-bypass link.', '8d87b8459f2fec3c25f9bf7cea443d3b', 'f1abe7e5bf1bd4769d867cbb2fd0a932');

-- Canonical human_gate stays work_log:<uuid>. Bind its explicit owner decision to
-- this complete ordered change set. An approved draft does not authorize a transition.
create function pg_temp.ref_e_fingerprint() returns text language sql stable as $$
  select encode(sha256(convert_to(jsonb_build_array(
    (select jsonb_agg(to_jsonb(r) order by family) from pg_temp.ref_changes r),
    (select jsonb_agg(to_jsonb(p) order by slug) from pg_temp.codex_pointers p)
  )::text,'UTF8')), 'hex')
$$;
do $decision$
declare
  approval text := nullif(current_setting('sod337.owner_approval',true),'');
  direction text := current_setting('sod337.operation');
  fingerprint text := pg_temp.ref_e_fingerprint();
  verb text := case direction when 'apply' then 'החלה' when 'rollback' then 'חזרה' end;
begin
  if approval is null then raise exception 'missing owner change approval'; end if;
  if approval !~ '^work_log:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'invalid owner decision reference';
  end if;
  if verb is null or not exists (
    select from public.work_log_current w where w.id=substr(approval,10)::uuid
      and w.from_actor='ZURIEL' and w.task_key='337-retired-refs-20261130'
      and w.release_authorization_state='EXPLICIT_AUTHORIZED_BY_ZURIEL'
      and w.archived is not true and w.superseded_by_id is null
      and w.assignment_scope='337/E/'||direction||'/'||fingerprint
      and w.dispatch_context->>'authorized_phrase'='אני מאשר '||verb||' במסד של חבילה ה׳ '||fingerprint||' בלבד'
      and position('deploy_on_request' in concat_ws(' ',w.topic,w.what_we_did))>0
  ) then raise exception 'missing exact owner decision for 337/E/%/%',direction,fingerprint; end if;
end
$decision$;
