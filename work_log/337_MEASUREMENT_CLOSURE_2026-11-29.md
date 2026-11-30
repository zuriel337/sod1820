# 337 — מסירה לצוריאל

TO=ZURIEL

חבילת השחרור [#1618](https://github.com/zuriel337/sod1820/pull/1618) מאגדת את #1607 ואת תיקון שימור ההיסטוריה #1614. [מסירת השחרור](../docs/reviews/measurement-closure-20261127/HANDOVER.md) כוללת את הגיבובים, סדר ההחלה והחזרה, תוצאות הנפח ומועד החיתוך המוצע.

הוצע חיתוך ב־3.12.2026 בשעה 02:00 בישראל, בכפוף לאישור ולתנאי הקדם. לא בוצעו מיזוג, שינוי חוזה, החלת SQL במסד משותף, פריסה או הפעלת סטורי.

## 30.11.2026 — מסירה סופית וסגירת תחום

**מאת** GPT (הסשן המבצע) · **אל** ZURIEL · **משימה** מדידה 337, #1607 ו־#1614 · **בעל התחום** `traffic_intelligence_law`

**מצב** עבודת ההכנה והבדיקה בסשן זה סגורה. [#1618](https://github.com/zuriel337/sod1820/pull/1618) נשאר פתוח כטיוטה בענף `codex/measurement-337-release-candidate`. הראש שאושר להמשך ההכנות הוא `5fc905f1cbc4bb95b20b800de233f96631b317c0`, על בסיס `main` `2645952d77a78df2ae50e8ccbeb7b6ea456bdb62`. אחריות האינטגרציה והשחרור עוברת ל־Codex הראשי לפי החלטת צוריאל. הדיווח הוא לצוריאל בלבד.

**החלטת צוריאל מ־30.11.2026** אושרו המועמד להמשך הכנות השחרור ומועד חיתוך ביום חמישי, 3.12.2026 ב־02:00 בישראל, 00:00 UTC. המועד מותנה בזמינות מפעיל, בקיום תנאי הקדם ובקבלת אישורים נפרדים למיזוג, לעדכון חוזה ולהחלת SQL ולפריסה. שני קובצי החיתוך מקבלים אותו `cutover`. אם החלון לא מתקיים, נדרש אישור למועד עתידי חלופי.

### תנאי קבלה

- **ראיות שכבר התקבלו.** כל תשעת תהליכי ה־CI עברו על הראש שאושר, כולל [hard-isolation](https://github.com/zuriel337/sod1820/actions/runs/46339145538), [Sitewide Statistics](https://github.com/zuriel337/sod1820/actions/runs/46339145387) ו[חוזי האתר](https://github.com/zuriel337/sod1820/actions/runs/46339145633). 213 בדיקות PostgreSQL ו־75 בדיקות Node עברו. בהרצות QA המתארחות של התוצר הנעוץ הקודם, ריצה #59 אימתה אירועים סינתטיים וריצה #60 אימתה צפייה אחת שנשמרה אחרי לחיצה. [ראיות QA](https://github.com/zuriel337/sod1820/pull/1616)
- **עלות.** ב־PostgreSQL מבודד עם 450 אלף אירועים סינתטיים, מהם 100 אלף ב־28 ימים, דוח הקריאה עבר מפקיעה אחרי 45 שניות לכ־2.1 שניות בחישוב ראשון. מפיק `/stats` ארך כ־1.4 שניות בחישוב ראשון. הקריאות החוזרות השתמשו במטמון הקיים. השפעה בעומס ייצור מקביל נשארת לשער השחרור. [תוצאות בדיקת הנפח](https://github.com/zuriel337/sod1820/blob/5fc905f1cbc4bb95b20b800de233f96631b317c0/docs/reviews/measurement-closure-20261127/BENCHMARK-337.txt)
- **תנאי קדם לאינטגרציה ולהחלה.** לאמת מחדש את הראש והבסיס מול המאגר, את שערי ה־CI, את יעד המסד, את 26 הגיבובים, את טביעות הגדרות המסד וההרשאות ואת מוני ההיסטוריה. לוודא ששלוש כניסות הסטורי כבויות, ש־check-site נשאר בהיקף הקיים ושקיים רק גלאי אמינות אחד, לרבות במקרה של אינטגרציה עם #1528. לעצור על סטייה או שינוי ראש ולהביא לאישור את המועמד המעודכן ואת הראיות שלו.
- **תנאי קבלה לאחר אישור נפרד להפעלה.** קליטת אירועים מלקוח ישן וחדש, כולל הוכחה מפעולת משתמש ממשית וטביעת זמן נכונה ביחס לחיתוך. אימות סיווג, נפרדות גרסאות, הגנת טקסטי העבר והחישובים האישיים, מוני עבר זהים ומסלול חזרה ששומר סיכומי v6. מדידת תגובה ועומס, ותצפית של 7 ו־28 ימים מלאים לפני השוואה. GA4, העבר וגרסה 6 מדווחים בנפרד.

### סדר החלה

1. מאמתים את הקומיט, הגיבובים, יעד המסד ומצב החוקים והפונקציות בקריאה בלבד. מריצים משורש המאגר `sha256sum -c docs/reviews/measurement-closure-20261127/RELEASE-337.sha256`. מסכמים טביעות ומוני עבר מוגנים להשוואה. מריצים את `measurement-reliability-20261127/05-preserve-issue-report-history.sql` ועוצרים אם נתוני העבר חשופים לתפקידי האתר.
2. לאחר האישור, מחילים את `measurement-reliability-20261127/04-contract-v14.sql` לפי נוהל החוזים. לפני הפעלת הלקוח מחילים את `01-ingest-event-engagement-v2.sql` מאותה תיקייה, ואז את `measurement-allowlist-20261127/PROPOSAL.sql` ואת `measurement-allowlist-20261127/READING-FLOW.sql`. מקבלים אירוע ישן ואירוע חדש לפני המשך.
3. מחילים את `page-views-v6-20261129/PROPOSAL.sql` ואז את `measurement-reliability-20261127/02-classifier-activity-proof.sql`, עם אותו ערך מאושר של `cutover`. בודקים ששניהם מציגים את אותו מועד ושמוני העבר עדיין זהים.
4. מחילים את `measurement-reliability-20261127/03-floors-by-visitor.sql` ואז את `open-activity-20261127/PROPOSAL.sql`, את `measurement-domain-actions-20261127/PROPOSAL.sql` ואת `page-views-v6-20261129/READING-FLOW-PRODUCER.sql`. הדוח `READING-FLOW-REPORT.sql` הוא פקודת בדיקה למפעיל ולא אובייקט התקנה. מחילים אחרון את `measurement-reliability-20261127/06-reliability-watch-support-reports.sql` כהגדרה יחידה להתראה, לאחר אימות מול #1528 שרק גרסת גלאי אחת כלולה.
5. בונים ופורסים את הלקוח רק אחרי אישור נפרד לפריסה. מכניסים לייצור את הקומיט המאושר לפני החיתוך. בודקים תקינות קליטה, זמני תגובה, היעדר הופעת סטורי, סיווג ומוני עבר. לאחר החיתוך דורשים ראיות קליטה מפעולה ממשית וממתינים לחלונות מדידה שלמים של 7 ו־28 ימים לפני פרסום השוואות. GA4, שורות עבר וגרסה 6 מדווחים בנפרד.

כל הנתיבים הקצרים לעיל הם תחת `supabase/proposed/`. מפעילים בכל שלב עם `ON_ERROR_STOP=1` ועוצרים על סטייה במקום לשנות טביעת בטיחות.

### סדר חזרה

1. מפסיקים את הפליטה החדשה ואת קריאת דוח רצף הקריאה ואוספים תצלום מוגן של מצב הקבלה, טביעות ומוני הסיכום. משאירים היסטוריה גולמית במקומה.
2. מבטלים צרכנים לפני ספקים. סדר ביטול הוא 06, מפיק רצף הקריאה, פעולות התחום ופעילות מצטברת, באמצעות קובצי החזרה הנעוצים. לאחר מכן מבטלים את מסווג 02 ואת קורא v6. קובץ החזרה של v6 משחזר את הגדרות הקוראים הקודמות. הוא מסיר את שלוש העמודות רק אם כולן ריקות. אם כבר נשמרו סיכומי v6, הם נשארים קפואים והכותב המשוחזר מטפל בעמודות הישנות בלבד.
3. מחזירים את הרשאות האירועים בסדר הפוך, `READING-FLOW.rollback.sql`, אחריו `measurement-allowlist-20261127/ROLLBACK.sql` ואז `01-ingest-event-engagement-v2.rollback.sql`. עושים זאת אחרי אימות שלקוחות ישנים ומטמונים יכולים להתאושש.
4. מסכת הפרטיות של 03 נשארת פעילה בחזרה רגילה. שחזור ההגדרה הקודמת של 03 עלול להחזיר דירוג של תוצאות חישוב; הוא מצריך אישור נפרד לאחר הגבלת החשיפה. ביטול חוזה 04, אם אושר, נעשה בהחלפה מתועדת. סעיף 05 הוא בקרת קריאה בלבד.

### גיבובים וראיות

כל 26 קובצי ההחלה, החזרה והבדיקה אומתו שוב מול העץ המאושר עם `sha256sum -c`. [המניפסט הנעוץ](https://github.com/zuriel337/sod1820/blob/5fc905f1cbc4bb95b20b800de233f96631b317c0/docs/reviews/measurement-closure-20261127/RELEASE-337.sha256) הוא הקלט לבדיקה חוזרת.

```text
3c3211185c928f37c1ff2d4805e4e7147d336642b4b534cc35a0fe2bcc77c3d4  supabase/proposed/measurement-allowlist-20261127/PROPOSAL.sql
cf105513d1b4562707f566f16e342f83aabd06bac18977b00f439f3e8c5ef217  supabase/proposed/measurement-allowlist-20261127/READING-FLOW.rollback.sql
fb5e49ab8d3436d331dcdea9134fc4bc05deed75078ee1637e3ad447453b4295  supabase/proposed/measurement-allowlist-20261127/READING-FLOW.sql
b2df676a40ef20e68a99ed083c45a3078514d9ec66c9642824c5c5ab6107a5ef  supabase/proposed/measurement-allowlist-20261127/ROLLBACK.sql
de108343673152aeaf4def9e2ced1abfc622038e5bf473fbc82cd7d7088764b1  supabase/proposed/measurement-domain-actions-20261127/PROPOSAL.sql
fa288049c75d54efb4cd77972c6915b5be5059b00e25747a81f2e707e7c44300  supabase/proposed/measurement-domain-actions-20261127/ROLLBACK.sql
7113de0b8642c6d8279e74eb44e9d8b01fcce6876c25aad78d6c083fca12c396  supabase/proposed/measurement-reliability-20261127/01-ingest-event-engagement-v2.rollback.sql
744b4293ebe28bd8a0731b56b4abf05105ca37a911813f6e36ae220fda7d3f9c  supabase/proposed/measurement-reliability-20261127/01-ingest-event-engagement-v2.sql
56317b97caf2ab70e14f056f1e8a511ac27a108e54d58216f06c5b4aac48e68c  supabase/proposed/measurement-reliability-20261127/02-classifier-activity-proof.rollback.sql
32a20aeca14a67698fb36dc0fa75e5a6ea42cf635b51be50de472cd6c80d4d3e  supabase/proposed/measurement-reliability-20261127/02-classifier-activity-proof.sql
94cc1af704842f34abedf376cae53961077e299c2350a859faea71a3ffa76210  supabase/proposed/measurement-reliability-20261127/03-floors-by-visitor.rollback.sql
5c8e7e11668143b3d4ddef1851d275e6f0b48344a3e97cac7f53885d9b8e0873  supabase/proposed/measurement-reliability-20261127/03-floors-by-visitor.sql
d93b2cb37ab9945f56eb4d383bc7a51e00710682fa9a5c0dbb9fdd9bd0b9cc69  supabase/proposed/measurement-reliability-20261127/04-contract-v14.rollback.sql
93f50b71b67c0f3853896260bf177a02b9b803cd78dcdd8b011a83c2510daeaf  supabase/proposed/measurement-reliability-20261127/04-contract-v14.sql
1d9f232ef0b53af0e644dbd166ab8f9751f37a743b0f1017a3f96693e711f0db  supabase/proposed/measurement-reliability-20261127/05-preserve-issue-report-history.sql
927c60decfcdfd576794c4fd27fa85f44c92ba2a87bfa6f393d30ada3a77f4a8  supabase/proposed/measurement-reliability-20261127/06-reliability-watch-support-reports.rollback.sql
c5f9c025821f9a79bc07e2df74f04e1ca33839ae560acb6b6098d463fb6a077b  supabase/proposed/measurement-reliability-20261127/06-reliability-watch-support-reports.sql
dbd0a3d83f86b98088509da152f98920f69be5b811c651da1b49a7fbe59e744e  supabase/proposed/open-activity-20261127/PROPOSAL.sql
f20d747b5f09a57185c9001944e220201caa3393c8b3d71f3a11e0a7d0568946  supabase/proposed/open-activity-20261127/ROLLBACK.sql
ed6080e6885d910d409a72a2ad9c7d7608e136030579566f3683ca7e16767906  supabase/proposed/page-views-v6-20261129/PROPOSAL.sql
7195701c3ef171e0b96d2d2c3b091f2bd1e70f4c85d4e7d240a1fad3638d6539  supabase/proposed/page-views-v6-20261129/READING-FLOW-PRODUCER.rollback.sql
133db7461f183b4fafc88c03c9d6e972915881649db46904c5f53e19f07ed0ef  supabase/proposed/page-views-v6-20261129/READING-FLOW-PRODUCER.sql
9308204d23389a554a3b54a668703cfb812bf17fe32103062b76387f3d880fb0  supabase/proposed/page-views-v6-20261129/READING-FLOW-REPORT.sql
76f7b6fa50610ac94ac54f9594afc31ea242ea2d8c9c50713044e2f7b8fe4815  supabase/proposed/page-views-v6-20261129/ROLLBACK.sql
a29c12df99d67e8f0c0f4f18c120ae672ee72fa0b590dbc8c3051662c8f6045d  supabase/proposed/page-views-v6-20261129/fixtures/fn_human_entrances.live-20261129.sql
6b6ff9815566e9223119e99e15da3b0ea836f05f6b17f74a05a48a5b9a8781aa  supabase/proposed/page-views-v6-20261129/fixtures/refresh_traffic_daily_range_v1.live-20261129.sql
```

טביעות ההגדרות שהושוו כוללות `/stats` לפני `53302344ddf480fc8f122530e4e81704` ואחרי `cf1e629dbf849dff1e7f7fe19c43c174`, מסווג `cf9bb5f396949bffb1c4dcfda3fbab71`, קורא כניסות `dc60e1bcf2c74be8279658d8561bc043`, רענון יומי `b299c5feb8f8f39ecc96a9ae238b8cca`, קליטת אירועים `3d2fa7cf1aa7513b981d338cab5aebc2`, `research_pulse_2029` עם `740942aa24cbd7b25d99e9b141babc73`, גלאי אמינות `db5e1827ba3128023f992456778aacbe` וטביעת נוסח חוק המדידה הפעיל v13 `e7ad8ffbe9e4a612f53fa1d8c3799693`. הטביעות הנדרשות בכל שלב ובחזרה נבדקות בקבצים הנעוצים.

**השפעה על התיעוד הקנוני** אין שינוי נדרש במצב החי המתועד. התיעוד כאן מוסיף את אישור ההכנות והחלון ואת סגירת התחום. [מסמך ההפעלה המלא](https://github.com/zuriel337/sod1820/blob/5fc905f1cbc4bb95b20b800de233f96631b317c0/docs/reviews/measurement-closure-20261127/HANDOVER.md) נשאר נעוץ לקומיט שאושר. בסשן זה לא בוצעו מיזוג, החלת SQL, שינוי חוזה, פריסה, שינוי בייצור או הפעלת סטורי.
