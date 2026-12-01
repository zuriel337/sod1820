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
