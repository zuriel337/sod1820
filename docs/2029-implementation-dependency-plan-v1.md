# SOD1820 — מפת תלויות המימוש והקבלה של 2029

[מפת הדרכים](../SOD1820_MASTER_ROADMAP.md#program-order) קובעת מה נוכחי, מה הבא בתור ואילו יכולות ממתינות. כאן בודקים תנאי כניסה ויציאה של יכולת שנבחרה. המספור מפנה לסעיפים בתוכנית המקורית. סגירת G2/G3 וקבלת מסע בודד נבדקות ב[מסמך המצב](../SOD1820_MASTER_STATE.md).

| סעיף | תחום | התלות או הקבלה | פרטים במקור |
|---|---|---|---|
| 0 | זהות והפרדת שכבות | שימור נתונים וכתובות הציבור. ממשק Legacy פרש ב־5.11. | [מפרט 107–129](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L107-L129) |
| 1 | זהות ופרטיות | בעלות בשרת, הסכמה, התחברות ושחזור. | [מפרט 130–153](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L130-L153) |
| 2–3 | בקרה, עלות ומשימות רקע | כל פעולה ניתנת למעקב. מוודאים תקציב, ביטול וחזרה ללא כפל. | [מפרט 154–210](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L154-L210) |
| 4 | מדיה וקליטה | מקור מזוהה, קבלה, מיקום המידע, ייחוס וקריאה חוזרת. | [מפרט 211–245](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L211-L245) |
| 5A / 5A.1 | גימטריה ומחשבון | מנוע ומרשם קנוניים. היטל מקצועי, מצב רחב והיטל קהילה באותה תשתית. | [מפרט 246–276](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L246-L276) |
| 5B–5C | ספרים, מקורות ו־ELS | עדות למקור, תוצאת שרת, קואורדינטות ואפשרות שחזור. | [מפרט 277–302](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L277-L302) |
| 6 | מערכת המחקר וההקשר | שמירה, גרסאות, בעלות, סנכרון שרת ומסע חוזר. | [מפרט 303–328](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L303-L328) |
| 7A–7C | מדידה, שיתוף ומעקב | קישור אירועים, הגעה מאומתת, זהות והסכמה לערוץ. | [מפרט 329–401](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L329-L401) |
| 7D / 7D.1 | פרסום, אינדוקס והתכנסות | כתובת קנונית, הגשת מקור ותקינות נתיבים. | [מפרט 402–434](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L402-L434) |
| 7D.2 | חיפוש וידאו | מקור/נכס אחד דרך היטל ונתיב 2029. | [מפרט 435–470](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L435-L470) |
| 7E–7G | מטמון, אבטחה והתאוששות | תלות גרסאות וביטול מטמון, הרשאות, כשל ושחזור. | [מפרט 471–512](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L471-L512) |
| 7H–7J | רישום משטחים, חיפוש חיצוני וחיווי | בעלות, רישום משטח, זמינות מקור, מעקב וניתוב המלצה. | [מפרט 513–628](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L513-L628) |
| 8 | מעטפת ומשטחים | זהות, מצב זמינות, גבולות שליטה וחזרה. הבית, העולם, הפוסטים והקהילה צורכים את אותם בעלים. | [מפרט 629–688](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L629-L688) |
| 9 | מסע ELS | מנוע קנוני → מסך → מקור ושחזור → הקשר מחקר. שלבי המרחק, הקול והתיק מתקדמים רק בזכאות ובקבלה שלהם. | [מפרט 689–713](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L689-L713) |
| 10 | רזיאל בטקסט וכלים | מסע ELS והקשר מורשה, בחירת כלי, עלות וכשל מפורש. מיקרופון בשלב נפרד. | [מפרט 714–733](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L714-L733) |
| 11 | G4 | מסעות אמיתיים או בני שחזור על יסודות G3 שקיבלו חותם. רשימת הקבלה המלאה להלן. | [מפרט 734–759](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L734-L759) |
| 12–13 | G5 כסף וזכאות, G6 שפה | התנהגות ועלות מדידות, שער כספי, ואז מסע אנגלי ושער חשיפה. | [מפרט 760–810](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L760-L810) |
| 14–15 | קול, מדיה פרטית ותלת־ממד | הרשאה, מכסת משאבים, תמלול וחלופה לטקסט. תצוגה דו־ממדית קנונית לפני תלת־ממד. | [מפרט 811–873](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L811-L873) |
| 16–18 | חדר מחקר, תיק, הפקה, Pulse ו־XR | הרכב יכולות על אותן ראיות. Pulse דורש הסכמה, השתקה ומניעת כפילות. XR מותנה בקבלת התצוגה המרחבית. | [מפרט 874–936](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L874-L936) |

<a id="royal-dependencies-20261223"></a>

### תלויות סדר ההמשך · 23.12.2026

[הסדר המאושר](../SOD1820_MASTER_ROADMAP.md#royal-order-20261223) נשען על הסעיפים שבטבלה שלמעלה. הפירוט, מה קיים ומבחני הקבלה נמצאים ב[חבילות הביקורת](https://github.com/zuriel337/sod1820/blob/173444fc2b2ac0fad2933ed8527ae9e1218cd742/docs/reviews/royal-system-master-audit-20261222/PACKAGES.md), והראיות ב[ממצאים](https://github.com/zuriel337/sod1820/blob/173444fc2b2ac0fad2933ed8527ae9e1218cd742/docs/reviews/royal-system-master-audit-20261222/FINDINGS.md) וב[מפקד העבודה הקיימת](https://github.com/zuriel337/sod1820/blob/173444fc2b2ac0fad2933ed8527ae9e1218cd742/docs/reviews/royal-system-master-audit-20261222/WORK-CENSUS.md).

| חבילה | תלויה ב־ | סעיף בטבלה |
|---|---|---|
| 1 ארמון אחד, בנייה אחת | אין | 7E–7G, 8 |
| 2 קוד השרת החי במאגר | אין. אין בה פריסה | 7E–7G |
| 3 שומר השימור | 1 | 7E–7G |
| 4 מקורות שמחוץ למאגר | אין | 5B–5C, 9 |
| 5 מסמך ראשון מלכותי | 1 | 7D, 8 |
| 6 חיבורים ישנים וקריאות | רצוי אחרי 3. תיקון הקישור הישן להיכל יכול להקדים | 8 |
| 7 זמינות והרשאות | 1 | 1, 7H–7J |
| 8 כניסה שמחברת את העבר | 7 | 1, 6, 7A–7C |
| 9 קריאת AI | חלק א יוצא עם 2, באישור SQL ופריסת שרת נפרד. חלק ב אחרי 7 | 2–3, 5A |
| 10 כאן ורזיאל | 6, 7. פתיחת רזיאל לציבור היא החלטה נפרדת | 8, 10 |
| 11 מנוע אחד | המעבדות תלויות גם ב־4 | 5A |
| 12 הקשר מחקר שלם | 7, 11 | 6 |
| 13 צופן שחוזר בדיוק | 4, 7, החלטה 7 | 5B–5C, 9 |
| 14 המסעות המלכותיים | 12, 13, החלטה 10 | 11 |
| 15 זהות פעולה קבועה | אין. הצעד הראשון יוצא עם 1 | 7H–7J, 8 |
| 16 Royal Foundation | 1 | 8 |
| 17 חיפוש אחד | 7 | 7D, 7H–7J |
| 18 קהילה | 7, החלטות 9 ו־11 | 7A–7C, 8 |
| 19 עולם ותוכן | 7. הרחבת העולם אחרי 12 | 4, 7D |
| 20 מדידה ותנועה | 5 למדד הפריים הראשון. SQL באישור נפרד | 7A–7C, 7H–7J |
| 21 מסמכים, שער בעלות, מרכז ניהול | שער הבעלות בבקשה נפרדת. מרכז הניהול אחרי 7 | 2–3, 7H–7J |

**קבצים שיש להם כותב אחד בכל רגע.** `SystemFrame2029.jsx` (6, 10, 15, 17) · `vite.config.js`, ‏`public-reading-deploy/` וסקריפט הבנייה (1, 5) · `public-reading-deploy/transport.js` (7, 8, 9) · `ResearchProvider.jsx` (7, 8, 12) · `supabase/functions/` (2, 9) · `.github/workflows/live-contracts-2029.yml` (1, 3, 15).

**שני סשנים, רק כשאין חפיפה.** הסשן הראשי מחזיק מעטפת, בנייה, תוכנית ושחרורים. מסלול שני מתאים לחבילה 2 ולקוד השרת של 9א, בעדיפות לסשן שמחזיק את חבילת ה־AI, ומתחיל אחרי שער §95 והכרזה על קבציו. `transport.js` נשאר אצל הסשן הראשי, והמסלול השני מוסר לו את ההיתר הדרוש. מנהל השחרורים אחד לכל המסלולים.

**נוסף לחבילות 6 ו־15 (`4672d54b`).** קוביית דף המספר חוזרת לסרגל העליון, ובמחשב מופיעה שם גם כניסה ישירה ל־`/heichal`. לפני המימוש מאתרים בהיסטוריה את הקובייה ומה היא עשתה. ההתנהגות מתחברת לבעל דף המספר הקיים, וקוד Legacy אינו חוזר.

**נוסף לחבילות 6 ו־16 (`ddaeefc3`).** בקבלת דף המספר נבחנת בפריוויו רצועה רחבה של שתי שורות ביטויים שווי גימטריה, כהרחבה של הרצועה הקיימת ב־`NumberCore2029.jsx`: תנועה עדינה במלכות, מצב שקט במצפה, גלילה וטעינת המשך, חזרה מדויקת, ללא כפילויות וללא ערכים שאינם שווים בשיטה המוצהרת. כל מונה, דופק או מספר חוקרים נשאר בחבילה 20, בתוכנית Royal Statistics הקיימת (`4b0a25f1`) ובקוראים הקיימים. אין מונה פיקטיבי באתר החי, ונתון חסר אינו מוצג כאפס.

**נוסף לחבילות 8, 10 ו־12, אחרי 7 (`072593a4`).** האזור האישי פותח ב"אוצר המחקרים שלי": המחקר הפעיל האחרון, השמורים והנעוצים האחרונים וגישה לכל השמורים. אחריהם צפנים וממצאים, מחקרים ואוספים, מסעות, ניתוחי רזיאל לפי זכאות, העץ האישי, מעקבים ועדכונים. פנקס, תרומות, הודעות וכל יכולת קיימת נשמרים. הגדרות, פרופיל, פרטיות, אבטחה ומכסות יושבים בשכבה משנית עם כניסה ברורה. סרגל "כאן" והאזור האישי הם שתי תצוגות של אותו אוצר, דרך הבעלים הקיימים. **קבלה:** חשבון רגיל, כניסה ישירה, פתיחה וחזרה מדויקת, מכשיר שני, מצב ריק, ניתוק, החלפת חשבון, נייד ומחשב. שלב ד׳, ללא הקדמה על חשבון א׳ או ב׳.

**נוסף לחבילה 21 (`7926ac04`).** ביקורת בדיקות ה־CI בקריאה בלבד, אצל סשן ביקורת־העל, אחרי נקודת קבלה יציבה של חבילה 1. היא מודדת זמנים ועלות בפועל וממפה לכל בדיקה את היכולת שהיא מגינה עליה, בהמשך ל־[מדיניות הבדיקות הקיימת](dev-period-test-policy-20261218.md). שינוי שער, סף, workflow או מסנן, והסרת בדיקה, נעשים רק באישור לחבילה מדויקת. הביקורת אינה חוסמת מועמד שחרור ואינה פותחת מסלול CI נוסף.

<a id="save-offer-20261223"></a>

### הצעת השמירה אחרי גילוי · חלק מחבילות 8, 10, 12 ו־20

ההתנהגות שהייתה ב־Legacy ואושרה בתוכניות נשמרת, והמימוש הישן אינו חוזר (מקורות `c08bae20`, `ed569d3b`, `6a4ddc3f`, `f827df0b`, `c54e8c15`, `c8621b5a`).

- אחרי גילוי, חישוב או בחירה משמעותית מופיעה הצעה קטנה אחת ורלוונטית: "לשמור את המספר הזה?", שמירת הגילוי, המשך מחקר או מעקב. היא אינה מופיעה בכל כניסה או הקלדה, אינה כפתור שישי ואינה כופה הרשמה.
- אורח מקבל ערך לפני הרשמה. אחרי הסכמה והרשמה הכרטיס "הגילוי הזה שלך" ממשיך מאותו פריט.
- השמירה מפורשת ופרטית ועוברת דרך `ResearchActions2029` ו־`ResearchProvider`. שמירה, הצמדה, מחקר, אוסף, מעקב ומסע הם שישה מצבים מובחנים. סנכרון אוטומטי חל רק על מסע פעיל שנבחר בחשבון.
- השמורים והנעוצים האחרונים נראים בזמן המחקר מכל חדר, בתוך סרגל "כאן" הקיים ובנייד בחלונית הקיימת. אין סרגל נוסף, והסרת נעיצה אינה מוחקת פריט. "נשמר בחשבון" מוצג רק אחרי אישור השרת (`12136f3c`). מיקום וצורה ייקבעו בפריוויו.
- **קבלה:** גילוי מספר, הצעה, שמירה או הרשמה, חזרה לאותה בחירה, הופעה באזור האישי ופתיחה ממכשיר שני. נבדקים גם ביטול, כשל, אורח, חשבון אחר, פרטיות והיעדר כפילות. המשפך מינימלי וללא פרטים מזהים.

#### 7D.2 Unified Video + Search Discovery 2029

Legacy routes/data may feed the projection. הווידאו שומר את זהות הנכס ואת פוסט המקור במסלול 2029. [מפת האינדוקס](2029-search-indexing-closure-map-v1.md)

## שערי קבלה מחייבים

A capability is not complete merely because the button works. Before production activation, verify the applicable items:

- **Identity:** stable capability/entity/action identity exists.
- **Owner:** canonical owner and dependencies resolved; no parallel owner/system.
- **Availability:** canonical capability state/kill switch connected.
- **Authorization:** RLS/server permission/privacy boundary verified.
- **Entitlement:** server-side entitlement path exists if gated; client does not decide paid access.
- **Budget:** bounded time/calls/search-space/tokens/audio/media/storage; cancel + timeout supported.
- **Trace:** root trace/span propagation; provider/model/tool/version/outcome/cost visible.
- **Telemetry:** meaningful user action tracked with stable surface/capability/entity/action vocabulary.
- **Research Context:** entity-bearing actions preserve/restore relevant context and exact return.
- **Failure:** explicit error/partial/negative/cache/fallback states; no silent false success.
- **Replay:** enough version/parameter/source provenance to reproduce evidential results where required.
- **Cache/versioning:** cache identity and invalidation dimensions defined where output is reusable.
- **Privacy/data lifecycle:** retention, redaction, deletion/erasure and private/public boundary defined.
- **Media:** canonical asset reference used; no ad-hoc path identity when media is involved.
- **Share:** canonical share representation/intention available where the capability is shareable.
- **SEO/indexability:** explicit canonical/index/noindex/sitemap decision for public addressable surfaces.
- **Localization:** copy/representation locale-ready; no locale fork of product state.
- **Accessibility:** keyboard/focus/captions/transcript/reduced-motion/mobile behavior where relevant.
- **Security/abuse:** rate limit / prompt-untrusted-input / upload validation / anti-replay / side-effect gate where relevant.
- **Observability:** SLO/error/cost/latency metrics measurable; alert threshold can be added without redesign.
- **Release:** isolated acceptance, rollback/recovery path, Human Gate if required.

### קבלת מסעות G4

Minimum Golden set should cover:

- rich/medium/sparse World anchor;
- Number/Expression exact calculation + source/research deepening;
- Books/Source witness + extraction/revision provenance;
- ELS positive, negative, truncated, coordinate mismatch/replay;
- Research save/sync/logout/login/recovery/conflict;
- Follow guest→account + explicit channel consent;
- three-engine parallel synthesis with one rejected output;
- cache hit + version invalidation;
- provider error/fallback;
- private input redaction/authorization;
- Share→arrival attribution;
- exact-return Journey;
- system outage/fail-closed path.

G3/G4 acceptance should produce reusable fixtures for future English/Voice/3D tests.

עקרונות הזהות, צירי האמת, הזכאות, העקבות, המדיה, המדידה וההיטלים חלים ביחד לפי בעל התחום. [מפרט 9–76](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L9-L76)

<a id="later-gates"></a>

## לפני הפעלת יכולת עתידית

| יכולת | תנאים בבדיקה |
|---|---|
| אנגלית | [מפרט 983–1013](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L983-L1013) |
| קול | [מפרט 1014–1030](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L1014-L1030) |
| קורפוס פרטי | [מפרט 1031–1044](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L1031-L1044) |
| Pulse | [מפרט 1045–1060](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L1045-L1060) |
| תלת־ממד ו־XR | [מפרט 1061–1077](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L1061-L1077) |
| תפעול, בריאות וערך עסקי | [מפרט 1078–1122](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L1078-L1122) |
| קבלת השלמת התוכנית | [מפרט 1173–1190](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L1173-L1190) |

מפרטי העבודה המקצועיים הם [סינתזה וכיול](2029-research-synthesis-calibration-foundation-v1.md), [קליטת קורפוס](2029-corpus-semantic-expansion-v1.md), [בחירת ספק](2029-provider-orchestration-v1.md), [חלופות למידה](2029-research-learning-champion-challenger-v1.md) ו[היטל שפה והצגה](2029-research-human-presentation-i18n-v1.md).

## החלטות וראיות מתוארכות

רשימת בקשות הפיתוח מספטמבר, חלוקת המסלולים וחבילות F0–P6 נמצאות ב[מפרט 937–982](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L937-L982) וב[מפרט 1123–1172](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md#L1123-L1172). הן מתעדות את השיקולים והתלויות בעת הכתיבה. בבדיקת GitHub של 17 הבקשות בסעיף הישן, ‎#492 ו־‎#494 מוזגו ויתר 15 הבקשות נסגרו. סגירת בקשה לבדה אינה מבטלת יכולת. מסירות לשחרור נקראות מיומן הבעלות ומהראש העדכני. [כל 19 שלבי התכנון והראיות המקוריות](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-implementation-dependency-plan-v1.md).
