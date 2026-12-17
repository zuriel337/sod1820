# הצעה — בעלים מרכזי יחיד להעדפות משתמש בענן

**מצב: הצעה. אין SQL, אין מיגרציה, אין כתיבה. כל סעיף SQL להלן הוא טיוטה שלא הורצה.**

## ממצאי קריאה (DB, קריאה בלבד, 17.12.2026)
- אין בעלים של העדפות ממשק בענן. מצב מקומי בלבד.
- `profiles` (PK `user_id`; credits/xp/tier; `hidden_widgets` מערך): מדיניות קריאה לבעלים בלבד, אין מדיניות כתיבה ללקוח (כתיבה דרך RPC). **מועמד להרחבה.**
- `user_research` — מצב Research OS; לא לערבב. `notification_prefs`, `contributors.dossier_settings`, `ai_style_profiles` — תחומים אחרים.
- חוקים קרובים שייבדקו לפני החלה: `identity_architecture_law`, `person_foundation_contract_law` v6, `platform_tiers_law` v6, `graph_privacy_foundation_law`, `raziel_group_privacy_law`.

## המלצה: EXTEND `profiles`
עמודות: `preferences jsonb not null default '{}'`, `preferences_rev int not null default 0`.
גישה רק דרך RPC (`security definer`, `auth.uid()`):
- `get_my_preferences()` → `{prefs, rev}`
- `set_my_preferences(patch jsonb, base_rev int)` → מאמת מפתחות מול allowlist בצד שרת, דוחה מפתח/ערך לא מוכר, מחזיר conflict כש־`base_rev` ישן (מיזוג לפי מפתח, האחרון מנצח, הלקוח מקבל את התוצאה).
- `reset_my_preferences(keys text[] default null)`.

הצעה חלופית (פחות מועדפת): טבלה חדשה `user_preferences`. מצריכה הצדקת תחום חדש מול `EXTEND_EXISTING`; נבחרת רק אם `profiles` נתפס כשייך לתחום אחר בבדיקת הבעלים.

## Allowlist ראשוני
`experience_mode`, `lighting` (light/parchment/dark/auto), `language`, העדפות נגישות (תנועה מופחתת, גודל טקסט, ניגודיות), `visualization_quality`, `layout_mode` (מצבי פריסה), מסילות מוצמדות. **לא נשמר:** לחיצות, חיפושים, מסע חיים, מידע רגיש, כל דבר פרטי בכתובת או בטלמטריה.

## עקרונות
1. **Local-first:** אורח ומחובר מקבלים את אותה חוויה מקומית; נגישות/חוויה/תאורה פתוחים לכולם (84fa8a18). סנכרון ענן למזוהים בלבד.
2. **כתיבה מושהית (staged/debounced)** — לא כתיבה לכל שינוי; לא ברקע בכל גלילה.
3. **RLS** על שורת הבעלים בלבד; אין קריאת צד שלישי; אין מטמון ציבורי; ניקוי בהחלפת חשבון ויציאה.
4. **איפוס** מפורש למפתח ולכול.
5. **מיגרציית `hidden_widgets`** — מאוחרת, נפרדת, באישור נפרד.
6. נראות פעולה (Operation Visibility Law) לשמירה וטעינה.
7. בדיקות: RLS (own-row), allowlist, revision conflict, reset, אי־דליפה לנתיב ציבורי.

## טיוטת SQL — **NOT RUN**
```sql
-- DRAFT — NOT EXECUTED
alter table public.profiles
  add column if not exists preferences jsonb not null default '{}'::jsonb,
  add column if not exists preferences_rev integer not null default 0;
-- RPCs get_my_preferences / set_my_preferences / reset_my_preferences:
-- security definer, set search_path = public, key allowlist enforced in-function,
-- revoke all from public; grant execute to authenticated.
```
הגוף המלא של ה־RPC נכתב ונבדק רק אחרי אישור כיוון הבעלים, כולל `get_advisors` אחרי ההחלה.
