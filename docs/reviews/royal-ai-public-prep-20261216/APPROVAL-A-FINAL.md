# חבילת אישור סופית אחת · חבילה א׳ · שיקום קריאת השם

TO=ZURIEL · משימה `royal-ai-public-prep-337-20261216` · 17.12.2026 · המשך למסירה `77178fa2`. הכרעת ZURIEL: המועמד הממוקד `d235492a` (נרשם; הכרעה בבחירת מועמד אינה אישור פריסה).
**אין אישור פריסה. לא נרשמה שורת `ZURIEL_APPROVAL_RECORDED` (נבדק ביומן: 0 שורות כאלה למשימה). לא הוחל SQL, לא נפרס Edge, לא שונה דגל, הרשאה או Production.** היקף: חבילה א׳ בלבד. הבינה המלכותית (חבילה ב׳), המעטפת, הדגלים והפתיחה לציבור נשמרים לשלבים הבאים ואינם כלולים.

נוהל: `deploy_on_request` v6 · `inter_agent_coordination_law` v22 · [נוהל חבילת האישור](../approval-337-20261214/README.md). פירוט הצעדים והראיות: [APPROVALS.md §1](APPROVALS.md) · `package-a/plan-a.json` · `package-a/SHA256SUMS`.

## 1. שער תיאום הבעלות (נקרא חי ב־17.12.2026, לפני כתיבה)
| בדיקה | תוצאה |
|---|---|
| שורות יומן חדשות מאז `77178fa2` (8 שורות של GPT) | כולן פסיביות (`NO_CLAIM`), משימות `number-expression-design-337` ו־`ANALYTICS_337_20261129`; **אף אחת אינה מזכירה** `ai-analyze`, קריאת השם, הסליקה או חוקי המכסה/החוזה |
| בעלות על קבצי הסליקה (`settlement-337`) | ללא שינוי ב־`main` מאז `8b42dcbd8`; לא נערכו על ידינו (הצעד א2 משתמש בהם כפי שהם) |
| PRs פתוחים | 3 בלבד (#1700, #1701, #1706), ללא נגיעה ב־`ai-analyze` או בסליקה |
| `origin/main` | `b9a90ea0cd79d46d3f9edac9897ba0a5afe9f73b`, זהה לבסיס החבילה |
| ענף | `claude/eloquent-einstein-xskxgw`, docs בלבד, 0 הפרש קוד מול `main` |
| שער הסגירה המקומי | מצב דיווח; ייצוא היומן הממוקד עדיין `COORDINATION_UNVERIFIED` (נקרא ישירות מ־`work_log` ב־SQL, לא דרך `--worklog-query`) — לפני צעד חי רץ `--worklog-query --focus --package` ו־`--start --cache --refresh` |
| מנהל ביצוע | CLAUDE יחיד (`e62cf543`); אין כותב מקביל |

## 2. רענון מצב חי (קריאה בלבד, 17.12.2026)
| פריט | נקרא | משמעות |
|---|---|---|
| `ai_quota_law` / `ai_analyze_contract` | v4 פעילים; md5 `cec7a326…` / `27cfe2da…`, אורך 3688 / 5106; אין v5 ומעלה | בדיוק הנחת הבסיס של א1.1/א1.2 |
| `deploy_on_request` / `inter_agent_coordination_law` | v6 / v22 פעילים | החבילה תקפה לפי נוהל זה |
| `name_reading_hold_v1`, `name_reading_finish_v1`, `ai_usage.name_holds` | 0 / 0 | בדיוק מצב ההתחלה של א2 |
| `lock_name_reading` / `lock_raziel_site` | `enabled=true, mode=all` ושניהם | ללא שינוי; `lock_royal_ai` לא קיים (חבילה ב׳) |
| Edge `ai-analyze` | v96 פעיל, `verify_jwt=true`, `ezbr_sha256` `2c22add6…0a8b` | אותה גרסה שנקראה במסירה הקודמת. **תוכן הקוד (`7353b3e4…`) לא נקרא מחדש בסבב זה** — נקרא מחדש מיד לפני א3 (ראו §4) |
| alias `sod1820.co.il` | `dpl_2A1UJdocSz2EViEyepL44ZDDroy7` | פריסת החזרה/הגיבוי; לא יזוז (`domains: []`) |

## 3. אימותים מקומיים על הקבצים הקפואים (17.12.2026; ללא CI וללא ספק חי)
* `SHA256SUMS`: 0 אי־התאמות (19 קבצים). `plan-a.json`: `checkPackage` ⇒ `ok:true`, צעד ראשון, digest `4b4e4f8760e7953f5211e6893fc43a433ef2d9c9ecfe58f7cd7a16da44a082e3`.
* `assemble-focused.mjs` משחזר את `d235492a…b676` (676,046 בתים) מהקובץ החי המקובע + `focused-from-live.patch`.
* `name-reading-server-2029` מול המועמד הממוקד: **34/34 PASS** (כמשתמש `postgres`; כ־root 33/34 בגלל `initdb`).
* מחולל ההשוואה: **45 מקרים, 41 זהים לחי, 4 הפרשי חוזה צפויים** (ארבע עדשות השם בלבד).
* שומר החוזים בסביבה נאמנה: א1.1+א1.2 מתקבלים; החזרה היא קדימה (v6 = תוכן v4), כי הפעלה מחדש של `ai_analyze_contract` v4 נדחית.
* מה **לא** נבדק: CI, `npm run build` על העץ הסופי, דפדפן, קנרית, ספק חי, ומול המסד החי (רק קריאה). אין בהם שינוי לקוח.

## 4. החבילה לאישור (ארבעה צעדים, לפי הסדר; כשל עוצר את התלויים)
| צעד | סוג | יעד | קובץ ← SHA256 | חזרה |
|---|---|---|---|---|
| א1.1 | sql | `nodes` · `ai_quota_law` v4→v5 | `a1-ai-quota-law-v5.sql` ← `7733f3c9e30d3f34a01de60b2eed84b8b92e6620148956e1298d657be796102c` | `…v5.rollback.sql` ← `a21f7e161a89d8bf4e309b4d18cfbbb610c4436566f675de4d2ee12cfe261ba9` (v6 = v4) |
| א1.2 | sql | `nodes` · `ai_analyze_contract` v4→v5 | `a1-ai-analyze-contract-v5.sql` ← `951609897ec85e40878b7307933e9bca50cd500c084b49e18768ff13b447cc2a` | `…v5.rollback.sql` ← `d200632e2d41242d17e52ac48c656e0c55044a7d3729202e1f6cf5a4e540e375` (v6 = v4) |
| א2 | sql | `ai_usage.name_holds` + `name_reading_hold_v1` + `name_reading_finish_v1` | `settlement-337/apply.sql` ← `d921a781b34bee5c075c80a969c8cb6976d990a70fdaa1a004802eb145e6dddb` | `settlement-337/rollback.sql` ← `6bc998c884379345d9701fa7e134e30a3c2a051000d4897b0c5d7b1409764bef` (מסרב בנוכחות שריון) |
| א3 | edge | `ai-analyze`, `verify_jwt=true` | `candidate-ai-analyze-focused.index.ts` ← `d235492a59902f829d7f5698ddb094e94d593d3171f93285520269415efcb676` | `rollback/ai-analyze.v96-live.index.ts` ← `7353b3e42cbdc71f006a55eeb83fc2ccc3c5133d2195f8e4ffc4a864e2b20fa0` |

`rollbackOn: null` · `domains: []` · בסיס `b9a90ea0cd79d46d3f9edac9897ba0a5afe9f73b` · גיבוי Production `dpl_2A1UJdocSz2EViEyepL44ZDDroy7` · קבלה: `package-a/ACCEPTANCE-A.md` ← `8b02aa48eb8c7fe7b8e3589d160106d38f65937c91035d2534e7cee8a733e504` (שדה `acceptance`).

**תנאי בדיקה בכל צעד לפני הביצוע** (ללא שאלה חוזרת, לפי §0.4): רענון יומן ובעלות; גרסת היעד תואמת את הנקרא כאן (v4/v4, אין פונקציות ההחזקה, Edge v96 עם תוכן `7353b3e4…` — נקרא מחדש מיד לפני א3); גיבוב הקובץ זהה ל־`SHA256SUMS`; `--declare` בשער הסגירה. סטייה בכל אחד = עצירה ודיווח.
**אחרי א3:** קבלה א4 לפי `ACCEPTANCE-A.md` (A1–A3, A6, A7, B1–B8: ארבע קריאות שם אמיתיות כמנהל, עלות רשומה, `lock_name_reading` נשאר נעול, גרסת הקוד החי = גיבוב המועמד), ורישום תוצאה ביומן. כשל ב־A1/A2/A7/B6 = עצירה, דיווח וחזרה לפי העניין.
**מגבלת היקף ידועה:** קריאת השם פתוחה אחרי הפריסה **למנהל בלבד** (הדגל נעול). אין פתיחה לאורחים או לרשומים ואין שינוי מכסת `:n`.

## 5. מה אינו בחבילה ואינו מאושר
מיזוג ל־`main`; פריסת Production או שינוי alias; דגלים (כולל `lock_name_reading`); כל פעולת ב׳ (`royal_depth_v1`, `lock_royal_ai`, `:r`, תקציב 10/300 ₪, אות המשך, שמירת תשובות מלאות, משוב); סוד החתימה; `claude-fable-5-1` (אין מחיר מאומת); הצעת GPT לשתי קריאות ליום; מחיקה בלתי הפיכה; שינוי לקוח או מעטפת.

## 6. נוסח האישור המבוקש
"מאשר חבילה א׳ בלבד: ארבע הפעולות לפי הסדר, ההיקף והגיבובים שב־`APPROVAL-A-FINAL.md` (digest `4b4e4f8760e7953f5211e6893fc43a433ef2d9c9ecfe58f7cd7a16da44a082e3`), בסיס `b9a90ea0cd79d46d3f9edac9897ba0a5afe9f73b`, עד <UTC, עד 72 שעות>, מנהל יחיד CLAUDE, ללא שינוי דגלים, ללא פתיחה לציבור, ללא הרחבה." הציטוט חייב להתחיל במילת אישור. רשומת `ZURIEL_APPROVAL_RECORDED` תיכתב רק אחרי קבלתו ובהתאם לנוהל.
