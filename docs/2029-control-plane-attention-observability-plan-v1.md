# בקרה פנימית וחיווי — מפת עבודה וקבלה

ב־G4 בודקים רישום של כל משטח, זמינות מקור, בעלות, הרשאה, איתות וקבלה. דרישות הבטא, הכסף והחשיפה הבינלאומית נכנסות בחלונותיהן. חיווי על היעדר נתונים חייב להישאר גלוי.

סדר ההתקדמות ב[מפת הדרכים](../SOD1820_MASTER_ROADMAP.md#program-order). היקף הפעלה בפועל נבדק ב[מסמך המצב](../SOD1820_MASTER_STATE.md) ובמסירת הבעלים.

<a id="4"></a>

## 4. Surface Registration / Launch Contract

Every 2029 surface — present or future — must register once into shared rails.

### Required registration fields

At minimum:

- `surface_id`;
- route family / route owner;
- canonical entity/subject type;
- semantic owner reference;
- availability state: OPEN / BUILDING / LATER / GATED;
- public/private/internal class;
- locale behavior;
- access/entitlement class;
- indexability decision;
- canonical/OG/share owner;
- crawler behavior;
- meaningful actions;
- expensive actions;
- Research Context participation;
- trace/cost participation;
- privacy/PII class;
- Attention owner;
- launch/acceptance fixtures.

### Baseline telemetry required before OPEN

Every public surface must support:

- page/view;
- entry/landing;
- acquisition/referrer/campaign;
- country;
- device/browser;
- locale;
- anonymous/authenticated/access tier;
- traffic class;
- engagement/dwell/scroll where meaningful;
- error/fallback/unavailable;
- release SHA attribution;
- before/after comparison.

### Meaningful actions

Each surface declares semantic actions from the existing action vocabulary rather than inventing local analytics taxonomies.

Examples:

- search;
- compute;
- select;
- open;
- inspect;
- run;
- ask;
- explain;
- deepen;
- save;
- add_to_research;
- follow;
- share;
- subscribe;
- sign_up;
- login;
- upload;
- publish;
- purchase;
- spend_credit;
- play/listen;
- resume;
- exact_return.

The surface may add an owner-approved action when genuinely necessary, but must not encode UI button names as permanent analytics semantics.

### Launch law

A surface is not OPEN/Golden/Public merely because it renders.

It must prove:

1. route/identity;
2. availability truth;
3. SEO/indexability decision;
4. telemetry;
5. meaningful actions;
6. bot/crawler safety;
7. error/performance;
8. privacy/access;
9. Attention/owner mapping;
10. release evidence;
11. exact before/after measurement ability.

Failure means BUILDING/GATED, not silent partial launch.

## קבלת G4 לפעולה מקצה לקצה · 1.12.2026

מקור הסמכות למדידת שימוש הוא `traffic_intelligence_law` v14 ולתקריות `system_suggestions_law` v7. [מפת הפעולות](site-action-map-2029.json) משמשת לאיתור המבצע והבדיקה. יש בה 76 נתיבים ב־12 משפחות ו־112 שמות RPC. המפה נגזרת מייבוא קוד. מספר הנתיבים אינו מכנה לחישוב אחוז הפעולות המנוטרות.

**ראיית ייצור.** במסירת הצופן `5b890704-378f-496e-9a46-3a2aeafb4043` נרשמו שבע חריגות זמן של אימות אצווה ושבע תשובות 503 תואמות. בחלון 27.11 בחצות עד 1.12 בשעה 04:16, שעון ישראל, בחתך המצטבר של `events` נמצאו 216 מזהים שונים של התחלות צופן ו־208 אירועי סיום. 168 היו חיפושים, ול־160 מהם נמצא סיום לפי המזהה. מתוך החיפושים דווחו 9 כשלונות ו־9 הפסקות מעקב. בדיקת שוויון של מזהה ההתחלה מול `op_trace_roots.interaction_id` לא מצאה התאמה לאף אחת מ־216 ההתחלות. חלק מהפעולות מקומיות לדפדפן. בשישה סוגי יכולות של כלל האתר נרשמו 1,217 רשומות שרת, לכולן זמן סיום ול־1,010 גם מזהה פעולה. תוצאה ריקה מאומתת, הפסקת מעקב, כשל ונטישה הם מצבים שונים.

**קבלת המועמד המבודד.** ב־PostgreSQL 17 ברשת מנותקת הורצו קוד מחקר המונחים, מטפל הבקשה האמיתי של גשר הצופן, פונקציות הכתיבה של המעקב וקליטת האירועים. קלט המנוע ותשובות מנוע החיפוש והמכסה היו סינתטיים. בהצלחה ובכשל יזום התקבלו בכל פעם התחלה אחת, סיום אחד ושלוש רשומות שרת סגורות עם אותו מזהה פעולה. בכשל סומנו שתי קריאות העמוד שנכשלו. בטבלת שלבי הביצוע לא נמצאו מילות הבדיקה. בבדיקת השעון הנפרדת חריגה המקומית מ־60 שניות הפיקה סיום אחד. בדיקת הרגרסיה הקיימת לגלאי עברה במסד מבודד, לרבות מניעת התראה חוזרת וקריאה ליעד מסירה מדומה. נדרשת עדיין קבלת תרחיש הצופן במסלול המלא עד הנמען.

### כיסוי וסדר השלמה

| עדיפות ומשטח | הכיסוי שנצפה | ההוכחה שעדיין דרושה |
|---|---|---|
| 1. צופן וחזרה למחקר פרטי | הדפדפן מכיר התחלה, שלבים וסיום. השרת רושם אימות, עמוד ואצווה. במסלול **מחקר מונחים ברקע** המועמד מעביר UUID אחד לאימות המקור ולכל קריאות העמוד, ומסמן חריגת זמן מקומית. | בחיפוש הראשי לקשור גם את בקשות האצווה לאותה פעולה, כולל סירוב מוקדם/מכסה. לבדוק ביטול לפני ואחרי תשובת שרת, יציאה וחזרה. בשמירה לדרוש אישור כתיבה ופתיחה חוזרת. להמשיך את עבודת [#1528](https://github.com/zuriel337/sod1820/pull/1528) אצל בעלי הקבצים. |
| 1. זיהוי תקלה והודעה לבעלים | תזמון `health-watch` פעיל כל 15 דקות. `fn_health_watch` קורא ל־`fn_reliability_watch`. הממשק מקבץ המלצות ויש מפתח ייחודי לפריט פתוח ב־`system_suggestions`. `notify_admin` מכניס WhatsApp ל־`bot_outbox`. בחלון לדוגמה 28 הודעות מנהל קיבלו מזהה ספק. נתיב הדוא״ל הכללי מחזיר שאינו ממומש. | דרושה קבלה לתקרית מנוע מסוימת, מהגלאי, דרך כרטיס הטיפול והשליחה, עד קבלת הנמען. |
| 2. כניסה, הרשמה, חשבון, קהילה ומעקבים | [#1621](https://github.com/zuriel337/sod1820/pull/1621) מכינה ספירות מתחום המקור של כניסות, הודעות, תגובות ומנויים. | לקשור ניסיון לתוצאה מוסמכת. לכלול התחברות שנדחתה, שליחת הודעה, הרשמה כפולה, ביטול מעקב וסימון כנקרא. בשמירה, הודעה ותשלום לאמת פעם אחת גם בניסיון חוזר. |
| 2. שירותים, רכש, העלאה, פרסום וניהול | למקצת הקריאות יש מעקב תפעולי או קבלת כתיבה ייעודית. פעולות מנהל מוחרגות מחלק ממדידת הקהל. | לבדוק את התפקיד המורשה ואת קבלת השרת או הספק רק בסביבה המבודדת. למדוד תקלה תפעולית בלי להוסיף מנהלים וחשבונות בדיקה לספירת מבקרים. |
| 3. גימטריה ומספרים, בית ופוסטים, ספרים, עולם וספרייה, מדיה ושיתוף | נצפו אירועי מחשבון, פעילות, תוכן, סטורי ווידאו. חבילת המדידה כוללת גם הגעה לפוסט ומדידת ניגון. | להתאים לכל פעולה תוצאת שימוש ממשית, כגון הצגת חישוב, הגעה ליעד, התחלת ניגון או חזרה למקום הקריאה. בחישוב מקומי או בפעולת ניווט מקומית הקבלה היא בדפדפן. בפעולה עם שרת נדרשת התאמה אליו. |
| 3. מנועי מחקר, בינה מלאכותית, משימות רקע ושאר הנתיבים | נצפו רשומות שרת עבור הצופן, עיבוד וידאו ומענה. מפת הנתיבים כוללת גם משפחת ״אחר״. | לבדוק רק יכולות פעילות ולכסות retry, תשובה חלקית, השהיה, כשל ספק וסיום ברקע. לסווג כל פעולה משמעותית במשפחת ״אחר״ לפי בעליה. יכולת מוקפאת נשארת מחוץ למכנה הפעיל. |

### קבלה חוזרת באותם כלים

1. מהפעולות הסמנטיות בסעיף 4 ומהמפה הנגזרת מאתרים את הפעולה, תפקיד המשתמש, מקור התוצאה והגרסה. לשער רושמים נבדק, חסר, או לא חל עם נימוק. לכל פעולה רלוונטית מריצים ב־check-site התחלה והצלחה, כשל, ביטול, חריגת זמן ונטישה. בפעולה מקומית לא מוסיפים קריאת שרת לצורך מדידה בלבד.
2. בפעולה המפעילה שרת, מזהה אקראי נוצר פעם אחת בגבול פעולת המשתמש. `operation_id` של הדפדפן מועבר כ־`interaction_id`. השרת מייצר `trace_id` נפרד לכל ביצוע. ניסיון חוזר באותה פעולה שומר על מזהה הפעולה, ופעולה חדשה מקבלת מזהה חדש. הקבלה מחברת לפי מזהה ובוחנת ריבוי קריאות תחת פעולה אחת. אירוע סיום אחד בדפדפן יכול להתאים לכמה סיומי שרת. חריגת הזמן של הדפדפן אינה קובעת שהשרת הפסיק לבצע.
3. יציאה נצפית כשהפעולה פתוחה מתועדת בנפרד מסיום מאומת; אובדן מדידה ללא עדות יציאה נשאר **סיום לא ידוע**. לדוח מחשבים במפורש התחלות, סיומים, חוסרים, התאמות ופעולות מקומיות. ממתינים לחלון האיחור לפני שיוך חוסר. מודדים עלות ובודקים שהמדידה נשארת אסינכרונית ובתקציבים הקיימים.
4. לאנליטיקה, ללוגים ולהתראות מעבירים רק סוג פעולה, משטח, UUID אקראי, זמני פעולה, תוצאת ביצוע וקוד סיבה מוגבל. בודקים בהזרקת ערכי בדיקה סינתטיים שמילות חיפוש, ממצאים, קואורדינטות, הודעות, כתובות פרטיות, זהות ואסימוני גישה אינם מופיעים בהם. מזהה הפעולה אינו מעניק גישה לממצא או ללוג. קליקים מקומיים, QA, מנהל, בוט ותנועה בלתי מסווגת נשמרים בהתאם לסיווג הקיים.
5. בודקים בגלאי הקיים תרחיש של כשל מתמשך, חזרה בו־זמנית ושני כשלים ממקורות שונים. לאותה תקרית פתוחה צריך להתעדכן מספר המופעים בכרטיס אחד; שולחים התראה ראשונית אחת, ומעדכנים על הסלמה או התאוששות לפי מדיניות הבעלים. ההודעה כוללת חומרה, מנוע ופעולה, גרסה, מצב טיפול וקישור למסוף המוגן. כשל חולף, ביטול יזום, או אירוע חסר בודד אינם מספיקים להסלמה אוטומטית. מאמתים בנפרד הכנסה לתור, אישור הספק וקבלת נמען בבדיקת מסירה מורשית. אישור ספק אינו מעיד על קריאה.
6. בעל חבילת #1621 שומר על הראש, המניפסט, חלון החיתוך ונקודת החזרה המאושרים. שלב 06 בחבילה וטיוטת #1528 נוגעים באותו גלאי, ולטיוטה טביעת בסיס ישנה. ההשלמה תיבחן מול ההגדרה שתהיה פעילה אחרי החלון ובאישור ההחלה הקיים. אין צורך בגלאי, מאגר אירועים, יעד משלוח או שעון נוסף.

## 16. Release acceptance for a new surface

Before any new surface goes OPEN:

### Identity
- canonical surface id;
- route/alias policy;
- entity identity.

### SEO
- index/noindex;
- canonical;
- sitemap if eligible;
- OG/share;
- crawler side-effect safety.

### Analytics
- view;
- engagement;
- meaningful actions;
- acquisition;
- traffic class;
- locale/access/device/country;
- release SHA.

### Runtime
- error/fallback;
- performance;
- trace/cost if expensive.

### Attention
- owner;
- detector coverage where applicable;
- operational failure state.

### Replay
- before/after query;
- fixture/test;
- evidence linked to deployed version.

No separate “analytics cleanup later” phase is allowed for a newly OPEN surface.

## 18. Pre-Public-Beta Control Plane V1 acceptance

Must be able to answer:

- What production SHA is live?
- Are required release gates healthy?
- Is there a current security/infra incident?
- What is Human-like vs Unknown vs bot/AI pressure?
- Which 2029 surfaces have real users?
- Which surface has the worst current engagement/performance regression?
- Is GA4 available?
- Is Search Console fresh?
- Is Discover/Image/Video/News source available or unavailable?
- Is Clarity active for 2029?
- Is Vercel analytics configured or not?
- Which recommendations are pending?
- What evidence supports each recommendation?
- Which owner should act?
- Does action require Human Gate?

If these require raw SQL/manual multi-tool investigation every time, V1 is not complete.

## 19. Public Beta V2 acceptance

After enough traffic:

- exact day/week/month/year/custom window;
- rolling 7/30/90;
- release before/after;
- per-surface/capability;
- acquisition → action → return funnel;
- cohort retention;
- mobile/desktop;
- locale/country;
- Human-like/Unknown/bot/AI;
- Google Web/Discover/etc;
- cost/useful outcome;
- anomaly/recommendation;
- evidence-linked keep/revert decision.

At least one full improvement loop must be reproducible from evidence.

## 20. G5 / G6 acceptance additions

### G5

Before money:

- payment chain observable;
- entitlement/credits observable;
- reconciliation observable;
- failure/replay observable;
- cost/margin observable;
- conversion observable.

### G6

Before multilingual exposure:

- locale parity observable;
- hreflang/canonical observable;
- language/search demand observable;
- international traffic class observable;
- international performance observable;
- global abuse evidence observable.

## 22. Do-not-build list

Do not create:

- Analytics Store 2;
- Alert Store 2;
- Security Dashboard truth;
- GSC Store 2;
- page-local tracking taxonomies;
- per-surface notification systems;
- new bot classifier merely for admin;
- a second user identity;
- a second release ledger;
- autonomous “AI operator” that changes production from recommendations;
- a dashboard that hides UNKNOWN/NOT_CONFIGURED.

Extend existing owners and project them.

## 23. Human Gate boundaries

This plan authorizes documentation and read-only audit only.

Separate implementation/release authorization remains required for:

- DB schema/grants/RLS;
- security policy;
- rate limits;
- country/ASN/Turnstile controls;
- secrets/environment changes;
- payment/entitlement activation;
- destructive retirement;
- production deploy/merge where required by project law.

Recommendation acceptance is not automatically execution authorization when the affected owner requires a stronger gate.

## מפרטים ותלויות לפי נושא

| נושא | מפרט מפורט |
|---|---|
| 1. North Star | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L10-L26) |
| 5. Full current + future surface inventory | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L326-L401) |
| 6. One Attention model | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L402-L512) |
| 7. Control Plane information architecture | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L513-L671) |
| 8. Time model | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L672-L717) |
| 9. Google / Search / Discover plan | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L718-L765) |
| 10. GA4 / first-party / Vercel / Clarity roles | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L766-L829) |
| 11. Instrumentation coverage monitor | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L830-L863) |
| 12. Recommendation engine — governed learning | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L864-L898) |
| 13. Alerts vs dashboards | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L899-L930) |
| 14. Suggested initial detectors | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L931-L986) |
| 15. Privacy / retention | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L987-L1003) |
| 24. Final target | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1199-L1215) |

## מפקדים, הצעות סדר והכרעות מתוארכות

| נושא | מפרט מפורט |
|---|---|
| 2. Build timing — when to build what | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L27-L142) |
| 3. Current readiness baseline · read-only audit · 2026-10-06 | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L143-L227) |
| 17. G4 implementation order | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1048-L1068) |
| 21. Current known gaps to schedule, not panic over | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1141-L1159) |

[הנוסח המלא, סמכויות המקור והראיות המתוארכות](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1-L1215)
