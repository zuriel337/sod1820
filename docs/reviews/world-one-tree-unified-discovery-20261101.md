# World: one public discovery surface — 1 November 2026

Base: `gpt/2029-community1187-unified-20261101` at
`dbbe91de46d21a37110664dc732473de6d9cc6ca`. Task:
`WORLD_ONE_TREE_PUBLIC_DISCOVERY_20261101`. This is a bounded World change on
top of the community integration. Its final commit and remote status belong in
the task AFTER, not in this pre-commit document.

## User direction and contract

There is one World and one tree, open to writings from multiple people and to
words, topics and information as well as numbers. Older automatically created
topic cards are not a competing tree. Preserve their material and addresses;
do not delete them or infer a verified edge from a matching word, writer, title
or number. A source, its attribution, an approved finding and a tree connection
remain distinguishable. Relevant prior receipts include
`zvi-world-source-tree-number-integration-20261030.md`, the public World
projection contracts, and project codex 37 sections 30–31.

In the read-only database snapshot, 78 public topic cards had creator
`צבי (OPOC)`, and 132 posts met the existing `סוד החשמל` corpus and
draft/forum filters. None shared an exactly normalized title across these two
sets. This is not a semantic duplicate audit, an anon-RLS census or proof that
each topic's material has been traced to a source. No source or topic record was
changed or removed.

## Bounded implementation

- The existing World sources view presents topic and source cards together,
  with one URL-preserving search and an optional writer filter. Existing source
  and topic identities and URLs remain intact. A search term can match a topic's
  public search terms even when it is not a number; local topic and group-text
  matching also ignores Hebrew vowel marks.
- After an explicit text search, the existing public readers search an
  eight-post page of the `סוד החשמל` corpus, a 40-row window from the existing
  redacted group-source reader, and paginated eligible public findings. The UI
  states when this is partial and allows more results. Content searches are not
  a complete search over all writers, all historical pages or the graph.
- Identical complete finding statements are grouped only for display, retaining
  every finding and eligible source link. Identical non-truncated redacted group
  messages from the same source writer are similarly grouped with their separate
  occurrences. These groups do not claim identity of the underlying works or
  create canonical graph edges. A group occurrence receives an exact link only
  when the anonymous public source and expected contributor were independently
  admitted; otherwise the already-admitted redacted message is readable in
  place without a fabricated source link.
- The public activity card opens an existing redacted group message inline. An
  exact shared group anchor is rendered even when the occurrence is beyond the
  initial visible page. A change of writer removes an old unrelated source
  reference and source-occurrence anchor.

## Remaining work and boundaries

The 78 topics still need evidence-based reconciliation to their source material,
including unique fragments and occurrences, before any claim of complete
deduplication or coverage. Search does not automatically build the tree. Some
corpus searches are exact-text database matches and may miss alternate Hebrew
spellings, markup or vowel forms. An absent match is not proof of absence.

The local browser fixture uses synthetic public data and intercepted network;
it is not a test of a signed-in account or the live material end to end. No
product data, RLS, source-proof policy, engine, public routes, preview
permissions, production configuration or site deployment is changed here.
The public message reader's existing proof, redaction and eligibility rules
remain authoritative. Preview, end-to-end acceptance, and the previously open
Isolation and gallery issues require separate verification.

## Protected Preview continuation

The user requested continuation. The exact branch now inherits the accepted
community Preview bindings in the builder and five existing API entry points.
All generated worker permissions are byte-identical to the accepted community
worker. Earlier and unrelated branches retain their prior behavior. Production
and unspecified-environment builds of this branch are rejected; public
Journey/Raziel/ELS restrictions are unchanged. Focused Preview checks passed
32 tests and the integrated build/One Tree and Legacy lock passed. The final
remote SHA and hosted acceptance results belong in the coordination AFTER.

Additional anonymous, read-only source reconciliation found 80 `converges_on`
edges from the 78 Zvi topic nodes to number nodes, covering all 78 topics.
No eligible public research-view row was joined to these topic nodes through
`promoted_node_id`. In their sanitized public findings, 77 cards have generic
contributor attribution and phrase lists, and one has bullets; none has an
exact-looking posts/channel_updates/gallery_images source reference there.
This does not exclude relations recorded elsewhere. A broad text-overlap query
was canceled at the 15-second limit; no match counts were inferred. No graph
edges, sources or records were deleted, relabeled or published.

<a id="world337-staged-release"></a>

## 337 · חבילות השחרור של העולם · 1.12.2026

