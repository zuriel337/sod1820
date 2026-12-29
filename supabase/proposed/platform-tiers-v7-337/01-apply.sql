-- PROPOSED, not applied. platform_tiers_law v6 -> v7: the number page's analysis is open to every visitor; Raziel as a companion keeps its entitlement.
-- The text: docs/reviews/royal-foundation-library-337-20261223/LAW-V16-V5.md. It describes what the site already does (ZURIEL 23.12.2026, journal be58f8ad item 14; ai_quota_law v6).
-- No quota, flag, model, price or permission changes. v6 stays word for word as history. Needs ZURIEL's exact approval of this file's SHA-256, for one run.
-- Way back: 02-rollback.sql (a new version with v6's exact text: the rule guard does not let a retired version return).
begin;
do $v7$
declare v6 public.nodes%rowtype; v_text text;
begin
  select * into v6 from public.nodes where type = 'rule' and rule_id = 'platform_tiers_law' and is_active for update;
  if v6.rule_version is distinct from 6 or md5(v6.description) <> 'd083e1438f293baa67fe0858224241ec' or md5(v6.metadata::text) <> 'd78faa5342919e55d5b4c51781665cc3' then
    raise exception 'platform_tiers_law changed since it was read; read it again before applying';
  end if;
  v_text := v6.description || E'\n\n' || $text$v7 — ניתוח המספר פתוח לציבור (ZURIEL, 23.12.2026)

1. ניתוח הבינה בדף המספר פתוח לכל מבקר, במסגרת המכסות של `ai_quota_law` v6. סעיף 11 (v5), שדורש פרימיום לניתוח גימטריה, אינו חל עליו.
2. סעיפים 11, 12 ו־15 נשארים לשיחה ולניתוח של רזיאל כמלווה. זמינותו נקבעת ב־`site_flags_lock_law`, והוא סגור היום.
3. סעיפים 13, 14 ו־16 חלים על שניהם: הקלדה אינה מפעילה בינה, הניתוח מתחיל רק בפעולה מפורשת, ומנוי אינו משנה את אמת החישוב.

אין כאן שינוי מכסה, דגל, מודל או תמחור.$text$;
  if md5(v_text) <> '26c6793d1dbb74f18c8c3fda6dff69c7' then raise exception 'the new text is not the approved text'; end if;
  update public.nodes set is_active = false where id = v6.id;
  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
  values ('rule', '👑 Access & Entitlement Foundation v7 — ניתוח המספר פתוח לציבור, רזיאל כמלווה לפי זכאות', v_text,
    v6.metadata || jsonb_build_object('human_gate_v7', jsonb_build_object('by','ZURIEL','date','2026-12-23','journal','be58f8ad','scope','number page analysis is open to every visitor within ai_quota_law')),
    true, 'platform_tiers_law', 7, v6.depends_on, 6, v6.weight);
end $v7$;
commit;
