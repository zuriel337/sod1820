-- APPLIED 24.12.2026, 15:33 UTC, with ZURIEL's approval. Kept as evidence; the version gate refuses a second run.
-- Step 1, part A: graph_privacy_foundation_law v2 and writer_material_home_law v8. A new version is a new row; the previous version stays, inactive, unchanged.
begin;
set local lock_timeout = '5s';
do $run$
declare r record; v_text text; v_n int;
begin
  for r in select * from (values
    ('graph_privacy_foundation_law', 1, '162ac7dd-0b22-434e-ac70-10c2ac7bf84b'::uuid, '0906daacf686ea9b815060143691bd63', '🔒 Graph Privacy Foundation Law v2 — ממתין אינו פרטי', 'WAITING_IS_NOT_PRIVATE', $g$[UPDATE · WAITING IS NOT PRIVATE · אישור ZURIEL, 24.12.2026]

10. העולם הוא מרחב מחקר ציבורי במהותו. חומר שממתין לעיבוד, לאימות, לאישור או לשילוב בעץ אינו פרטי בשל כך,
    ואסור להציגו, לספור אותו או לסווג אותו כפרטי.

11. פרטי הוא רק חומר שיש לו סיבת פרטיות רשומה (private_reason), מתוך רשימה סגורה:
    מידע אישי · מסע החיים · מקור חסוי · שיחה פרטית · בקשת הסתרה.
    חומר עם סיבה אינו יכול להיות ציבורי. המסד אוכף זאת על כל כותב, אדם או אוטומציה.
    הוספת סיבה והסרתה הן החלטה של ZURIEL. בספק אם חומר הוא אישי, הוא נשאר סגור ומובא להחלטה.

12. שלוש שאלות נפרדות, ואף אחת אינה עונה על האחרת:
    האם זה פרטי (private_reason) · האם זה נפתח לציבור (privacy_scope, או status של הודעה) · היכן זה במחקר (קליטה, חישוב, אישור, עץ).
    ערך privacy_scope='private' בלי סיבה נקרא "טרם נפתח" בכל מסך. השם בעמודה נשמר לתאימות.

13. סיום הזמן בחלונית "עכשיו" הוא כלל תצוגה בלבד. הוא אינו מבטל את הערך המחקרי של ההודעה, את הרשאת הפרסום שלה או את הממצאים שיצאו ממנה.
    כיבוי מכוון של מקור הוא החלטה, ונבדק בנפרד מסיום הזמן.

14. §7 נשאר בתוקף: אין פתיחה אוטומטית ואין הסתרה אוטומטית. חומר קיים נפתח רק ברשימה מדויקת שZURIEL אישר, לפי מספר וטביעת אצבע,
    או בהחלטה שלו בחדר המפקדה. החלטה קבוצתית מותרת: עד 500 פריטים, אחרי תצוגה מקדימה, עם קבלה ועם אפשרות ביטול.

15. החלטת הסתרה מפורשת של ZURIEL גוברת על כל רשימת שחזור ועל כל סיווג מחדש.

16. קבוצת מקור נפתחת לציבור רק בהחלטה מפורשת עליה. עד אז החומר שלה גלוי בניהול בלבד, אינו נספר בציבור, ואינו נקרא פרטי.$g$),
    ('writer_material_home_law', 7, '5bc4dfe1-00e1-4307-8167-adfb42c8f977'::uuid, 'd05b1b2b60ffafd82b3c0f6803995cd2', 'Writer / Contributor Material Home v8 — Held means waiting', 'HELD_MEANS_WAITING', $w$[UPDATE · HELD MEANS WAITING · approved by ZURIEL, 24.12.2026]

46c. In §44.1 and §46, "HELD (private)" means: not shown to the public and waiting for a decision (channel_updates.status = 'intake').
     It is a stage, not privacy. A held item is private only when a private_reason is recorded (graph_privacy_foundation_law §11).
     Every fail-closed condition of §44-§46 stays as written: what was held is still held, and nothing is published by this clarification.$w$)
  ) x(rule, v, id, h, label, change, addition) loop
    update public.nodes n set is_active = false where n.id = r.id and n.type = 'rule' and n.rule_id = r.rule and n.rule_version = r.v and n.is_active and md5(n.description) = r.h;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception 'drift: % v% is not the approved base', r.rule, r.v; end if;
    insert into public.nodes(type, label, description, metadata, is_active, rule_id, rule_version, supersedes_version, depends_on, weight)
    select 'rule', r.label, rtrim(n.description, E'\n') || E'\n\n' || r.addition, (n.metadata - 'rule_guard') || jsonb_build_object('change', r.change, 'locked_at', '2026-12-24', 'human_gate', 'ZURIEL 2026-12-24', 'owner_check', 'EXTEND_EXISTING'),
           true, r.rule, r.v + 1, r.v, n.depends_on, n.weight from public.nodes n where n.id = r.id;
  end loop;
end $run$;
commit;