המשך למסמך 37 §12.10.6, למפקד 13 המשפחות ולמסירות `ec68b535-cf87-41a9-bf66-5a99df7d5fb0` ו־`1f854841-b50f-47cc-aeb4-c424af4a6ee4`. נקודת העבודה לתוכן היא הענף הקיים [`codex/world-royal-treasury-337`](https://github.com/zuriel337/sod1820/tree/codex/world-royal-treasury-337). עבודת הבית והפעולות הרוחביות שמורה [במסירת הבית](home-now-unified-20261125/README.md#home337-routing), בקומיט `8a4bcb51`.

| חבילה | מה היא נותנת | תלויות ואופן השחרור |
|---|---|---|
| **1. קוראים וחיבורים** | עוגן תצוגה של קטע שאותר פעם אחת ונקשר לגיבוב גוף הפוסט. כתובת קטע מדויקת גוברת על אזור שנשמר קודם. החזרה המפורשת לציר מתמקדת ביחידה שנבחרה. | תיקון קוד עצמאי מעל `main` הכולל את #1628. ארבעה קבצים, ללא שינוי נתונים. מועמד לאישור לפי [הטלאי המבודד](../../audits/posts-one-tree-20261031/WORLD337_READERS_RELEASE_01.patch). |
| **2. אצוות מאומתות ואוצר המלוכה** | 718 ושני כרטיסי הכיול, 20 הופעות מדויקות באצווה הקיימת, וחמשת הערכים 611, 1258, 3148, 878 ו־898. שישה מקבצים ועשרה חישובים הוצגו בחוגה בענף. | שינוי התצוגה מוכן לאישור נפרד ותלוי בקבלת חבילה 1. קשתות העץ במסלול נתונים נפרד. [פרטי חבילה 2](#world337-package2). |
| **3. החומר המעובד של צבי** | מקדמים בהדרגה חישובים עם מקור מדויק, זהות צבי, אימות וזכאות. מתעדים כל הופעת מקור ומשמרים את זהות החישוב. | חמישה חיבורים אומתו בייצור. 217 נוספים מוכנים לאישור לאחר #1621. [מסירת הנתונים המאוחדת](#world337-expanded-data-approval). |
| **4. הרחבת משפחות המחקר** | הרחבה מהחתכים הקיימים למשפחות בעלות ראיה וקורא מוכח, כולל ספרים, שפות, צפנים ומדיה. | משתמשת בחבילה 1. פרסום חומר מאומת והשלמת קשרים נמדדים בכל משפחה. תצוגה חדשה של משפחה, כשהיא נדרשת, היא שינוי קוד נפרד. |
| **5. ליטוש רויאל** | הבחנה חזותית בין חישוב מאומת, ביטוי מחקרי והסבר, והשלמת הקבלה בשלוש הערכות. | שינוי תצוגה עצמאי. ראיות העיצוב הקיימות נשמרות [בתיק הצילומים](../../audits/posts-one-tree-20261031/world337-evidence). |

### חבילה 1 · מועמד קוד לבדיקה

- בסיס הבדיקה `4e00f2f78906fc63bb306229b91304cfbbf92086` ועץ מועמד `6d76af9572ed252d0e8fa17f224bbc1ae652c8f7`. גיבוב SHA-256 של הטלאי `0551c5b2185b9738329b6e0e5a008e1669bb2b3ab889da83d18e9d393ae7a02d`. הטלאי עומד בפני עצמו. ההיסטוריה המלאה של ענף העבודה כוללת גם אצוות, עיצוב ועבודת בית.
- **החפיפה עם [#1628](https://github.com/zuriel337/sod1820/pull/1628).** הקורא הציבורי ובדיקותיו זהים לבסיס, שמכיל את כל השינוי של #1628. בממצא בודד הקורא טוען את גוף הפוסט הציבורי לפי דרישה, מאשר יחידת מקור עם מזהה יחיד ושומר על חזרה לפוסט כשאין עוגן מוכח. הגרסה הענפית בדירוג ובתצוגת הממצאים נשארת מחוץ לטלאי. כשזו תובא לקבלה, אימות עוגן של #1628 ישמש גם את רשימת הפוסטים המעובדים.
- **גבולות.** בדקנו את רשימות הקבצים של #1630 ושל #1621. בטלאי אין נתיב משותף עם אף אחד מהם. #1621 נשאר בחלון שלו. לפני שילוב החבילה בודקים את בסיס `main` העדכני ואת מצב החלון, ומריצים את שערי הקבלה שוב על ראש המועמד המדויק.
- **קבלה מקומית.** 50 מתוך 50 בדיקות הדפדפן הקנוניות של העולם עברו על הטלאי עם תשתית הבדיקות הקיימת. עברו גם 26 בדיקות ממוקדות לקורא, לעוגנים, לפרטיות ולחזרה, וכן הבנייה ושער תקציב המעטפת. בבדיקת אורח בנייד עם מסלול מפת המציאות פעיל נבדקו פתיחת יחידת בנט, חזרה ממוקדת ליחידה, פתיחת הקטע המדויק בפוסט ברכת כהנים והמשך מממצא 1020 להודעת צבי. לפני שחרור מריצים את שערי הגרסה המדויקת, ובודקים את הקנרית לאחר שיוך הדומיינים.
- **נקודת חזרה.** בזמן הכנת החבילה שלושת הדומיינים הצביעו לפריסה `dpl_DWpPTGPpV81qrJcqDYvgJ4YB1L2E` של [`a2c37f21`](https://github.com/zuriel337/sod1820/commit/a2c37f21b4c0dbaef4c4779af9b84a5283188ac1), לפי מסירת #1628. לפני שחרור בפועל שומרים את הפריסה הפעילה באותו רגע כיעד החזרה. חבילת הקוד אינה משנה את המסד, ולכן החזרה שלה היא החזרת הדומיינים לפריסת 2029 שנרשמה, באישור מפורש. פרסום נתונים עתידי יקבל לפני ההחלה רשימת שורות מדויקת ונקודת חזרה משלו.

<a id="world337-package2"></a>

### חבילה 2 · אצוות מאומתות ואוצר המלוכה

**קוד לאישור.** [טלאי חבילה 2](../../audits/posts-one-tree-20261031/WORLD337_TREASURY_RELEASE_02.patch), SHA-256 ‏`cfd7cf215f2a53424f82f985b2e809448a47ea6eaa57bde4e8b2b556c1da20fd`. ‏11 קבצים, עץ `57b037b2ee0b4a707d129efcedd78ffd6d5d30b4`. הטלאי אומת מעל עץ חבילה 1 ‏`6d76af9572ed252d0e8fa17f224bbc1ae652c8f7`. חבילה 1 נשמרה בגיבוב המקורי. נקודת הייחוס לבדיקות היא `main` ‏`4e00f2f7`. לקראת שילוב חוזרים על הקבלה מול הבסיס שאושר אחרי חלון #1621. אין קבצים משותפים לטלאי ולראשי #1621 ו־#1630 שנבדקו. חבילת העיצוב המלאה נשארת בשלב 5.

- **אוצר המלוכה.** בחוגה הקיימת מופיעות משפחות מחקר שונות. הכרטיסים 68 ו־685 משמרים את השיטה, החישוב, הייחוס והמקור. הווריאנט של 677 עם הטענה הממתינה לבדיקה נשאר בנתיב הביקורת הישיר ומחוץ לבחירה האקראית. נשמרים הכניסה לאינדקס, סיפורי העולם וסיפור המטוס.
- **אצוות פוסטים.** במדור שנפתח לפי דרישה, 6 קבוצות ערכים, 10 חישובים ייחודיים ו־20 הופעות מקור מדויקות בציר. 718 שומר על הקרדיט לסלי עלמה מור. 5078 נשמר כהופעת מקור נוספת של החישובים הקיימים. בדיקת הנייד אישרה שהפוסט נשאר מחוץ לסדרה ושהחזרה מ־898 ממקדת את הכרטיס המדויק.
- **ממצאי פוסטים שיתווספו.** הקורא הקיים מסנן לפי אימות, זכאות ציבורית וצומת פעיל בעץ. בדיקת היחידה של #1628 מוודאת עוגן יחיד ומציגה רק מקור מדויק. כל גוף פוסט נשלף פעם אחת לכל קבוצת יחידות. ראיית אורח סינתטית בדקה פריט שהגיע, פתיחת ממצא, מקור וחזרה לאותו כרטיס. בקריאת המצב החי נמצאו כרגע אפס ממצאי פוסט שעומדים בתנאי האימות והצומת באותו חתך. שבעת הממצאים במסלול שמעון ממתינים לקבלה שלו.

**קבלה מקומית.** 50 מתוך 50 בדיקות הדפדפן הקנוניות של העולם עברו, וגם 34 בדיקות ממוקדות ושער תקציב המעטפת. בניית ברירת המחדל מדדה 46,198 בתים דחוסים למסגרת מול מגבלה של 46,990. ב־68, ב־685 ובנתיב הביקורת של 677 אומתו פתיחת הודעת המקור וחזרה לכרטיס. דפדפן אורח עם נתוני קריאה ציבוריים בדק שש פתיחות מקור, קריאה לפי דרישה, מניעת כפילויות וחזרה ב־898. במדגם 320, 390 ו־1440 נבדקה התאמה בשלוש ערכות פעילות וללא גלישה אופקית. [נייד · לילה](../../audits/posts-one-tree-20261031/world337-evidence/package2-dark-390.png) · [נייד · יום](../../audits/posts-one-tree-20261031/world337-evidence/package2-light-390.png) · [נייד · קלף](../../audits/posts-one-tree-20261031/world337-evidence/package2-parchment-390.png) · [מקבצי הפוסטים](../../audits/posts-one-tree-20261031/world337-evidence/package2-shelf-390.png). הצילומים מבניית המועמד המקומית, אורח ב־390×844 או 1440×844, במסלול `/world` עם כרטיס 685 והמדור המעובד פתוח.

**חיבורי נתונים נפרדים.** [תרגול 5 הערכים](../../audits/posts-one-tree-20261031/WORLD337_TREASURY_DATA_REHEARSAL.sql), SHA-256 ‏`eefcc99a2d8ef0058fa9aca0e42b70650de010d2e476c2e07d2ef4a5ef51b13b`. זהו מקטע חמשת הערכים מתוך התרגול המבודד שהתקבל במסירה הקודמת, ובו שמונה מסלולי פוסט ומספר ו־15 הופעות של תשעה חישובים. גיבובי שלושת הפוסטים אומתו שוב בקריאה בלבד. תוצאות התרגול הקודם היו תשעה צמתים ו־16 קשתות, עם אפס תוספות בהרצה חוזרת והחזרה לאחור בסיום. הטלאי צורך את החומר שכבר הותר לקריאה ויכול להיכנס בלי להחיל את חיבורי הנתונים. הפעולות על הגרף ייבדקו לאישור בנפרד מול תמונת מצב של הייצור העדכני.

**פרסום תוכן וחזרה.** חבילה 2 פונה לפריטים שכבר פומביים. קבלת תוכן חדש מתבצעת לפי שערי האימות והפרסום הקיימים. נקודת החזרה לקוד היא הפריסה המאומתת של חבילה 1, שאותה מזהים ורושמים לפני העברת הדומיינים לחבילה 2. ניתן לשחזר מקומית את עץ חבילה 1 בהסרת טלאי חבילה 2. לחיבורי הנתונים ייקבע יעד חזרה נפרד לפי השורות שיאושרו ויושפעו בפועל.

### מפקד 13 המשפחות · חתך המסירה

הספירה בכל שורה היא מעובד ומחובר, מעובד וחסר חיבור, חלקי, ללא תיעוד מספק. מדובר בחתכים בעלי מזהים שונים וחפיפה ביניהם. חיבורי קריאה והחלת קשר בעץ נמדדים בנפרד.

| משפחה וחתך | מחובר | חסר חיבור | חלקי | ללא תיעוד |
|---|---:|---:|---:|---:|
| מספרים וביטויים · ביטויי מנוע פומביים | 500 | 12,094 | 0 | 0 |
| נושאים והתכנסויות · כרטיסי נושא | 150 | 50 | 4 | 0 |
| ממצאים וקהילה · בהיטל הציבורי | 967 | 3,317 | 6,008 | 0 |
| הודעות, ערוצים וחוקרים | 519 | 476 | 1,582 | 1,189 |
| פוסטים וסדרות · מפת המציאות ושבילי שפה | 4 | 3 | 1 | 1 |
| מדיה · תמונות פומביות | 2,028 | 153 | 19 | 0 |
| ספרים ופסוקים · ספרים פעילים | 1 | 6 | 0 | 0 |
| שפות ושיטות · גשרי שפה | 12 | 0 | 1 | 0 |
| אירועים, שנים ומקומות · אירועים ושנים פעילים | 125 | 0 | 6 | 0 |
| מחקר מרחבי · מודלים פעילים | 6 | 0 | 0 | 0 |
| צפנים · רשומות ELS שפורסמו | 1 | 85 | 0 | 0 |
| מסעות, מחקר אישי ורזיאל | — | — | — | — |
| מטטרון והחלטות ארכיון | — | — | — | — |

צבי לפי זהות החוקר מופיע בחתך ההודעות בחלוקה **519 / 223 / 438 / 219**. בחתך הווידאו תועדו 258 תמלולים במעמד פרסום וחמש טיוטות, וכיסוי הקישורים לפי נכס טרם נמדד. שמעון נשאר במסלול הקבלה שלו. את ששת המועמדים להתכנסות במדגם ה־50 שומרים להכרעה לצד 44 זהויות הממצא, לפי חוזק ראייתי, יופי, עומק וחשיבות מחקרית כצירים נפרדים. [צילום 685](../../audits/posts-one-tree-20261031/world337-evidence/treasury-sample-685-390.png) · [לילה](../../audits/posts-one-tree-20261031/world337-evidence/treasury-dark-390.png) · [יום](../../audits/posts-one-tree-20261031/world337-evidence/treasury-light-390.png) · [קלף](../../audits/posts-one-tree-20261031/world337-evidence/treasury-parchment-390.png).

דוח הכיול המלא כולל חומר שזכאותו לפרסום טרם הוכרעה. המקור נשמר בתשתית המשותפת ובמסירה `c5908dca-2f29-4acb-9761-22e36d20cc74`, SHA-256 `3d6ad6aa619fe093680008af6d2420e995ebc8a3a06b39a0a533ac642f764681`. דוח האצוות המלא במסירה `1f854841-b50f-47cc-aeb4-c424af4a6ee4` נשמר בגיבוב `f9c48ed2b7d8e0ecf28c6011c71fc06ad37498ec4494eb7cc5bfbf890a3904ad`. ממצאי החתך, הצילומים וקישורי המקור הציבוריים מובאים כאן.

### אצוות צבי · חיבורים מאומתים שמחכים לפרסום

בחתך שני החישובים נמצאו **שני מקורות ציבוריים בזהות צבי ושני ביטויים מאומתים**, לכל אחד רשומת ביטוי ציבורית יחידה וצומת מספר פעיל. בשתי הרשומות חסר צומת ביטוי מחובר. הספירה בעץ נשארה **0 מחוברים מתוך 2**. מספר החישובים באצוות צבי עם ראיה מלאה להכנת חיבור עלה **מ־1 ל־2**. הספירה אינה קידום של רשומת הממצא.

| חישוב | ראיה ושינוי שמובא לביקורת | מקור |
|---|---|---|
| ובחרת בחיים · 686 רגיל | מקור מדויק, התאמת מנוע שמורה ומזהה ביטוי `5f06801a-3216-4a73-a313-42339fa9c475`. צומת מספר `0954a967-290c-4777-b993-9e16ee071cdb`. בתרגול הקודם הוכן קשר שוויון אטומי אחד. 1372 באותה הודעה ממתין לרשומת ביטוי ציבורית בכתיב המדויק. | [הודעת צבי](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3A8ec5ff12-ec22-493c-9611-9738355c00e8#source-occurrence-8ec5ff12-ec22-493c-9611-9738355c00e8) |
| השגחה פרטית · 1020 רגיל | הממצא `2860d1b5-8701-4d4e-afa1-e74c8955a4f4` מאושר וערך המנוע השמור 1020. רשומת הביטוי `47b9757f-1bea-48c3-b0b5-c9e117da0d9c` מאומתת ופומבית. צומת מספר `28103654-e01c-46c2-a64c-dd5a08075ff9` פעיל. מוכן לביקורת קשר אחד מאותו ביטוי לצומת, עם ההודעה כראיה ומזהה הממצא הקיים. | [ממצא והמשך למקור](https://sod1820.co.il/world?finding=2860d1b5-8701-4d4e-afa1-e74c8955a4f4#finding-2860d1b5-8701-4d4e-afa1-e74c8955a4f4) · [הודעת צבי](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3A94be5c72-3042-4c61-8fe7-134ce57b3edc#source-occurrence-94be5c72-3042-4c61-8fe7-134ce57b3edc) |

ב־1020 נשמרת גרסת הודעת המקור לפי SHA-256 `85a841e172bb2f48c4864bb27db5bdffcacd2958e89f64e1d20e7b5e7f930a67`. פוסט `5038` הוא הופעה ציבורית נוספת של הביטוי והערך. בענף נוספה לו כתובת מדויקת לפסקה ״1020 = השגחה פרטית״ דרך קורא הקטעים הקיים, ללא שינוי בגוף הפוסט. בדיקת אורח בנייד פתחה עוגן יחיד בגיבוב גרסת הפוסט `c9cdc43d70662da2df256ab60ae757ccbd242cab85262dce05a43664ac089b3d`. בספירת האצווה הופעות מדויקות של 1020 זמינות לעיון מ־1 ל־2 בענף. הפוסט נשאר הופעה משלימה, והטקסט בו אינו נספר כראיה עצמאית. [הפוסט הציבורי](https://sod1820.co.il/post/hashgacha-pratit-1020).

בשלב הפרסום בודקים באותה פעולה את זכאות המקור, התאמת הגיבוב, זהות הביטוי, קיומו של צומת המספר והיעדר קשת זהה. ההחלה המיועדת היא קשר באותו מנגנון עץ. אישור הפרסום של הממצא ודרגת הנראות של הביטוי נשארים כפי שהם. הקשר יוכל לשמש את אוצר המלוכה לפי שערי הקבלה הקיימים. פרסום והצגה בחזית נבדקים בנפרד. סדר החזרה של חבילת נתונים דורש צילום לפני החלה וכולל רק את השורות שהחבילה הוסיפה. אין מחיקת מקור או ממצא.

<a id="world337-zvi-atomic"></a>

### חבילה 3 · אצוות חיבורים ראשונה של צבי לביקורת

בדיקת הקריאה העלתה את מספר החישובים המוכנים להצעת חיבור משניים לחמישה. כולם בשיטה רגילה, על בסיס אימות ששמור במערכת. חמישה מזהי חישוב שומרים שמונה הופעות בשש הודעות. שלוש הופעות סווגו כחזרות של אותו חישוב. כל שש הודעות המקור נפתחו כאורח בנייד עם ייחוס לצבי.

| חישוב | תוצאת בדיקת הקריאה | הודעות המקור |
|---|---|---|
| חי · 18 | שתי הופעות עם התאמה מפורשת בבדיקת המנוע ותיעוד הערך בהודעות. הביטוי „אל-הים” באותו מקבץ נשאר לבירור זהות הביטוי. | [הופעה ראשונה](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3A0aa06aeb-08c9-479b-8479-1e17a763d9f3#source-occurrence-0aa06aeb-08c9-479b-8479-1e17a763d9f3) · [חזרה במקור נוסף](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3Aa5eb3b6c-2a03-4970-8a6d-333eee7446fd#source-occurrence-a5eb3b6c-2a03-4970-8a6d-333eee7446fd) |
| כרמים · 310 ועשרים · 620 | שני חישובים נפרדים. שני הערכים מופיעים במפורש בכל אחת משתי ההודעות, עם ארבע רשומות אימות קיימות. שלמות החילוץ של ההודעות נשארת פתוחה. | [הופעה ראשונה](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3Ab0d16169-e7a8-424a-984f-9c7435d12594#source-occurrence-b0d16169-e7a8-424a-984f-9c7435d12594) · [חזרה במקור נוסף](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3Abeb34cf8-de31-413e-af6e-73efabceda24#source-occurrence-beb34cf8-de31-413e-af6e-73efabceda24) |
| ובחרת בחיים · 686 | הופעה אחת עם אימות אטומי. 1372 באותה הודעה מחכה לזהות ביטוי פומבית בכתיב המקור. | [הודעת צבי](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3A8ec5ff12-ec22-493c-9611-9738355c00e8#source-occurrence-8ec5ff12-ec22-493c-9611-9738355c00e8) |
| השגחה פרטית · 1020 | הופעת הודעה אחת עם התאמת מנוע. ההופעה המשלימה בפוסט 5038 מתועדת בנפרד, מחוץ לספירת ההודעות. | [הודעת צבי](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3A94be5c72-3042-4c61-8fe7-134ce57b3edc#source-occurrence-94be5c72-3042-4c61-8fe7-134ce57b3edc) |

[בדיקת הקריאה ומזהי האצווה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_PREFLIGHT.sql), SHA-256 ‏`7934fbdab8b2b16862e3f422d3b389fe4608c00a025a85f4b6dcba7a66f4b7b7`. ‏5/5 עברו את בדיקת הייחודיות, צומת מספר פעיל, רשומת ביטוי פומבית, מקור תקף, גיבוב תוכן, מזהה חוקר ואימות המנוע הקיים. הספירה בפועל בעץ היא 0 מתוך 5 מחוברים. השינוי המוצע לאישור עתידי הוא קשת שוויון אחת לכל ביטוי ב־`gw:<id>`, עם כל הופעות המקור כראיות לאותה קשת.

**גבול החבילה והחזרה.** זו בקשה לאשר את היקף החיבורים של אצוות הנתונים. רשומות המקור והממצא וההרשאות הן ראיות לאצווה. לפני ביצוע מקפיאים תמונת מצב של חמשת מצביעי הביטוי ומזהי הצמתים והקשתות שנוצרו בפועל, ומאמתים מחדש את גיבובי המקורות. חזרה תתייחס רק לשינויים שיימדדו באותה החלה ובאישור נפרד. תרגול הקישור של 686 נשמר כראיה קודמת. [תרגול מלא של חמשת החיבורים](#world337-approval).

<a id="world337-approval"></a>

## 337 · מסירת אישור אחת · קוראים, אוצר המלוכה וחיבורי צבי

ההכרעה היא על שחרור קוד אחד, לפי סדר חבילות 1 ואז 2 לאחר קבלת חלון #1621, ועל החלת אצוות צבי כפעולת נתונים עצמאית. שני טלאי הקוד נשמרים במלואם כמועמדים נפרדים. מקור ההחלטה לשחרור הוא `deploy_on_request` v4 §§1–6, תיאום v18 ומסמך 37 §12.10.6.

| פעולה במסירת האישור | מצב והיקף |
|---|---|
| חבילה 1 · קוראים וחיבורים | עץ עצמאי `6d76af9572ed252d0e8fa17f224bbc1ae652c8f7` מעל `4e00f2f7`. נקודת הכניסה לחבילה 2. [טלאי 1](../../audits/posts-one-tree-20261031/WORLD337_READERS_RELEASE_01.patch) |
| חבילה 2 · אוצר המלוכה | `BUNDLE_WITH(WORLD337_PACKAGE_1)`. הקריאה הציבורית משתמשת בעוגנים של חבילה 1. שש קבוצות ועשרה חישובים נבדקו עם הנתונים שכבר פומביים. [טלאי 2](../../audits/posts-one-tree-20261031/WORLD337_TREASURY_RELEASE_02.patch) |
| פריסת הקוד המתואמת | `BLOCKED_BY(1621_LIVE_ACCEPTANCE)`. ‏#1621 עדיין טיוטה פתוחה בראש `120e122e`. לאחר קבלת החלון מאמתים את בסיס `main` החדש, מריצים את שערי הקבלה ומגישים SHA אחד מדויק לפריסה. מיזוג לשלביו, פריסה ושיוך הדומיינים מחייבים החלטה מפורשת על הפעולה והיעד. [#1621](https://github.com/zuriel337/sod1820/pull/1621) |
| חבילת נתונים · צבי | `world_337_zvi_atomic_01` הוחלה בייצור באישור מפורש. חמש קשתות שוויון, חמש ישויות ביטוי ושמונה ראיות. [קבלת הייצור](#world337-zvi-live-acceptance) |

### ראיית השילוב ונקודת החזרה לקוד

- בדקנו החלה לפי הסדר והסרה בסדר הפוך על שלושה בסיסים. על `main` ‏`4e00f2f7` התקבל עץ משולב `57b037b2ee0b4a707d129efcedd78ffd6d5d30b4`. על ראש טיוטת #1621 ‏`120e122e` התקבל `27a726dc3667eb6724ec1082a54ae51b092a8d4f`, ועל ראש #1630 ‏`509c4ad1` התקבל `10b476eff7be1e88b5a041ee0d84ff13bb7b48d6`. בכל בסיס הסרת טלאי 2 שחזרה בדיוק את עץ חבילה 1, והסרת טלאי 1 שחזרה בדיוק את הבסיס. הבדיקות על שני ראשי הטיוטות הן ראיית תאימות מקומית.
- על העץ המשולב מעל טיוטת #1621 עברו 50/50 בדיקות דפדפן קנוניות, 34 בדיקות ממוקדות ובניית ברירת המחדל. בבניית הקורא המקומית עברו גם שש פתיחות המקור, חזרה מדויקת ב־898, בקרה על טעינה לפי דרישה ותרחיש ממצא פוסט סינתטי. תקציב המסגרת היה 46,287 מתוך 46,990 בתים דחוסים. שני הטלאים הקפואים שומרים על #1628, הקוראים, האינדקס וסיפור המטוס. ליטוש העיצוב ממתין להכרעה הרוחבית.
- בדיקת הלוח מצאה בחפיפה לקוד רק את הטיוטות הוותיקות #1478 ו־#1447 בקובץ הציר. הן מסווגות מושהות. המועמד ממשיך את הציר הפעיל של 2029, ומבחני החזרה והיחידה המדויקת מכסים את היכולות שנכללו בו. מציינים את החפיפה בבקשת השחרור. [#1478](https://github.com/zuriel337/sod1820/pull/1478) · [#1447](https://github.com/zuriel337/sod1820/pull/1447)
- בשחרור משותף נקודת החזרה התפעולית היא פריסת הייצור המאומתת שתהיה פעילה מיד לפני העברת הדומיינים. רושמים אותה אחרי קבלת #1621. חזרה לחבילה 1 לבדה אפשרית ברמת עץ הקוד, ואם היא לא נפרסה קודם, תידרש פריסה מאושרת של אותו עץ. בבדיקה הנוכחית האתר עדיין הצביע על פריסת #1628.

<a id="world337-zvi-rollback"></a>

### אצוות צבי · החלה וחזרה שנבדקו

ב־PostgreSQL 17 מבודד ללא רשת או פורטים, עם הפונקציות הקנוניות ליצירת צומת וקשת ומדיניות קריאת האורח, הוחלו **18, 310, 620, 686 ו־1020** בעסקה אחת. נוספו חמישה צומתי ביטוי וחמש קשתות. אורח ראה את כל החמישה ושמונה הופעות המקור. ההרצה החוזרת הוסיפה אפס. חזרה בעסקה ובחיבור חדשים, מן הקבלה המקורית, החזירה את תמונת המצב המקומית לגיבוב זהה.

| בדיקה | תוצאה מבודדת |
|---|---|
| צומת ביטוי וקשת שוויון לכל מספר | 0 → 5 → 0. שלוש הופעות חוזרות נשמרו בתור ראיות בתוך הקשתות של החישובים הקיימים. |
| מקורות, ממצאים, רשומות ביטוי ובדים שמורים | תמונת המצב זהה לפני, אחרי ההחלה ואחרי החזרה. זהות הצומת היא `gw:<word_id>`; אין עדכון למצביע ברשומת הביטוי. |
| שינוי מקור, פרטיות ממצא או מספר, אימות, פעילות צומת או זהות מתנגשת | שישה תרחישים נעצרו ללא אישור עסקה. |
| שינוי קשת או תלות חדשה בקשת, כינוי, נושא או רשומת מחקר | חמישה תרחישים עצרו את החזרה. גם שגיאת מפתח זר ביטלה את כל עסקת החזרה. |

- [בדיקת קריאה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_PREFLIGHT.sql), SHA-256 ‏`7934fbdab8b2b16862e3f422d3b389fe4608c00a025a85f4b6dcba7a66f4b7b7`. הקריאה החוזרת בייצור אימתה 5/5 מועמדים עם 0 צומתי ביטוי מחוברים.
- [החלה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_APPLY.sql), SHA-256 ‏`06c50629ec162acb3ebfbd7a3e65c297d09515a7ee776ea2d38ada6af08d4717`. מריצים את בדיקת הקריאה באותה עסקת `SERIALIZABLE` אחרי נעילת הגרף המתועדת. שומרים את הקבלה המקורית לפני סגירת העסקה ומאמתים תוצאה אחריה. הקבלה כוללת את מזהי חמשת הצמתים והקשתות ואת תמונת השורה של כל אחד.
- [חזרה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_ROLLBACK.sql), SHA-256 ‏`9af96e1605657194cd8379189bd54f7fce8c9c814e74b792793cd93e5e8d5313`. טוענים את הקבלה המקורית לעסקת `SERIALIZABLE`. התסריט נוגע רק בעשר הרשומות שנוצרו ואומת שכל אלה הוסרו בתרגול. הגיבוב של תמונת המצב המקומית לפני ואחרי החזרה הוא `a6f59819e8fec6f772dec072d07cdcb84a4fae98560181fbbbd8f267f14cda93`.

**חיבורי הפוסטים.** עדכון מצביע הצומת בגרסה הקודמת הפעיל את `trg_bidim_sync` בכל עדכון של `gematria_words`. הגרסה המתוקנת מאמתת את הרשומות וקוראת אותן בלבד. תרגול החיבור המתוקן מופיע בהמשך. [חיבורי פוסטים ללא חישוב חוזר](#world337-post-links-rehearsed)

<a id="world337-zvi-final-approval"></a>

### 337 · אישור סופי להחלת חמשת חיבורי צבי לפני חלון #1621

ההיקף בסעיף זה אושר ובוצע. [קבלת הייצור ובדיקת המקורות](#world337-zvi-live-acceptance)

כיוון השחרור המשותף של חבילות הקוד 1 ו־2 אושר. הטלאים נשמרים בנפרד ומיועדים לפריסה אחת, לאחר קבלת חלון #1621 ושערי השחרור. חמשת חיבורי צבי הראשונים כשירים להגשת אישור נתונים עצמאי לפני החלון.

**ראיית העצמאות.** בראש #1621 ‏`120e122e57c35378c482a9ecb0e6da8360f5bc91` נבדקו תסריטי המדידה, הקבלה והחזרה מול הגדרות הפונקציות בייצור בקריאה בלבד. המדידה משתמשת באירועי פעילות, כניסות, הפעלות ובזכאות הציבורית של רשומות הביטויים. מטמון מרכז הגילויים משתמש במוני השינויים של רשומות הביטויים ובמקורות הנתונים שלו. הקשתות וחמש ישויות הביטוי החדשות אינן קלט לקריאות האלה. כתיבת #1621 לגרף עוסקת בצומת חוק המדידה בלבד. שתי הפעולות עשויות לבקש נעילה על אותה טבלה, ולכן יש לסיים את פעולת צבי לפני פתיחת חלון המדידה. לפי רשומת החלון `a3e1d7d2-b1f8-4f00-9c36-12675e566167`, הוא נפתח ב־2.12.2026 ב־23:15 UTC, שהן 01:15 בישראל ב־3.12.2026. [מסירת חלון #1621](https://github.com/zuriel337/sod1820/blob/120e122e57c35378c482a9ecb0e6da8360f5bc91/docs/reviews/measurement-closure-20261127/HANDOVER.md)

**הפעולה המדויקת לאישור.** החלת `world_337_zvi_atomic_01` בייצור בעסקה אחת, עבור **18, 310, 620, 686 ו־1020**. הקריאה העדכנית בייצור מצאה חמישה מועמדים כשירים ואפס מצמתי האצווה ואפס מקשתותיה. ההחלה תיצור חמישה צומתי ביטוי לפי `gw:<word_id>` וחמש קשתות `equals` למספרים הקיימים, עם שמונה הפניות מדויקות למקורות בתוך ראיות הקשתות. רשומות המקור, הביטויים, הממצאים והבדים נשארות בקריאה בלבד. [היקף הקלט והחזרה שנבדקו](#world337-zvi-rollback)

1. משתמשים רק בתסריטים ובגיבובים שבקומיט `06ddecb2f1098ee0c13d71c4d1c5b986a9ca2dd5`, המפורטים לעיל. אחרי אישור מפורש ולפני פתיחת חלון #1621 פותחים עסקת `SERIALIZABLE`, קובעים `lock_timeout` של 3 שניות ו־`statement_timeout` של 15 שניות, ונועלים את `public.nodes` ואת `public.edges` ב־`SHARE ROW EXCLUSIVE`. [תסריט ההחלה הקפוא](https://github.com/zuriel337/sod1820/blob/06ddecb2f1098ee0c13d71c4d1c5b986a9ca2dd5/audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_APPLY.sql)
2. יוצרים בתוך העסקה טבלה זמנית `world337_zvi_preflight ON COMMIT DROP` מתוצאת בדיקת הקריאה הקפואה. ממשיכים רק אם אותם חמישה מועמדים כשירים וכל חמשת הקישורים עדיין חסרים. שינוי בראיה, התנגשות, שגיאת נעילה או פתיחת החלון מחייבים עצירה לפני אישור העסקה. [בדיקת הקריאה הקפואה](https://github.com/zuriel337/sod1820/blob/06ddecb2f1098ee0c13d71c4d1c5b986a9ca2dd5/audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_PREFLIGHT.sql)
3. מפעילים את תסריט ההחלה, בודקים בדיוק חמש תוצאות ושומרים את `world337_zvi_receipt` עם מזהי הצמתים והקשתות ותמונת כל שורה לפני `COMMIT`. בקריאה נפרדת מאמתים את חמשת הצמתים, חמש הקשתות ושמונה הופעות המקור. הקבלה היא הקלט לתסריט החזרה שנבדק במסד המבודד. [תסריט החזרה הקפוא](https://github.com/zuriel337/sod1820/blob/06ddecb2f1098ee0c13d71c4d1c5b986a9ca2dd5/audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_ROLLBACK.sql)

<a id="world337-post-links-rehearsed"></a>

### חיבורי פוסטים ללא חישוב חוזר

תסריט התרגול מאמת ונועל לקריאה את הפוסטים, הביטויים והשיטות המדויקים, ומחבר את הזהויות הקנוניות `wp:<post_id>` ו־`gw:<word_id>` דרך פונקציות העץ הקיימות. מדרגת הפרסום, השיטה, ראיית היחידה וגיבוב המקור נבדקים גם כשנמצא צומת או קשר קיימים. הקריאה הקנונית פותרת את זהות הביטוי דרך הגרף, כך שאפשר להשאיר את רשומת הביטוי בקריאה בלבד. הטריגר נשאר פעיל.

במסד מבודד האורח ראה שמונה מסלולי פוסט ומספר ו־15 הופעות חישוב. נמדדו אפס כתיבות לפוסטים, לביטויים ולבדים. נוצרו תשעה צמתים ו־16 קשתות. הרצה חוזרת הוסיפה אפס, ותרגול החזרה החזיר תמונת מצב זהה. שינוי בתוכן המקור, הפיכתו לפרטי, השבתת שיטה או הפיכת מספר לפרטי עצרו את העסקה. תסריט התרגול מסתיים ב־`ROLLBACK`. [גרסת התרגול שנבדקה לראשונה](https://github.com/zuriel337/sod1820/blob/f1a4afe3f8c229bf28b5464945e4d95e1522b5cb/audits/posts-one-tree-20261031/WORLD337_TREASURY_DATA_REHEARSAL.sql) · [הגרסה עם קבלת החזרה](#world337-next-data-approval)

### אצוות ההמשך של צבי · חמישה חישובים מארבע הודעות

אומתו חמישה חישובים בשיטה רגילה עם תוצאת מנוע שמורה, ממצא ציבורי מאומת ושורת מקור שבה מופיעים הביטוי והמספר. כל ארבע ההודעות נושאות את אותו מזהה כותב קנוני של צבי. קרדיט המקור מוצג כלשונו, פעם אחת `צבי (OPOC)` ושלוש פעמים `OPOC1 OPOC1`. שני החישובים 76 ו־760 חולקים הודעה אחת ושומרים על זהויות חישוב נפרדות.

| חישוב קיים | הודעת מקור ציבורית |
|---|---|
| חכם · 68 | [הודעת צבי](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3Ad50965ea-23b4-4fc2-a83e-7c9464d03e9a#source-occurrence-d50965ea-23b4-4fc2-a83e-7c9464d03e9a) |
| מזבח הזהב · 76, עצרת · 760 | [הודעה אחת עם שני החישובים](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3Ad1243b76-228f-4f8e-9c6c-672a2ec4c838#source-occurrence-d1243b76-228f-4f8e-9c6c-672a2ec4c838) |
| יברך · 232 | [הודעת צבי](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3A205f8fed-8851-4dcb-9af0-10901bb9d43e#source-occurrence-205f8fed-8851-4dcb-9af0-10901bb9d43e) |
| יקח נא מעט מים · 378 | [הודעת צבי](https://sod1820.co.il/world?view=source-occurrence&sourceRef=channel_updates%3Ada0fd602-2b99-46e6-b2f1-976a4f3cd453#source-occurrence-da0fd602-2b99-46e6-b2f1-976a4f3cd453) |

במסד מבודד נוספו חמישה חיבורי מספר וחמש הפניות להופעות המקור. כולן היו קריאות לאורח. הרצה חוזרת הוסיפה אפס, והחזרה מחיבור נפרד שחזרה את גיבוב המצב `8fee2226889b14f29b690f49ede6396ac234d975755a1720a79bd10d8f00e790`. בדיקת אורח בדפדפן נייד על המועמד המקומי פתחה את ארבע ההודעות לפי מזהה, עם חמש הופעות הביטוי ועם הקרדיט שנשמר בכל הודעה. ל־1486, ״הכנסת ספר תורה״, קיים חישוב מאומת. בהודעה שנבדקה עדיין חסרה שורת מקור המעידה במדויק על הביטוי והערך יחד. החיבורים האלה נשארים בשלב הכנה. גיבוב בדיקת הקריאה SHA-256 ‏`04ab9320771755513a8d84412338aadf388e860cbed8cd3db68b453c4a57a120`. [בדיקת זכאות והראיות](../../audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_NEXT_PREFLIGHT.sql)

<a id="world337-zvi-live-acceptance"></a>

### 337 · קבלת ייצור של `world_337_zvi_atomic_01`

העסקה המאושרת הוחלה ב־1.12.2026 ב־20:15:49 UTC, לפני פתיחת חלון #1621. בדיקת הקריאה מצאה 5/5 כשירים ואפס חיבורי אצווה קיימים. ראש המדידה `e1137b0310150068a136703f6ef838b4ad9f3051` שינה את מתג החיתוך בלקוח ואת תיעודו. 26 הקבצים במניפסט המדידה נותרו ללא שינוי וגיבוב המניפסט נשמר `d60c2142be23c2b214c914925b979e97c8b82db1d241899178e55de2dd86cf05`. הקוראים החיים של המדידה שנבדקו אינם צורכים את קשתות האצווה. חלון המדידה וראשו נשמרו. [מסירת המדידה בראש שנבדק](https://github.com/zuriel337/sod1820/blob/e1137b0310150068a136703f6ef838b4ad9f3051/docs/reviews/measurement-closure-20261127/HANDOVER.md)

קריאה נפרדת לאחר העסקה התאימה לקבלה במזהי **חמשת הצמתים, חמש הקשתות ושמונה הופעות המקור**. קריאת אורח החזירה את כל עשר רשומות הגרף במלואן, שש הודעות מקור ייחודיות ואת שמונת הממצאים הציבוריים. גיבוב קבלת ההחלה המקורית SHA-256 ‏`a0783171e2a520f88332b80960b1f789af50a695d9273cc54a94505fd1719d82`. החזרה משתמשת בקבלה זו ובתסריט הקפוא בכפוף לאישור. [קבלת ההחלה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_01_RECEIPT.json) · [תסריט חזרה קפוא](https://github.com/zuriel337/sod1820/blob/06ddecb2f1098ee0c13d71c4d1c5b986a9ca2dd5/audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_ROLLBACK.sql)

בדפדפן במידות נייד, כאורח באתר החי, עברו 8/8 הופעות בניווט בתוך העולם. בכל הופעה הוצגו הודעת המקור לפי המזהה, הקרדיט של צבי, הממצא הנכון וכתובת לממצא המלא. טעינות מסמך אוטומטיות חוזרות החזירו גם 403. אימות שמונת המסלולים נעשה בניווט בתוך אותו דף בעולם, לאחר פתיחת האתר ללא התחברות.

| מספר | הופעות המקור באתר החי |
|---|---|
| 18 | [הופעה 1](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3A0aa06aeb-08c9-479b-8479-1e17a763d9f3&focusedFinding=38ac8d16-9bee-4292-97c6-b02b0eee8cf6&via=zvi#source-finding-38ac8d16-9bee-4292-97c6-b02b0eee8cf6) · [הופעה 2](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3Aa5eb3b6c-2a03-4970-8a6d-333eee7446fd&focusedFinding=6487bd9b-6b3a-49d2-b1d8-ac8e4457658d&via=zvi#source-finding-6487bd9b-6b3a-49d2-b1d8-ac8e4457658d) |
| 310 | [הופעה 1](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3Ab0d16169-e7a8-424a-984f-9c7435d12594&focusedFinding=1035fa36-8a32-441d-8672-e36e89f857f1&via=zvi#source-finding-1035fa36-8a32-441d-8672-e36e89f857f1) · [הופעה 2](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3Abeb34cf8-de31-413e-af6e-73efabceda24&focusedFinding=1d9997ba-844e-4828-8dd4-529464b3cdd9&via=zvi#source-finding-1d9997ba-844e-4828-8dd4-529464b3cdd9) |
| 620 | [הופעה 1](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3Ab0d16169-e7a8-424a-984f-9c7435d12594&focusedFinding=f613a512-de1c-4d3c-b52e-095894b22ab8&via=zvi#source-finding-f613a512-de1c-4d3c-b52e-095894b22ab8) · [הופעה 2](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3Abeb34cf8-de31-413e-af6e-73efabceda24&focusedFinding=0d10051c-00dd-4c1c-99c7-4c1403eb5f98&via=zvi#source-finding-0d10051c-00dd-4c1c-99c7-4c1403eb5f98) |
| 686 | [הופעה 1](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3A8ec5ff12-ec22-493c-9611-9738355c00e8&focusedFinding=67350db7-c72c-4e60-9a22-9b98f7aace6c&via=zvi#source-finding-67350db7-c72c-4e60-9a22-9b98f7aace6c) |
| 1020 | [הופעה 1](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3A94be5c72-3042-4c61-8fe7-134ce57b3edc&focusedFinding=2860d1b5-8701-4d4e-afa1-e74c8955a4f4&via=zvi#source-finding-2860d1b5-8701-4d4e-afa1-e74c8955a4f4) |

<a id="world337-next-data-approval"></a>

### 337 · החלטה אחת לשתי אצוות הנתונים הבאות

שתי עסקאות עצמאיות מוצעות כחבילת אישור אחת לאחר קבלת #1621 ובדיקת היעדים הציבוריים. כל עסקה עוצרת בשינוי ראיה, זהות, זכאות או ספירה. כל קבלה נשמרת בנפרד, כדי שחזרה מאחת האצוות תשפיע רק על הרשומות שיצרה. המסירה כוללת תסריטים לתרגול ואינה החלה. פריסת הקוד של חבילות 1 ו־2 ממשיכה דרך שערי השחרור שלה.

| אצווה | שינוי מדויק |
|---|---|
| `world_337_zvi_atomic_02` | חמש ישויות ביטוי וחמש קשתות `equals` עבור **68, 76, 232, 378 ו־760**. חמש הופעות בארבע הודעות. תרגול המחולל כלל החלה, אפס תוספות בהרצה חוזרת וחזרה בעסקה נפרדת. גיבוב המצב ששוחזר `148ae96abce61ac6529781650b94277d9f7ffeb368f1a8b9efbfafe96a67ed83`. [מחולל התרגול](../../audits/posts-one-tree-20261031/WORLD337_ZVI_ATOMIC_NEXT_PREPARE.py) · [ראיות וקישורים](#אצוות-ההמשך-של-צבי--חמישה-חישובים-מארבע-הודעות) |
| `world_337_batch_03` | הפוסטים **5018, 5078 ו־5084** והמספרים **611, 1258, 3148, 878 ו־898**. תשעה צמתים חדשים, כולל צומת המספר 3148, ו־16 קשתות חדשות. קשת השוויון הקיימת של ״תורה״ ו־611 נשמרת. שמונה יחידות מדויקות עם 15 הופעות חישוב. חזרה בעסקה נפרדת שחזרה את תמונת המצב `7c70ed8f6f2913a711d1deda9dce212938db35cf3f50aca076d6fbdc30a99bfd` ונעצרה כשהשתנתה קשת בקבלה. [תרגול וקבלה](../../audits/posts-one-tree-20261031/WORLD337_TREASURY_DATA_REHEARSAL.sql) · [תסריט חזרה](../../audits/posts-one-tree-20261031/WORLD337_TREASURY_DATA_ROLLBACK.sql) |

קריאה בייצור מצאה חמישה חישובי צבי כשירים, התאמה מלאה לגיבובים של שלושת הפוסטים ותשעה חישובי פוסט כשירים. ספירת רשומות האצוות החדשות היא אפס בייצור. ספירת התרגול אחרי החלה היא חמישה צמתים וחמש קשתות לצבי, ותשעה צמתים ו־16 קשתות לפוסטים.

תוצרי `WORLD337_ZVI_ATOMIC_NEXT_PREPARE.py` להחלה ולחזרה ניתנים לבדיקה בלי חיבור למסד. גיבובי SHA-256 הם `010b3fc6820ab47f46628fe39f4f8d7cd0e7391e3c8976b34a25d080411eb500` ו־`4bdbd4960954599ff87b652ca5e76be877e5bf1424c08e4e2c34222979fcc3db`. הגיבובים בקובצי הפוסטים לתרגול ולחזרה הם `9a20279024e71397fd3ba547bc199efa89163f3526848071c08884de3ff723e3` ו־`21a919395c28279f2377058a6c8c8a192743bac187227c7dfc1b167957d7e79c`.

לאחר אישור החלה משתמשים בגוף תסריט התרגול שנבדק. רק כאשר בדיקות הזכאות והקבלה עוברות, שומרים קבלה מקורית ומאשרים את העסקה במקום ה־`ROLLBACK` הסופי. באצוות צבי הקבלה צריכה לכלול את חמשת ערכי המדגם וחמש הופעות המקור. באצוות הפוסטים הקבלה צריכה לכלול תשעה צמתים ו־16 קשתות. בודקים אפס כתיבות לרשומות הביטוי, הפוסטים, המקורות והבדים. לחזרה מורשית מייבאים את קבלת העסקה המקורית לטבלה הזמנית שבקובץ החזרה, בעסקת `SERIALIZABLE`, ומאשרים רק לאחר שהבדיקה מחזירה את הכמות המדויקת. תרגול הפוסטים כלל את הטריגר הקנוני ופונקציות הגרף הקיימות.

<a id="world337-expanded-data-approval"></a>

### 337 · אישור נתונים אחד אחרי קבלת #1621

הבקשה כוללת 217 חישובי צבי ואת אצוות הפוסטים שכבר נבדקה. אלה 11 עסקאות מתועדות בסדר ההחלה שלהלן. בתמונת המצב הנוכחית כל העסקאות יחד יוסיפו **226 צמתים ו־233 קשתות**. חמשת חיבורי צבי שכבר הוחלו בייצור נשמרים מחוץ להיקף. ההצעה כפופה לקבלת #1621, לאישור הנתונים המפורש ולפתיחה חוזרת של היעדים המדויקים. שינוי במספרים, בגרסה, בזכאות או במזהים עוצר לפני אישור אותה עסקה. [#1621](https://github.com/zuriel337/sod1820/pull/1621)

| סדר | פעולה | לפני ואחרי האישור אם בדיקות הקבלה עוברות |
|---|---|---|
| 1 | `world_337_zvi_atomic_02` | 0 → 5 צומתי ביטוי, 5 קשתות ו־5 הופעות בארבע הודעות. [המסירה הקודמת](#world337-next-data-approval) |
| 2 | `world_337_zvi_atomic_03` עד `world_337_zvi_atomic_11` | 0 → **212 צומתי ביטוי, 212 קשתות ו־342 הופעות**. 417 רשומות ממצא קיימות נשמרות כראיות ב־206 הודעות, ל־111 דפי מספר קיימים. [רשימת האישור הקפואה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_EXPANDED_MANIFEST.json) |
| 3 | `world_337_batch_03` | 0 רשומות אצווה → 9 צמתים ו־16 קשתות. 8 קטעי פוסט ומספר עם 15 הופעות חישוב, תוך שימוש בקשת שוויון קיימת. התנאי הוא שהעוגנים המדויקים נפתחים בקורא הציבורי. [תנאי הפוסטים והחזרה](#world337-next-data-approval) |

#### שלמות החילוץ, זהות ומקורות

1. בדיקת הקריאה התחילה מרשומות פומביות מאושרות עם ערך מנוע שמור ומזהה תורם קנוני של צבי. בשלוש צורות התיעוד האטומי נמצאו 1,438 רשומות. 738 עברו בדיקת ביטוי יחיד ועוגן מספר קיים וייחודי. ב־429 הרשומות שנותרו נמצאה בכל המקורות השמורים שורה מפורשת ״ביטוי = ערך״ או ״ביטוי בגימטריא ערך״, והשיטה הרגילה התאימה לרשומת המנוע. מניין זה תחום לחתך ולשלוש צורות התיעוד.
2. 429 הרשומות מייצגות 217 זהויות חישוב חדשות אפשריות. בחמש זהויות, 12 רשומות בסך הכול, לפחות להופעת מקור אחת אין ממצא קיים שהקורא יכול לפתוח מאותו מקור. הן נשמרות לעיון. 417 הרשומות שהוכשרו עברו את סינון התצוגה הציבורית הקיים. קריאה אנונימית לפי המזהים אישרה את 417 הממצאים, 206 ההודעות, 212 רשומות הביטוי ו־111 צומתי המספר. ה־212 עברו גם בדיקת חסימות הפרסום של הביטויים.
3. קשת אחת מייצגת ביטוי מסוים בשיטה רגילה ובערך מדויק. אותו מספר יכול להוביל לביטויים שונים. בכל הופעת הודעה נשמרות כל הטענות הקיימות ומזהי היחידות המקוריים. 75 רשומות ממצא נוספות נשמרות תחת הופעה שכבר נספרה באותה הודעה ובאותו חישוב. אף זוג הודעות אינו מקבל מעמד של ראיות עצמאיות מכוח הספירה. גיבובי הטענה והמקור נבדקים מחדש בעסקה. שלמות החילוץ של כל ההודעה נשארת שאלה נפרדת.
4. במדגם אורח בנייד באתר החי נפתחו 4/4 מסלולים מדויקים של מקור וממצא, כולל הקרדיט השמור. 206 המקורות המיועדים נמצאו ללא מועד תפוגה. קבלת הקשתות החדשות נבדקה במסד המבודד. [עכוב · 98, אחת מעשר הופעות](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3A8ea0d0b7-6672-4a72-b668-dff0293c9846&focusedFinding=0a034be0-0cb5-4365-bbda-fb6c5cbadcd1&via=zvi#source-finding-0a034be0-0cb5-4365-bbda-fb6c5cbadcd1) · [מודה אני לפניך · 306](https://sod1820.co.il/world?view=sources&read=message&sourceRef=channel_updates%3Ad5f9c908-9d4d-483c-a44e-9aaae2809097&focusedFinding=c3ba49a1-4de1-4b61-a565-e76cefcd745c&via=zvi#source-finding-c3ba49a1-4de1-4b61-a565-e76cefcd745c)

#### אנגרמות, קשרים ופוסטים שדורשים המשך

בשלוש רשומות הקשר שנבדקו נמצאו שני זוגות בעלי אותן אותיות בסדר אחר. ״להגיד בבקר חסדך״ ו״בקרב חסד גלה ידך״ מתועדים בשתי הודעות. ״ישועת״ ו״ישעות״ מתועדים בהודעה אחת. שני צדי כל זוג נמצאו בהודעות המקור. לא נמצא צומת ביטוי פעיל לאחד מארבעת הביטויים או רשומת ראיית קשר מתאימה. שלוש הרשומות נשמרות כסיווג אנגרמה לבדיקת חיבור. גם קשרים מרובי ביטויים וחישובים מורכבים נשארים בסוגיהם. החבילה עוסקת בחישובים אטומיים ומקבצי 566 ו־1237 נשארו מחוץ לחתך. [אנגרמת בקר · הופעה א](https://sod1820.co.il/world?finding=13a0d027-4d0f-422b-8c79-5c76d6f6c4ba) · [הופעה ב](https://sod1820.co.il/world?finding=f377fda3-da98-4909-b287-03aafc7be6f6) · [ישועת וישעות](https://sod1820.co.il/world?finding=d8b929d0-2fa5-4a3b-9504-d541a39b9713)

במסלול הפוסטים החיבור המוכן נשאר שמונת המסלולים שכבר התקבלו כמועמד. 5038 הוא מקור משלים ל־1020 שכבר מחובר מצבי. גיבוב הפוסט תואם והיחידה המדויקת נבדקה בענף. לפני הצעת חיבור לפוסט הזה נדרשת קבלת העוגן בקורא החי. במפקד הפוסטים נמצאו עוד 29 תוצאות מנוע תואמות בשלושה פוסטים. חיבוריהן דורשים בירור של גבול היחידה בכל הופעה ושל השיטה במקבצים המעורבים. תוצאה שמורה כשלעצמה אינה מספיקה לאישור קשת פוסט. [מפקד ההופעות הקיים](../../audits/posts-one-tree-20261031/CALCULATION_OCCURRENCES.csv) · [פוסט 5038](https://sod1820.co.il/post/hashgacha-pratit-1020)

#### גודל פעימה, קבלה וחזרה

כל פעימת הרחבה מכילה עד 25 חישובים ועד 65 הופעות. בתשע הפעימות הקפואות נכללו 18 עד 48 הופעות לפעימה. העסקאות מוגבלות לשלוש שניות בהמתנה לנעילה ו־15 שניות לפקודת המסד. מתקדמים סדרתית. מאמתים לכל פעימה את מספר הצמתים, הקשתות וההופעות בקריאה נפרדת ואת קריאת האורח לפני הפעימה הבאה. אין כתיבה לרשומות המקור, הממצאים, הביטויים, השיטות או הבדים. מקור שזכאותו או תוכנו השתנו, זהות כפולה או חוסר התאמה לקבלה עוצרים את הפעימה.

| פעימה | קשתות חדשות | הופעות מקור | רשומות ממצא קיימות |
|---|---:|---:|---:|
| 03 | 25 | 40 | 42 |
| 04 | 25 | 33 | 38 |
| 05 | 25 | 44 | 51 |
| 06 | 25 | 48 | 56 |
| 07 | 25 | 47 | 64 |
| 08 | 25 | 33 | 42 |
| 09 | 25 | 37 | 40 |
| 10 | 25 | 42 | 57 |
| 11 | 12 | 18 | 27 |

ב־PostgreSQL מבודד בנפח של 6,644 צמתים ו־7,212 קשתות לפני ההחלה נמדדו 165–202 אלפיות שנייה לפעימה, כולל הטוען המקומי. תרגול כל התסריטים יצר בדיוק 212 צמתים ו־212 קשתות. האורח קרא את כל 342 ההופעות. הרצה חוזרת של הפעימה עם מספר רשומות הממצא הגדול ביותר הוסיפה אפס. שינוי מקור, חסימת ביטוי ושינוי קשת בקבלה נדחו. התנגשות נעילה גרמה לביטול הפעימה תוך כשלוש שניות עם אפס כתיבות. חזרה של פעימה אחת באמצע שחזרה רק את שורותיה, וחזרה מכל הפעימות שחזרה את גיבוב המצב `976de3f3af30bf057bc93f1bcd518007b67fc63a424be8aa5b3c607941540f5a`. זמני התרגול נמדדו בסביבה מבודדת.

המחולל מדפיס עסקה שמסתיימת ב־`ROLLBACK` ונשאר ללא חיבור למסד. לאחר אישור הנתונים, מקפיאים את הקבצים לפי הגיבובים, טוענים עסקה אחת בכל פעם, שומרים את הקבלה המקורית ומאשרים רק התאמה מדויקת למניפסט. חזרה משתמשת בקבלה של אותה פעימה בלבד ובודקת תלות חדשה. הארכיון ורשומות המקור נשמרים. [מחולל](../../audits/posts-one-tree-20261031/WORLD337_ZVI_EXPANDED_PREPARE.py) · [גוף ההחלה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_EXPANDED_APPLY.sql) · [גוף החזרה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_EXPANDED_ROLLBACK.sql)

| קובץ | SHA-256 |
|---|---|
| מניפסט | `f412ab9cdd2ad7adf3848ca84f66c0ef84ccc01b967fa54c52eb96b875017e4e` |
| מחולל | `ab8c4c03452d8e8102b5387ac1a2be6ba044767adbc047d177af57c3daaff8c5` |
| החלה | `c01ce5bfef06757b316f09791563319e67324dc6a769bbf8bcd209cc9b1ecf67` |
| חזרה | `db4d3b7646ee072feee59d7f63ad97681c800d9ed26b640a5c63de248510f7a6` |

<a id="world337-whole-acceptance"></a>

### 337 · קבלת העולם השלם בנייד

נבדק המועמד המשולב של קוראי העולם ואוצר המלוכה, עץ Git `57b037b2ee0b4a707d129efcedd78ffd6d5d30b4` מעל בסיס `4e00f2f78906fc63bb306229b91304cfbbf92086`. זהו עץ שתי החבילות הקיימות. הגרסה האינטראקטיבית נבדקה מקומית עם קריאות ציבוריות ומהדורת ביקורת להיכל. הצילומים מציגים את המועמד, והקישורים בסעיף הזה מובילים לכתובות הייצור המקבילות. יעד הנייד למסירה זו הוא צילומים וקישורי בדיקה לפי בחירת הבעלים.

[צילום העיגול בלילה](../../audits/posts-one-tree-20261031/world337-evidence/whole-acceptance-dark-390.png) · [צילום העיגול ביום](../../audits/posts-one-tree-20261031/world337-evidence/whole-acceptance-light-390.png) · [צילום העיגול בקלף](../../audits/posts-one-tree-20261031/world337-evidence/whole-acceptance-parchment-390.png)

| מסלול | תוצאת קבלת הדפדפן |
|---|---|
| הבית ← ״חדש בעולם״ ← ממצא | כפתור ״בעולם״ בבית מוביל לעולם. מסנן ״ממצאים״ ב״חדש בעולם״ הציג ממצא אמיתי. לחיצה על ״לממצא״ פתחה את ספריית צבי דרך `/world?view=sources&source=tzvi-opoc#world-source-selection` והאבידה את מזהה הממצא. לממצא בעל ערך מספרי הפעולה הקיימת בקוד מעבירה להקשר המספר. זהו חסם למסלול המדויק. [הבית](https://sod1820.co.il/) · [חדש בעולם](https://sod1820.co.il/world?view=live#world-public-updates) |
| ממצא ← מספר, נושא, חוקר ומקור | מ־685 נפתח חלון המספר 685. כתובת המספר שמורה כ־`/number/685`. נפתחה הודעת המקור בעלת המזהה המדויק, והחזרה מן הממצא החזירה לכרטיס שלו בעיגול. בממצא 305 נפתח נושא רחל מבכה וכפרה עם התווית ״נושא לבחינה״. דף צבי נפתח בפני עצמו. בכרטיס הממצא שנבדק הייחוס מוצג כטקסט וחסרה כניסה לדף החוקר. [ממצא 685](https://sod1820.co.il/world?finding=45a4bd7e-95ef-48ef-982c-5c5dffdbd1df) · [ממצא 305](https://sod1820.co.il/world?finding=eeca110c-78cf-46d5-9a6c-05fbfd003fe9) · [דף צבי](https://sod1820.co.il/community/researcher/tzvi-opoc) |
| פוסט ← יחידה ← גימטריה ← ממצא | היחידה המדויקת של ״פנים חדשות״ נמצאה פעם אחת בפוסט ברכת כהנים ונפתחה אליה גלילה מדויקת. במדף הפוסטים באוצר המלוכה הלחיצה פתחה את ״פנים חדשות״, 898 בשיטה רגילה. בדיקת מסלול ממצא פוסט עם נתון בדיקה כבר הוכיחה מקור וחזרה. בפריט הציבורי הזה חסרה כניסה רציפה מהיחידה אל החישוב ואל ממצא מקור מאומת. [פוסט ברכת כהנים](https://sod1820.co.il/post/birkat-kohanim-spatial-1820-898) |
| הצופן התנ״כי ← העולם ← חזרה | ״שממשיח״ נפתח מהעולם כפרסום ציבורי, וממנו נפתחה רשומת Classic השמורה `6784079e-976c-484a-a609-98f14b1d96ae`. הדילוג והצופן נשארו מזוהים. חזרה דרך היסטוריית הדפדפן החזירה ללשונית הצפנים בעולם. בדף הפרסום ובכלי לא נמצאה פעולת מעבר לעולם המשמרת את אותה רשומה וחזרה אליה. [לשונית צפנים בעולם](https://sod1820.co.il/world?view=explore&kind=ciphers) · [שממשיח](https://sod1820.co.il/codes/%D7%A9%D7%9E%D7%9E%D7%A9%D7%99%D7%97-72) |
| העולם ← ההיכל ← חזרה | בתרחיש תפקידים מבודד אורח וחבר הופנו לממצאים הציבוריים. מנהל מדומה פתח מהכרטיס את אותו מזהה ממצא בהיכל וחזר עם מיקוד לפעולה המקורית. נבדקה גם חזרה לכרטיס ממצא מתוך הודעת מקור. קבלת חשבון מנהל אמיתי במארח מוגן נשארה פתוחה. |

**עיצוב ומדפי מחקר.** בשלוש ערכות הרויאל נבדקו בעומק העיגול עם 685 במרכז, חמש הכניסות, פתיחת האינדקס וסיפור המטוס. בנייד לא נמצאה גלישה אופקית במדידת העיגול. באנגרמה ״כפרת ופרכת״ נפתחו שתי שורות של אריחי אותיות. ב־1820 נפתחו שני צדי הסימטריה. ב־677 נפתח פסוק עם מראה מקום. חישובים נבדקו עם ביטוי, שיטה וערך. בהתכנסויות הוצג המד הקיים עם כפתור ההסבר. בשפות נמצאה הצגה של תרגום וערכי שתי שיטות. ב״טוב ↔ good״ הכרטיס מוביל לנתיב ניסויי שמחזיר ״העמוד לא נמצא״ לאורח. לצפנים יש כרטיסי ספרייה וקריאת פרסום שמור. מדפי השפות, ההתכנסויות והצפנים נבדקו במסלולי העיון הקיימים של העולם, לצד חזית האוצר. [התכנסויות](https://sod1820.co.il/world?view=connections#world-all-convergences) · [גשרי שפה](https://sod1820.co.il/world?view=explore&kind=languages) · [ספריית הצפנים](https://sod1820.co.il/codes)

במפקד 13 המשפחות נפתחו גם הכניסות הקיימות למספרים וביטויים, ממצאים ותרומות, חוקרים ומקורות, מדיה, ספרים ומקרא, אירועים וזמן, ומבנים מרחביים. נבדקו כותרות המדפים וטיפול בטעינה לפי דרישה. מסע 878 הציג את שער הגישה הקיים. המחקר האישי, רזיאל וארכיון מטטרון נשארו בבעלות ובשערי הגישה המתועדים. קבלת הצגות של תרומות, רשומות מדיה, מקורות ספרים ומודלים מרחביים מתייחסת למדפים ולמדגם, והמשך הקריאה לכל רשומה עדיין לא נבדק בחתך הזה. [מפת 13 המשפחות](#מפקד-13-המשפחות--חתך-המסירה)

**תיאום בית וסטטיסטיקה.** נבדקה מסירת הבית `ec4eaab0-d968-42be-aa58-8b1d6d6a0c9c` וקו הגבול של #1631 בראש `78bef192e`. הבית ו־`/stats` הציגו אותן 14 שורות ביטוי במדגם ״גילויים חדשים״, עם קריאה אחת לקורא הגילויים באותו סשן. נתוני הגילויים היו ציבוריים. קריאת דופק התנועה דומתה בבדיקה המקומית כדי להימנע מהפעלת רכיב המדידה. ״חדש בעולם״ משתמש בזרם הפעילות הקיים שלו. יש פער מיפוי בין זהות פריט בדף הבית, ממצא ציבורי ומספר. השינוי דורש תיאום עם מסירת הבית ועם תיקוני הניווט #1595 והצופן #1632, אשר חופפים לקובץ העולם. [מסירת הבית בקוד](home-now-unified-20261125/README.md#תיקון-ניתוב-337--1122026) · [#1631](https://github.com/zuriel337/sod1820/pull/1631) · [#1595](https://github.com/zuriel337/sod1820/pull/1595) · [#1632](https://github.com/zuriel337/sod1820/pull/1632)

קבלה מלאה תלויה בשמירת מזהה הממצא מהעדכון, ביעד ציבורי לגשרי שפה, במסלול צופן מדויק לשני הכיוונים ובכניסת מנהל מאומתת. החיבורים שכבר אושרו בייצור נשמרו. מניפסט 217 החיבורים ושתי אצוות ההמשך לא שונו. לא שונו קוד המוצר, נתוני המוצר, חלון #1621 או פריסה. הקבלה הנוכחית היא קבלת דפדפן מקומית. אין הרצת CI חדשה על ענף הקבלה.

<a id="world337-heichal-admin-release"></a>

## 337 · כניסת מנהל להיכל באתר הראשי

החלטת בעלים מ־1 בדצמבר 2026. ההיכל מסווג `BUILT_NOT_PUBLIC`. מקור מצב הזמינות הוא `public.site_flags.lock_heichal`, לפי `site_flags_lock_law` v3. בקריאה לייצור נמצאו `enabled=true` ו־`mode=all`. הכתובות `/heichal` ו־`/היכל` מקבלות במועמד מעטפת ללא נתוני מחקר, ללא אינדוקס וללא מטמון. שער ההרשאה הקיים פותח את סביבת העבודה אחרי אימות מנהל וקריאת הדגל. אורח וחבר מקבלים הודעת נעילה וקישור לממצאים שפורסמו. קריאת הדגל חסרה או ממתינה סוגרת את המסלול. המועמד נבנה בפרופיל הייצור המקומי עם `VITE_WORLD_DRAFTS_REVIEW=false`.

**מסירה לענף העולם.** קומיט הקוד הוא `ddb0063fb3e8182dec8fe9288bb02b4f7535eaef`. נבדקה החלתו הבודדת על `main` בראש `e12152e6c0e137ae629c7b4f1013289826e0cab1`, עץ `0af2980faae24b0843145f2299c28094a678c76a`. החלה אחרי חבילות העולם 1 ו־2 התקבלה ללא התנגשות בעץ `8488035d983776621f84a333bd1c85e8a4ff5537`. עץ זה נבדק לחיבור ולהחזרה. בדיקות הבנייה והדפדפן הורצו על המועמד הבודד. החזרה המבודדת שלו שיחזרה את עץ הבסיס `12ebf9ac0180b40a82ebbfa17ff5d139ac55caea`, והסרתו מההרכב שיחזרה את עץ שתי חבילות העולם `36d96d16ffc413163e2a4124ae923d1f9d09e356`. חזרה בייצור תדרוש את אישור השחרור הקיים. [קומיט הקוד](https://github.com/zuriel337/sod1820/commit/ddb0063fb3e8182dec8fe9288bb02b4f7535eaef)

- בכניסה בנייד ובמחשב בוחרים ״עוד״, ״תפריט מנהל״, ״היכל״. נבדקו כניסה חוזרת בכתובת העברית, הסתרת הכניסה מאורח כשהדגל נעול, וכניסה של אורח דרך ״עוד״ כשהדגל המבודד פתוח. קריאת מצב הזמינות לאורח מתבצעת בכניסה ישירה או בפתיחת ״עוד״. [נייד 390×844](../../audits/posts-one-tree-20261031/world337-evidence/heichal-admin-menu-390.png) · [מחשב 1440×1000](../../audits/posts-one-tree-20261031/world337-evidence/heichal-admin-menu-1440.png)
- המנהל הגיע מממצא 1237 בעולם, קיבל את אותה זהות ממצא בהיכל, וחזר למיקוד בכפתור המקורי. הפעולות הקיימות מדף המספר חוברו מחדש לתנאי ההרשאה הזה. מסלולי הצופן והחיבורים הקיימים אליו נשמרו בקוד. לחיצה ממספר ומממצא בצופן אל ההיכל לא נכללה בראיית הדפדפן הזו. [ההיכל לאחר כניסה מממצא בנייד](../../audits/posts-one-tree-20261031/world337-evidence/heichal-world-return-390.png) · [תוצאות תרחישי הדפדפן](../../audits/posts-one-tree-20261031/world337-evidence/heichal-admin-browser.json)
- עברו 85 בדיקות ממוקדות, 139 בדיקות תגובת המסמך ושער תקציב המעטפת. בדיקת שירות העובד בדפדפן עברה. בששת תרחישי הדפדפן עם תפקידי בדיקה לא נשלחה קריאת מנוע. כשהכניסה נדחתה החבילה של עמוד ההיכל לא נטענה. הצילומים הם בדיקות מבודדות בערכת לילה עם חשבון סינתטי. הם לא כוללים חשבונות אמת.

**השלמת הפעולה במסך הניהול.** בשרת הקיים הקריאה ל־`site_flags` ציבורית, וכלל העדכון של הטבלה נשאר בהרשאת שירות. לא נמצאה פקודת כתיבה קנונית לדגל. ״דגלי האתר״ במסך `/admin` קורא את הרשומות בלבד ונמצא בעבודת מרכז הניהול הפעילה. נקודת השילוב היא שורת `lock_heichal` במסך ההגדרות הקיים. פעולת ״פתח את ההיכל לציבור״ צריכה להשתמש בכתיבת שרת של אותה רשומה אחרי אימות מנהל והחלטת הבעלים, ולהגדיר `enabled=false`. פעולה חוזרת באותו מצב לא תשנה רשומה נוספת. פעולה נפרדת באותו מסך תחזיר `enabled=true, mode=all`. שער הקבלה לפעולה הוא דחייה לאורח ולחבר, שינוי הדגל היחיד, קריאה חוזרת מהשרת ובדיקת גישה אחרי ניווט או רענון. צד הקריאה כבר מגיב למצב החדש ללא בנייה נוספת. נדרש יישוב בעלות עם מרכז הניהול והכרעה על פעולת השרת לפני שאפשר לסמן את הכפתור כמוכן. [מסך הדגלים בענף מרכז הניהול](https://github.com/zuriel337/sod1820/blob/4772552b4835fcc5d285b925d410460e5f8a2957/src/components/admin2029/AdminGateSettings2029.jsx)

**שער שחרור.** מועמד הכניסה נשמר בענף `codex/world-royal-treasury-337`. קבצי השער של #1619 וקבצי המעטפת של #1632 נשארו בידי בעליהם. שינוי ציפיות האינדוקס לשתי כתובות ההיכל מתועד בבדיקה הקיימת. #1463 מושהית ומשותפת רק ברמת קובץ הבדיקה. לא הוחל שינוי נתונים או הרשאות, ולא בוצעו מיזוג, פריסה או פתיחה לציבור. קבלת מנהל אמיתי בייצור תיעשה לאחר אישור פריסת קומיט מדויק. החבילה המלאה להחלטה עדיין ממתינה לכפתור הניהול.

TO=ZURIEL

<a id="world337-shared-release-bundle"></a>

## 337 · חבילת העולם לשחרור המשותף עם הבית והצופן

החלטת הבעלים מ־1 בדצמבר 2026 קובעת שחבילות 1 ו־2 וכניסת המנהל להיכל נכנסות לשחרור המשותף. ההיכל נשאר סגור לציבור. כפתור הפתיחה לציבור הועבר לסבב הבא במסך הניהול הקיים עם `lock_heichal`. הוא יצא מתנאי הקבלה של החבילה הנוכחית. בקריאה של הדגל החי נמצאו `enabled=true` ו־`mode=all`.

**תוספת אחת לשילוב.** הטלאי מאחד את הקוראים והחיבורים, אוצר המלוכה וכניסת המנהל, בסדר חבילה 1, חבילה 2 וקומיט ההיכל `ddb0063fb3e8182dec8fe9288bb02b4f7535eaef`. גיבוב הטלאי SHA-256 ‏`3b0307d3876a3c76b71ed85d5391266b4df31d089951c9d135a4e4d2e429a7f8`. על הראש שכבר נבדק ב־#1632 ‏`440b1caa9856c98e536d4c6b2d0503d35d70fd51`, שלושת החלקים הוחלו נקי ויצרו את העץ `9c827ec397a24f7e75e317b008320d5acd68051c`. הסרת הטלאי שחזרה בדיוק את עץ #1632 ‏`b6ca55c37aaf87f1bd59c2f1fdaba6501fb90d87`. הטלאי כולל 28 קבצים, ללא שינוי ב־26 קובצי מניפסט המדידה או במתג החיתוך. אצוות הנתונים, 217 חיבורי צבי והצעות SQL נשארות במסירות הקיימות. [טלאי העולם המאוחד](../../audits/posts-one-tree-20261031/WORLD337_COMBINED_RELEASE.patch) · [ראש #1632](https://github.com/zuriel337/sod1820/pull/1632)

**הראיות על ההרכב המבודד.** בניית פרופיל הייצור המקומית עברה. מסגרת JavaScript נמדדה ב־46,502 מתוך 47,010 בתים דחוסים. עברו 96 בדיקות ממוקדות, 139 בדיקות תגובת מסמך ושישה תרחישי דפדפן של ההיכל. תפריט המנהל נבדק בנייד ובמחשב עם תפקיד סינתטי, כולל מעבר מממצא בעולם וחזרה לכפתור המדויק. אורח וחבר חסומים במצב הנעול, וחבילת ההיכל אינה נטענת עבורם. מתוך תיקון ההיכל התקבלה גם פתיחה מבודדת עם דגל פתוח. לא הופעל מנוע. 20 שערי GitHub של #1632 שייכים לראש שנבדק שם. ראיות הבנייה המקומית חלות על ההרכב המבודד בלבד.

**בסיס הייצור ונקודת חזרה.** `main` נמצא ב־`e12152e6c0e137ae629c7b4f1013289826e0cab1`, קומיט המיזוג של לקוח #1621. Vercel החזיר את `dpl_CyQncqowZCPKnzgFpMos9iyRpP1n` במצב `READY` עם אותו SHA. `sod1820.co.il`, ‏`www.sod1820.co.il` ו־`sod1820.vercel.app` משויכים לפריסה זו. הקנרית לאותו SHA הצליחה. זוהי נקודת החזרה הנוכחית לבחינה חוזרת לפני העברת הדומיינים. חלון ה־SQL של המדידה נשאר במסלול ובתזמון הקיימים לפי מסירה `a3e1d7d2-b1f8-4f00-9c36-12675e566167`. גיבוב המניפסט ב־`main` ‏`d60c2142be23c2b214c914925b979e97c8b82db1d241899178e55de2dd86cf05`. [הקנרית](https://github.com/zuriel337/sod1820/actions/runs/46747654626)

**מעמד השחרור.** תוספת העולם היא `BUNDLE_WITH(HOME_ELS_337)`. השחרור המשותף עדיין `BLOCKED_BY(FINAL_HOME_ELS_INTEGRATION)`. ‏#1632 נבדק מעל `4e00f2f7` עם הבית `8354fb9e`. מסירת #1632 קובעת לשילוב הסופי את `db4716c83fb226674b4608ce44a4124f39c2859d` או יורש מאושר. בראש המרוחק של הבית `e9e14da9` יש שלושה קומיטים אחריו, ללא הכרעה מאומתת במסירה שנבדקה כאן. בין #1632 ל־`main` יש שלוש התנגשויות ב־`PostLatestUpdates2029.jsx`, ‏`Stats2029Page.jsx` ובדיקת פתיחת הכתבה. בין #1632 לראש הבית הנקוב נמצאו 22 התנגשויות, בין השאר בכניסת הבית, בשורת הצפנים ובקורא הספרייה. בטלאי העולם אין חפיפה עם קבצי #1595 או #1619. פתרון החפיפות נשאר אצל בעלי השחרור הקיימים. לאחר יישובן מחילים את הטלאי על הראש המסונכרן, בודקים מחדש את 26 גיבובי המדידה, קבלת בית, צופן, עולם והיכל ואת שערי הראש המדויק, ומגישים את ה־SHA לאישור מיזוג. בנייה ב־Vercel והעברת הדומיינים טעונות את אישוריהן לפי `deploy_on_request` v4. [ראש הבית הנקוב](https://github.com/zuriel337/sod1820/commit/db4716c83fb226674b4608ce44a4124f39c2859d) · [בדיקות הראש המקורי של #1632](https://github.com/zuriel337/sod1820/pull/1632/checks)

TO=ZURIEL

<a id="world337-zvi-next-research-package"></a>

## 337 · חבילת הנתונים הבאה של צבי

היקף ההכנה הוא **91 קשתות חדשות ב־4 פעימות**. נבדק חתך של 2,251 ממצאים ציבוריים מאושרים עם אימות מנוע וללא מצביע קידום. השיוך לצבי נבדק מול מזהה התורם הקנוני בהודעה. לכל קשת נקבע ביטוי כשיר בשיטה רגילה, ערך מנוע שמור וצומת מספר פעיל וייחודי. 65 קשתות משתמשות בצומת ביטוי חדש לפי `gw:<word_id>`. 26 קשתות משתמשות בצומת ביטוי קיים שזהותו כבר מתועדת. בחתך לא הוכחו 300 חיבורים חדשים כשירים. [המניפסט לאישור](../../audits/posts-one-tree-20261031/WORLD337_ZVI_RESEARCH_MANIFEST.json) · [ראיות הקבלה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_RESEARCH_EVIDENCE.json)

### הקריאה שנבדקה

135 הופעות מתועדות ב־98 הודעות וב־62 דפי מספר. 166 מזהי ממצא שונים נשמרו ב־175 הפניות לקשתות. ממצא אחד יכול לתעד כמה חישובים מובחנים. כל הופעה שומרת על מזהה ההודעה, הקרדיט שנקרא ממנה, הפניית הממצא והפרגמנט המקורי, מיקום הראיה בתוך הטקסט וגיבוב תוכן המקור. מיקום השורה משמש לבדיקה בתוך ההודעה. קישור הגולש נשאר אצל קורא המקור הקיים. תוצאת מנוע שמורה, הטענה של צבי והוכחת השיוך נשמרות בנפרד. חישוב של איבר נפרד במבנה מתועד ככזה. אימות האיבר אינו אישור למבנה המלא.

בקריאה כאורח נפתחו כל 166 הממצאים בקורא הקנוני, עם הפניה לאותה הודעה ועם ייחוס לצבי. לפני הכנת הנתונים אומתו גם 91 רשומות הביטויים, היעדר קשת זהה בשני הכיוונים, ייחודיות העוגנים והיעדר חסימת פרסום לביטויים. 329 ניסיונות חיבור נעצרו כשלא נמצאה ראיית חישוב מפורשת ומדויקת במקור. בשמונה זהויות נוספות לפחות להופעה אחת אין מזהה ממצא מדויק. ספירת ניסיונות החיבור כוללת יותר מאפשרות אחת בחלק מהרשומות. [המן · 95](https://sod1820.co.il/world?finding=9c3ecece-c6be-4a6d-a07f-040f9ef10bab) · [לויתן ומלכות · 496](https://sod1820.co.il/world?finding=89f4501f-1229-4ee0-b367-0d5c0059fd6b) · [הודעת המקור של 496](https://sod1820.co.il/world?view=sources&source=tzvi-opoc&sourceRef=channel_updates%3A6c2ef52b-cf7b-4374-b69e-3cf51c9246a8#source-occurrence-6c2ef52b-cf7b-4374-b69e-3cf51c9246a8)

### משפחות מחקר לבירור

| משפחה | הראיה שנמצאה והחסם לחיבור חדש |
|---|---|
| מבנים מורכבים | ב־29 רשומות שמור אימות למבנה שלם ונמצא אותו נוסח בהודעת המקור. הקורא הציבורי מכיר את הרשומות. נדרש יעד קנוני למבנה המלא ששומר את סדר האיברים והאופרטורים בלי להמיר אותו בשוויון של ביטוי יחיד. [סוד × י־ה־ו־ה · 1820](https://sod1820.co.il/world?finding=00cb446b-6071-4d32-ac84-f9beecf46ed5) |
| אנגרמות | שני זוגות מתועדים בשלוש הופעות. חסרים צומתי ביטוי קנוניים לשני צדי הקשרים וייצוג מוסכם לקשר האותיות. [בקר](https://sod1820.co.il/world?finding=13a0d027-4d0f-422b-8c79-5c76d6f6c4ba) · [ישועת וישעות](https://sod1820.co.il/world?finding=d8b929d0-2fa5-4a3b-9504-d541a39b9713) |
| סימטריות | ״משושם״ מתועד בממצא כפלינדרום. הקשר הקיים `reverse_of` בגרף הוא בין מספרים. תכונת הכתיב נשמרת בממצא הקיים. [משושם · 686](https://sod1820.co.il/world?finding=02cdd3ae-09d3-4eff-b115-6b7e319a4d1b) |
| קשרי שפות | בחתך המאומת שנבדק לא נמצא גשר עם מקור מדויק המשויך לזהותו של צבי. קשת של ערך משותף לבדה אינה מוכיחה את הקשר בין השפות. |
| פסוקים | ״נחל קדומים נחל קישון״ מתועד כקטע שערכו 842. בשופטים ה׳ כ״א הפסוק השלם שמור בערך 2870. קידום תלוי ביעד שמבחין בין הקטע לפסוק השלם. [הממצא והמקור](https://sod1820.co.il/world?finding=012232a6-f40f-4922-a6e0-883840202dab) |
| התכנסויות | להתכנסות ״השגחה פרטית 1020״ של צבי כבר יש שלוש קשתות גרף. לא נוספה קשת כפולה ולא נקבע מד חדש. [ההתכנסות](https://sod1820.co.il/topic/%D7%94%D7%A9%D7%92%D7%97%D7%94-%D7%A4%D7%A8%D7%98%D7%99%D7%AA-1020) |

כל ששת החתכים נשמרים לבירור באותה חבילת עבודה. הם מחוץ למניפסט ההחלה. [רשימת המקרים וההופעות](../../audits/posts-one-tree-20261031/WORLD337_ZVI_RESEARCH_REVIEW.json)

### פעימות ואימות חזרה

| פעימה | קשתות חדשות | צמתים חדשים | צמתים קיימים שנשמרים | הופעות מקור |
|---|---:|---:|---:|---:|
| 01 | 25 | 22 | 3 | 35 |
| 02 | 25 | 16 | 9 | 35 |
| 03 | 25 | 17 | 8 | 39 |
| 04 | 16 | 10 | 6 | 26 |
| **סך הכול** | **91** | **65** | **26** | **135** |

ב־PostgreSQL מנותק מרשת, עם 6,643 צמתים ו־7,725 קשתות בבסיס התרגול, פעימה ארכה 175–235 אלפיות שנייה. קריאה בתפקיד אורח מבודד אימתה את 91 הקשתות ואת כל 135 הופעות המקור. כל ארבע ההרצות החוזרות הוסיפו אפס. שינוי גוף הודעה, שינוי קרדיט, שינוי זכאות פרסום, תחרות נעילה, שינוי בקבלה ותלות חדשה עצרו את הפעולה. החזרה של פעימה 02 בלבד שמרה את יתר הפעימות ואת צומתי הביטוי הקיימים. חזרה מהיתר שיחזרה את הגיבוב `b75dc714fc5573a8f0a4186fd254d12e7ca4fbfc375445ad9a8c21bfc8ae7436`. לא הופעל מנוע חישוב.

בקשת האישור כוללת את ארבע הפעימות כסדרן. כל פעימה בעסקת `SERIALIZABLE`, עם 3 שניות המתנה לנעילה ו־15 שניות לפקודה. המחולל מדפיס עסקה שמסתיימת ב־`ROLLBACK`. לאחר אישור פעולה מדויק, מקפיאים את הגיבובים, מאמתים זכאות ורשומות לפני כתיבה ושומרים קבלה מלאה של כל צומת וקשת בפעימה. מתקדמים לפעימה הבאה אחרי קריאה עצמאית, התאמת ספירות וקבלת קישורי המקור. שינוי בראיה, בזהות, בזכאות או בקבלה מחייב עצירה. תסריט החזרה דורש את הקבלה המקורית ובודק תלויות לפני הסרת השורות שנוצרו באותה פעימה. [מחולל](../../audits/posts-one-tree-20261031/WORLD337_ZVI_RESEARCH_PREPARE.py) · [החלה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_RESEARCH_APPLY.sql) · [חזרה](../../audits/posts-one-tree-20261031/WORLD337_ZVI_RESEARCH_ROLLBACK.sql) · [גיבובים](../../audits/posts-one-tree-20261031/WORLD337_ZVI_RESEARCH_SHA256SUMS.txt)

חבילת השחרור `69ccf0ee` ו־217 זהויות החישוב הקפואות נשמרו. אין חפיפה בין הזהויות החדשות ל־217 הזהויות. העבודה נשמרה בענף נתונים מבודד. אין שינוי בקוד המוצר, בחלון המדידה, בנתוני הייצור או בפריסה.

TO=ZURIEL

<a id="world337-zvi-processing-map"></a>

## 337 · מפת העיבוד של קורפוס צבי והמשך המחקר המורכב

המפה ממשיכה את מפת הקליטה מ־29.11 ואת מסמך 37 §§12.10.5–12.10.6. כל מקור נספר לפי `channel_updates:<id>` וכל ממצא לפי `research_objects.id`. מצב עיבוד, אימות מנוע, אישור פרסום, קריאה לציבור, הפניה במודל וחיבור גרף נשמרים כנתונים נפרדים. מזהי המקור והממצא מאפשרים למסוף הניהול לצרוך את המפה בעתיד. נתוני המקור נשארים אצל הקוראים הקיימים. [מפת העיבוד לקריאה מובנית](../../audits/posts-one-tree-20261031/WORLD337_ZVI_PROCESSING_MAP.json)

### תמונת הקורפוס לפי ראיה ומועד

בבדיקת זהויות המקור ב־1.12 נספרו **1,399 הודעות קנוניות של צבי** עם 8,161 רשומות מחקר מקושרות. ‏1,267 הודעות מסומנות `live`, מהן 1,263 בתורת הרמז וארבע בערוץ הראשי. ‏123 מסומנות `private` ותשע `off`. כל 1,375 ההודעות במפת 29.11 נשמרו; 24 זהויות שלא הופיעו אז מסומנות כעת `private`. מצב העיבוד של 24 אלה טרם נקבע במפה. סטטוס `private` של הודעה נבדל מזכאות להיטלים מוגבלים דרך קורא הקבוצות הקיים. המפה המובנית מפרטת רק את 1,267 ההודעות שבקורא הציבורי הישיר, ואת השאר בספירות מצטברות. היא שומרת לכל מקור ציבורי את סיבת הסיווג הקטלוגית, סוגי התוצרים לפי הרישומים הקיימים וכתובת הקורא המדויקת.

| מצב עיבוד לפי מפת 29.11 | כל מקורות צבי בחתך ההיסטורי | מתוכם בקריאה ישירה לציבור |
|---|---:|---:|
| נקלט בלבד בתיעוד | 71 | 0 |
| נבדק ונשמר כמקור | 272 | 254 |
| עובד חלקית | 30 | 30 |
| עובד והפיק תוצר | 999 | 980 |
| אין די תיעוד לקבוע | 3 | 3 |
| **סך הכול** | **1,375** | **1,267** |

ספירות התוצרים ליחידה הן מן התיעוד ההיסטורי. בדיקות המקור, הקורא ומיקום המחקר במודל עבור הממצאים שבמוקד נרשמו מחדש ב־1.12. פתיחת מועמד בחבילת נתונים אינה נספרת כחיבור שכבר פורסם. חומר צבי מיועד לעיבוד ידני לפי בחירת הבעלים. אכיפה מקצה לקצה של האיסור על עיבוד אוטומטי אצל ספק חיצוני עדיין טעונה הוכחה, כפי שתועד במפת הקליטה. במהלך בירור זה השתמשנו במידע השמור.

### 29 חישובים מורכבים ושני זוגות אנגרמה

- **29 החישובים המורכבים** קיימים כ־29 רשומות מקוריות ב־25 הודעות. הקורא הציבורי החזיר לכל אחת את הודעת המקור ואת הייחוס, וחשף יעד מספר מתועד. שכבת תאי החישוב בקורא לא החזירה תצוגת נוסחה מובנית באף אחת מ־29 הרשומות. **11 רשומות כבר מופיעות לפי מזהה מדויק ב־`research_refs` של חמישה מודלים מרחביים קיימים.** זהו שימוש קיים בממצא במודל. ברשומות עצמן לא נמצא מצביע קידום, או קשת המסומנת במזהה של הממצא. ל־18 החישובים הנותרים נמצא יעד מספר בקורא אך לא `research_ref` מדויק במודל. [סוד × י־ה־ו־ה · 1820](https://sod1820.co.il/world?finding=00cb446b-6071-4d32-ac84-f9beecf46ed5) · [21×21 = אמת · 441](https://sod1820.co.il/world?finding=d458296a-a7d2-4095-9b40-c86912ec0362)
- **התכנסות 3060.** ארבע הרשומות שמקושרות למודל מתעדות שלושה מסלולי חישוב. ״ברית × 5״ נשמר בשני נוסחים מבוססי מקור, ולצידו ״טוב × 180״ ו״השגחה פרטית × 3״. לשני המסלולים `510 × 6` ו־`765 × 4` לא נמצאה רשומת אימות מלאה בקורפוס הציבורי שנבדק. היטל תצוגת המרחב קורא ספירה שמורה של חמש מהקטלוג. במפת העיבוד נשמרים שלושת המסלולים המגובים ושני החסרים, בלי להכריע בעצמאות המקורות או לשנות מד. מודל 1020 מפנה גם לחישוב הביניים `6 × טוב = 102`, שממשיך להחזיק את תוצאתו שלו. [המודל הקיים של 3060](https://sod1820.co.il/world?view=explore&kind=spatial#spatial-yesharim-cube-3060) · [הראיה של ברית × 5](https://sod1820.co.il/world?finding=722383a4-9e68-4afb-88b0-d304388386d3)
- **אנגרמות וסימטריה.** ״להגיד בבקר חסדך״ ו״בקרב חסד גלה ידך״ נמצאו בשתי הודעות. ״ישועת״ ו״ישעות״ נמצאו יחד בהודעה אחת. בשני הזוגות אותן אותיות באותו מניין ובסדר שונה. ארבעת הביטויים חסרים צומתי יעד פעילים בשמות המדויקים, ולזוגות לא נמצאה קשת אנגרמה מתועדת. הם ממשיכים להיקרא כממצאים קיימים. ״משושם״ נשמר כפלינדרום של מילה לאחר נרמול אותיות סופיות. היפוך ספרות הוא קשר נפרד בעץ. [אנגרמת בקר](https://sod1820.co.il/world?finding=13a0d027-4d0f-422b-8c79-5c76d6f6c4ba) · [ישועת וישעות](https://sod1820.co.il/world?finding=d8b929d0-2fa5-4a3b-9504-d541a39b9713) · [משושם](https://sod1820.co.il/world?finding=02cdd3ae-09d3-4eff-b115-6b7e319a4d1b)
- **שיטות נוספות ופסוקים.** נבדקו ארבע רשומות שמורות מחוץ לחישוב הרגיל. שלוש כוללות רכיבי מילוי תואמים. ברביעית, באתב״ש, הערך 50 תואם וההמרה שונה מן הטענה. שני המצבים נשמרו בנפרד. בפסוקים, 842 שייך לקטע ״נחל קדומים נחל קישון״, ו־2870 לפסוק השלם שופטים ה׳ כ״א. בקשרי שפות לא נמצא בחתך גשר מאומת עם מראה מקום מדויק המשויך לצבי. [משיח · מילוי 878](https://sod1820.co.il/world?finding=f85fab46-c5b7-4c5e-9873-889891174633) · [אתב״ש · התאמת ערך ומחלוקת המרה](https://sod1820.co.il/world?finding=15fbbcee-2553-4ff9-bf62-78b0082e8f95) · [קטע הפסוק](https://sod1820.co.il/world?finding=012232a6-f40f-4922-a6e0-883840202dab)

בסך הכול נבדקה קריאה מדויקת של **38 ממצאי עדיפות** ב־34 הודעות, כולל 29 החישובים, שלוש הופעות האנגרמות, ארבע רשומות שיטה, סימטריה וקטע פסוק. סדר העדיפות במחקר הוא מודלים בעלי הפניות קיימות ומקור מדויק, אחריהם אנגרמות וסימטריות, ואז פסוקים וגשרי שפה לפי זמינות יעדים מוכחים. המפה נשענת על חוזה העץ האחד v8, חוק זהות ממצא v4, חוזה קליטת המחקר v14, ועל הקוראים וההפניות שכבר בשימוש.

### החבילות הקפואות

בחבילות 217 ו־91 נמצאה **אפס חפיפה** במזהי הביטוי, בביטוי המנורמל יחד עם ערכו ובמזהי הממצאים. 28 הודעות משותפות מתעדות חישובים שונים. ההודעה נשארת מקור אחד במפה וכל חישוב שומר על הקישור שלו. הגיבובים של שתי החבילות ושל טלאי השחרור `69ccf0ee` נשמרו. העבודה היא תיעוד בלבד בענף הנתונים. לא בוצעה כתיבה לנתוני מוצר או בנייה של מסך מנהל.

TO=ZURIEL

<a id="world337-structured-research-acceptance"></a>

## קבלת יכולות מחקר משותפות · חבילה לאישור · 1.12.2026

המשך למסמך 37 §§12.10.5–12.10.6 ולמסירה [240b8b622](#world337-zvi-processing-map). זהויות הממצאים, מצבי האימות, הפניות המקור וצומתי היעד נקראו מחדש ב־Supabase הקנוני, בעסקאות לקריאה בלבד. מפת GitHub היא ראיית עבודה. הקורא ימשיך לקבל את מצב הידע מהעץ ומרשומות המחקר ב־Supabase בזמן הקריאה.

בדיקת הבסיס השתמשה בקורא הממצא הקנוני כאורח, עם קריאות GET בלבד ל־Supabase. **36 ממצאים** ב־31 הודעות נפתחו עם הכתובת המדויקת והייחוס. בכל אחד מ־29 החישובים התקבל יעד המספר הנכון, ובכולם היו אפס תאי חישוב מובנים. ב־36 הקריאות היו 36 שאילתות ממצא, 36 שאילתות מקור ו־6 שאילתות נושא. בנוסף עברו 36 מקרי הבדיקה הקיימים של הקורא, נאמנות חילוץ החישובים, זהות הפסוק והיטל המרחב. זוהי קבלת ראיות ותכנון. קבלת התצוגה והחזרה בנייד מתייחסת למימוש העתידי.

### מקרי הקבלה

| משפחת מחקר | קלט שמור ותוצאה נדרשת | מה עוצר הטעיה |
|---|---|---|
| חישוב מרובה שלבים | [רזא + שבת = סוד × אחד](https://sod1820.co.il/world?finding=01e5230c-8eba-410a-ba96-bc83dc240e35). הצג את נוסח המקור, ארבעה איברי גימטריה ברגיל (208, 702, 70, 13), שתי פעולות, תוצאה 910 וההפניה למודל שכבר קיים. | שני אגפי השוויון ותוצאת החשבון נשמרים במיקומם. ההפניה למודל קיימת. עצמאות אינה נגזרת ממספר אגפים. |
| אנגרמה | [להגיד בבקר חסדך ↔ בקרב חסד גלה ידך](https://sod1820.co.il/world?finding=13a0d027-4d0f-422b-8c79-5c76d6f6c4ba). הצג שני ביטויים נבדלים עם אותו מניין אותיות וערך רגיל 448. הצג את שתי הופעות המקור, כולל [ההופעה השנייה](https://sod1820.co.il/world?finding=f377fda3-da98-4909-b287-03aafc7be6f6). | שתי ההודעות בעלות גיבוב טקסט זהה. הקורא יציג אנגרמה אחת עם שתי הופעות ושתי זהויות מקוריות, בלי לספור ראיות עצמאיות. הערך 562 שהקורא מחזיר כרמז יעד אינו ערך האנגרמה. |
| פלינדרום | [משושם](https://sod1820.co.il/world?finding=02cdd3ae-09d3-4eff-b115-6b7e319a4d1b). הראה את המילה בדיוק כפי שנכתבה, ולצדה הוכחת קריאה בשני כיוונים אחרי נרמול ם→מ. חישוב רגיל 686 יופיע בפעולה נפרדת עם השיטה והמקור. | תכונת אותיות נבדקת לפי הסדר, ולא לפי מפתח אנגרמה ממוין. אין להסיק קשר היפוך ספרות או חזקה מחישוב המילה. |
| קטע פסוק | [נחל קדומים נחל קישון](https://sod1820.co.il/world?finding=012232a6-f40f-4922-a6e0-883840202dab). הראה 842 ברגיל, והפנה לשופטים ה׳ כ״א לפי `verse:shoftim:5:21` ולמקום המדויק בקטע. הפסוק השלם נשאר 2870 ברגיל. | `tanakhVerseIdentity` פתר בדיוק `book_idx=6, chapter=5, verse=21`. בעדות התצוגה של `tanach_verses` הקטע נמצא פעם אחת, בטווח אותיות מנורמל 12–29 (התחלה כלולה, סוף מוחרג). טווח זה שייך לעדות הטקסט שנבדקה ואינו מיקום במטריצת צופן. |
| התכנסות | [מודל 3060](https://sod1820.co.il/world?view=explore&kind=spatial#spatial-yesharim-cube-3060). הצג שלושה מסלולים מגובים, שני מסלולים עם מקור ואימות פתוח, ומונה עצמאי שיישאר ״אין נתון״. אפשר לפתוח כל ראיה ולחזור לאותה פעולה במודל. | אין להפוך את מונה 5 של הקטלוג למונה מסלולים מאומתים או ראיות עצמאיות. ארבע רשומות בשלושה מסלולים הן אוסף ראיות המודל הקיים. התוצאה אינה משנה את מד ההתכנסות. |

**כיסוי החישובים.** חמש הצורות השמורות הן 15 שרשראות כלליות, 10 מכפלות כמות, שתי מכפלות ביטויים, שרשרת סכום אחת ומכפלת מספרים ששווה לביטוי אחד. מקרי הקצה בקבלה הם [עין+עין+ציצת](https://sod1820.co.il/world?finding=3e1c6e3b-3be7-49fa-8886-b38af5cac51c) עם `130 + 130 + 590 = 850` ושתי הופעות נפרדות של עין, [מיכאל × 9](https://sod1820.co.il/world?finding=94902e48-0304-43ba-9df1-ad175fc882cf) עם 101 ברגיל וכמות מקור 9, [א־הי־ה × א־הי־ה](https://sod1820.co.il/world?finding=7a817fe3-404c-4a68-99c9-661159bbab0d) עם שני איברים זהים במיקום שונה, ו־[21×21 = אמת](https://sod1820.co.il/world?finding=d458296a-a7d2-4095-9b40-c86912ec0362) עם `value=null` ותוצאה 441 ששמורה ב־`computedTotal` ובבדיקת האיבר ״אמת״. [224 = 2×112](https://sod1820.co.il/world?finding=4b23a5f4-be23-4bf8-95e7-6dd70c15202a) בודק שרשרת מספרית ללא שיטת גימטריה. [נצח חוזר שלוש פעמים](https://sod1820.co.il/world?finding=85b21a53-8399-42a5-a32e-c660de8245a8) בודק שמירת הנוסח המלא `origRaw` עם מילת החיבור ״וגם״, לצד נוסחת המנוע `raw`. ערך ביניים שאינו שמור יסומן במפורש כחסר.

### 18 יעדי חיבור מדויקים בעץ הקיים

לכל אחת מ־18 הרשומות מופה יעד תוצאה אחד. אלה **13 צומתי מספר פעילים** במרחב הציבורי, ללא חיבור ממצא קיים דרך `promoted_node_id`. אינדקס נושא, זהות ביטוי ויעד מודל נשמרים כקשרים נפרדים. שלוש התוצאות 170, 408 ו־850 זוהו בתווית המספר המדויקת של הצומת הקיים. `metadata.value` אינו מאוכלס אצלן. ארבע הרשומות המגיעות ל־3060 בטבלה הן מועמדות לחיבור למספר. שימוש בהן במודל המרחבי דורש ראיה לתפקידן במודל.

| נוסחה כפי שנשמרה | ממצא ומקור | יעד מספר קיים |
|---|---|---|
| 10 פעמים טו"ב=170 | [cfb76111](https://sod1820.co.il/world?finding=cfb76111-8b5f-4ae3-b274-ade55c02dd7b) | 170 · `6d5adbc1-e506-4bdb-a7f1-0306d0ba8fe2` |
| פקח=4 פעמים 'א-היה'+4 פעמים 'יהו-ה'= 188 | [ffec0203](https://sod1820.co.il/world?finding=ffec0203-8da8-4de3-9805-7cabc24f6113) | 188 · `b8fa096f-7288-4c60-b934-897230bd1aa9` |
| 224 = 2 × 112 | [4b23a5f4](https://sod1820.co.il/world?finding=4b23a5f4-be23-4bf8-95e7-6dd70c15202a) | 224 · `bbc5018a-23bb-4826-a37c-92e965e9d6b6` |
| 24×טוב(17)=408 | [a688734e](https://sod1820.co.il/world?finding=a688734e-4f97-4278-a111-315e1ee309ef) | 408 · `36958496-8c26-460f-be55-76842a54117d` |
| א-הי-ה(21) × א-הי-ה(21)=441 | [7a817fe3](https://sod1820.co.il/world?finding=7a817fe3-404c-4a68-99c9-661159bbab0d) | 441 · `81abe9ce-ad29-408b-b988-1b669b8e440e` |
| 21×21 =אמת | [d458296a](https://sod1820.co.il/world?finding=d458296a-a7d2-4095-9b40-c86912ec0362) | 441 · `81abe9ce-ad29-408b-b988-1b669b8e440e` |
| נצח+נצח+נצח=444 | [85b21a53](https://sod1820.co.il/world?finding=85b21a53-8399-42a5-a32e-c660de8245a8) | 444 · `09a4e4e8-bb82-4ba9-b840-766fb0e0bbdb` |
| ו ×עד=6×74=444 | [d1c2db61](https://sod1820.co.il/world?finding=d1c2db61-8a71-4d53-aa18-00ccc87c8751) | 444 · `09a4e4e8-bb82-4ba9-b840-766fb0e0bbdb` |
| כח(28) ×ח"י(18)=504 | [ec578071](https://sod1820.co.il/world?finding=ec578071-86a7-44cd-9419-8906bf9cc7a1) | 504 · `75ddbb0e-33c8-451f-a058-c3dd6323fd7e` |
| "ברחמים גדולים" ×2=786=תשפ"ו | [9b8d22b1](https://sod1820.co.il/world?finding=9b8d22b1-aea6-4e06-8864-491d152f5e05) | 786 · `20addd29-41db-4cc2-9a70-5c41d65bfb65` |
| עין+עין+ציצת=130+130+590=850 | [3e1c6e3b](https://sod1820.co.il/world?finding=3e1c6e3b-3be7-49fa-8886-b38af5cac51c) | 850 · `c9dd9368-c865-4721-af05-192b35f23999` |
| 9 פעמים מיכאל(101)=909 | [94902e48](https://sod1820.co.il/world?finding=94902e48-0304-43ba-9df1-ad175fc882cf) | 909 · `804d5214-8e67-46b8-aa30-1466e13b5c88` |
| 984+85+85=1154 | [ca8e0dbc](https://sod1820.co.il/world?finding=ca8e0dbc-05af-427c-8af7-b96991c3eb19) | 1154 · `503194a4-3279-4e34-a861-c74cf9476183` |
| סוד × י-ה-ו-ה=1820 בגימטריא | [00cb446b](https://sod1820.co.il/world?finding=00cb446b-6071-4d32-ac84-f9beecf46ed5) | 1820 · `9cd22c3e-be5c-4283-ba6d-f974530d4dbc` |
| 10×כפור=3060 | [1b0ca951](https://sod1820.co.il/world?finding=1b0ca951-e948-4122-beb9-4ce0133de07b) | 3060 · `211ddddb-799b-4881-b8bb-115fc98eb8af` |
| 30 פעמים "אמונה"=3060 | [1ebe1970](https://sod1820.co.il/world?finding=1ebe1970-8930-4b82-b44e-7e67df25c490) | 3060 · `211ddddb-799b-4881-b8bb-115fc98eb8af` |
| (טוב×36)×5=3060 | [32182b67](https://sod1820.co.il/world?finding=32182b67-c814-469c-8d18-858b2f95bfc1) | 3060 · `211ddddb-799b-4881-b8bb-115fc98eb8af` |
| "עבד י-הוה" × 30=3060 | [9228627d](https://sod1820.co.il/world?finding=9228627d-950f-4ca6-8f8d-92cb9a3fbdaf) | 3060 · `211ddddb-799b-4881-b8bb-115fc98eb8af` |

**שער החיבור.** כל 18 הרשומות במצב `approved`; נשמר `ENGINE_VERIFIED_COMPOSITE` בתוך `engine_detail.compound`, ושדה `engine_detail.verification_state` ריק. פונקציית המנהל `admin_research_attach_existing_graph_node_v1` דורשת `canonical` ומצב `match` או `match_numeric_only`. בשלב האישור יוצג הממצא והטווח המדויק מול ראיית המנוע. רק הכרעה מפורשת ב־`admin_research_review` מאפשרת קידום וכתיבת מצב אימות לפני ההצמדה הקיימת. אין לשנות ערך, נוסח, מקור או סטטוס פרסום במסגרת ההצמדה, ואין ליצור צומת מספר. חישוב שמקור אחד האיברים או השימוש במודל עוד פתוח יוצג כך. חיבור תוצאה ברמת חשבון אינו קיום של משמעות מחקרית לכל איבר.

### אנגרמות, פלינדרום ופסוק בעץ האחד

- **אנגרמות.** `fn_expression_letter_multiset_key` החזיר התאמה בשני הזוגות. בעץ יש תקדים פעיל של ״בנק ↔ נקב״, בקשת `equals_word` עם `anagram=true`, שיטה וערך. עבור המקרה 448 שתי זהויות הביטוי קיימות, `758d244e-a705-4d6b-8aaf-af9f6ba1a173` ו־`ebcfea66-1707-489c-b2bf-a6e7b33215f8`. אפשר להקים צומתי `gw:<id>` עם הכותב הקנוני של העץ ואז קשת אחת לפי התקדים, לאחר אישור. הקשת תשמור את שתי הופעות המקור בלי לשנות את רשומות המחקר. ב־[ישועת ↔ ישעות](https://sod1820.co.il/world?finding=d8b929d0-2fa5-4a3b-9504-d541a39b9713) קיימת זהות ביטוי ל״ישועת״ בלבד, `60cd63f2-ba7a-4eb1-94fe-c9bd9465c811`. יש לבדוק את הוספת ״ישעות״ דרך מנגנון הביטויים הקנוני בלבד, עם בדיקת התנגשויות זהות ונאמנות לנוסח לפני יצירת קשת. קריאת הממצא נשארת זמינה בשלב זה. אין לאחד זהויות לפי מפתח אותיות או ערך.
- **פלינדרום.** מציגים תכונה של הביטוי על הממצא הקיים במזהה המקור שלו. שומרים את הסדר ואת כלל נרמול האותיות הסופיות ואת שיטת הערך, במסגרת מטא־נתוני המחקר הקיימים. אין צורך בצומת או בקשת כדי לקבל את התצוגה. אם יעודכן סיווג שמור, הוא ייוחס לרשומת המחקר ב־Supabase דרך הכותב שלה.
- **קטע פסוק.** הקורא פותח את ממצא הקטע ואת מראה המקום התנ״כי דרך מנגנון זהות הפסוק והקורא הלשוני הקיימים. מראה המקום מצביע לפסוק ולעדות הטקסט, והערך 842 שייך לממצא של הקטע. בהיעדר קישור ישיר נתמך לקטע, מסמנים ומציגים את הטווח בתוך קריאת הפסוק הקיימת. לא מפנים לדף 2870 כאילו הוא תוצאת הקטע ולא מוסיפים נתיב קריאה.

### 3060 · מה אושר, מה אותר ומה עדיין פתוח

| מסלול במודל | הראיה ב־Supabase | תוצאת בירור |
|---|---|---|
| 612 × 5 | [ברית × 5](https://sod1820.co.il/world?finding=722383a4-9e68-4afb-88b0-d304388386d3) ו[נוסח שני](https://sod1820.co.il/world?finding=fc51acec-e94d-4b92-b749-8112eb122507) | שתי רשומות ומסלול אחד. שני גיבובי מקור שונים באותו קורפוס ובאותו ייחוס אינם כשלעצמם הוכחת עצמאות. |
| 17 × 180 | [טוב × 180](https://sod1820.co.il/world?finding=a7ecbb60-d1a8-4987-9d30-2875639fb70d) | מגובה. [טוב × 36 × 5](https://sod1820.co.il/world?finding=32182b67-c814-469c-8d18-858b2f95bfc1) חוזר על אותו כפל של 17 עם פירוק כמות שונה. |
| 1020 × 3 | [השגחה פרטית × 3](https://sod1820.co.il/world?finding=349071be-0f0d-4fd5-8afa-7e372085931f) | מגובה. נשמר תפקידו במודל 3060, לצד הבית של ההשגחה הפרטית ב־1020. |
| 510 × 6 | [הטענה המפורשת ״ישר (510) × 6״](https://sod1820.co.il/world?finding=7567f311-13d7-4d0f-beba-055499f428c8) ו[ערך ישר 510](https://sod1820.co.il/world?finding=d4c16ad5-fbb3-4acf-9fc4-3edfe2c5ce29) | הטענה קיימת ופתוחה לאורח. רכיב 510 אומת. ברשומת המשוואה `engine_verified=false` וחסר אימות שמור למשוואה עצמה. הרשומה הקנונית [2652b7a7](https://sod1820.co.il/world?finding=2652b7a7-0bd1-4576-bf91-28e460370f6d) כבר מוצמדת ל־3060 על קשר אחר מהודעה זו, עם פסוק ברכת אפרים. |
| 765 × 4 | [טענת ארבעת קטעי הפסוק](https://sod1820.co.il/world?finding=e9e0c994-1820-4f8a-8348-286fbf2f905c) ו[טענת רכיב 765](https://sod1820.co.il/world?finding=34e71412-d752-4b6b-a11b-819ae5b1a56d) | הטענות קיימות ללא אימות מנוע. חסרים ארבעת הקטעים המדויקים ומראה מקום לכל אחד. ההודעה מפנה לשני שמות קובצי תמונה, בלי נכס ישיר בשדות התמונה שלה. אין להסיק את תוכן הקטעים משמות הקבצים. |

מסלולים שמורים נוספים שמגיעים ל־3060 הם ״כפור × 10״, ״אמונה × 30״ ו״עבד י־הוה × 30״. שני האחרונים חולקים את המכפלה המספרית 102 × 30, עם ביטויים שונים. הם נשארים ממצאים נפרדים עד ראיה לתפקיד במודל או לעצמאות. המודל נשאר עם שלושה מסלולים מגובים, שניים פתוחים ומספר ראיות עצמאיות בלתי מוכרע. התצוגה תשמור את קטלוג המסלולים ואת מד ההתכנסות ההיסטוריים כפי שנרשמו, ובנפרד תציג את מצב הראיות העדכני מן המודל הקנוני והפניות הממצא שלו.

### היקף המימוש המבוקש לאישור

1. **קורא ותצוגה.** להרחיב את היטל `researchObjectFinding` ואת `worldPublicFindingReader` המשותפים, על שדות המנוע שכבר נקראים. להציג תוצאה, נוסח מדויק, שלבים שמורים בסדר, שיטה ממרשם השיטות ומקור בתוך כרטיס ופרטי המחקר הקיימים. `RoyalResearchCalculation` תשמש לכל איבר מאומת בעל שיטה. תוצאת חיבור או כפל תפנה לדף המספר כפעולה חשבונית. כך לא משייכים לכל הנוסחה שיטת גימטריה, ולא הופכים מספר כמות לחישוב. משתמשים בהחזרת הפוקוס, בשיתוף ובקישורי המקור הקנוניים.
2. **נתוני חיבור.** להכין בסביבה מבודדת תרגול לממצא 1820, לזוג האנגרמות 448 ולנתיב מקור־פסוק. להתקדם ליתר 17 ההצמדות רק לאחר קבלת הדוגמה וקיבוע ראיית המקור, הגיבוב והיעד לכל רשומה. להשתמש בכותבים הקיימים של `research_objects`, `gematria_words`, `nodes`, `edges` ו־`decision_ledger`. ריצה חוזרת תבדוק קודם אם ההצמדה או הקשת כבר קיימות כדי להימנע גם מדריסת פרטי הביקורת. שלב נתונים חי מצריך בקשת אישור נפרדת עם תמונת לפני, ספירות מדויקות ודרך חזרה שנוסתה. בחזרה מפצים רק שינויים מזוהים מהפעימה ושומרים את היסטוריית ההחלטות. אם החזרה אינה מוכחת, הפעימה נשארת בבידוד.
3. **קבלת התנהגות.** להרחיב את בדיקת הקורא ואת שער התצוגה הקיים. בכל משפחה לפתוח כמבקר בנייד, לפתוח את המקור ואת הממצא מתוך הבית הרלוונטי ולחזור לכרטיס או לשלב שממנו יצאנו. לבדוק RTL, מקלדת, פוקוס, גלישה ושלוש ערכות Royal ב־320, 390 ו־1440. לעצור הצגת נוסחה או עוגן בהיעדר ראיה. בדיקת שלילה תשמור נתוני מקור בלתי כשיר מחוץ להיטל הציבורי. להשתמש בדגימת תעבורה כדי לוודא כניסה ללא קריאות מחקר נוספות, והרחבה לפי דרישה בלבד. בדיקת המרחב הקיימת ששומרת את חמשת מסלולי הקטלוג תמשיך לשמור על הקטלוג ותבדוק גם ספירה נפרדת של מסלולים מגובים ושל עצמאות.
4. **גבול השילוב.** בסיס התיעוד הוא ענף הנתונים, ראש התיחום של השחרור `69ccf0ee` ו־`main` ב־`e12152e6`. שינויי הקורא וההיטל יוכנו בענף נפרד מבסיס השחרור המאושר לאחר שיישב מול המעבר המשותף של #1628. שתי חבילות הנתונים 217 ו־91 נשארות מועמדות עצמאיות. פעימת מחקר זו אינה מתירה להרחיב אותן, לכתוב לייצור או לשנות את חלון המדידה.

**ההחלטה המבוקשת כעת:** אישור למימוש התצוגה ולתרגול המקרים בסביבה מבודדת, על תשתית העולם הקיימת. הכנת פעולת נתונים מדויקת תיקח את זהויות הממצאים והיעדים מן המסד מחדש בנקודת האישור. כתיבת תיעוד הקבלה אינה עדכון מצב הידע.

TO=ZURIEL
