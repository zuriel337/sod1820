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
| **3. החומר המעובד של צבי** | מקדמים בהדרגה חישובים עם מקור מדויק, זהות צבי, אימות וזכאות. מתעדים כל הופעת מקור ומשמרים את זהות החישוב. | חמשת הקישורים עברו החלה וחזרה במסד מבודד. [מסירת האישור המאוחדת](#world337-approval). |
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
| חבילת נתונים · צבי | `READY_FOR_APPROVAL` להיקף חמש קשתות שוויון, חמש ישויות ביטוי ושמונה ראיות. ההחלטה עצמאית מפריסת הקוד. התרגול כלל החלה, הרצה חוזרת וחזרה מלאה במסד מקומי. [תרגול והיקף מדויק](#world337-zvi-rollback) |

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

**גבול חיבורי הפוסטים.** בבדיקת הייצור לקריאה בלבד נמצא שהטריגר `trg_bidim_sync` פועל בכל עדכון של `gematria_words`, גם בעדכון מצביע הצומת. לכן התרגול הוותיק של חיבורי הנתונים לפוסטים נשמר כראיה, והחלתו מושהית עד שיוסר מסלול החישוב החוזר ויבוצע תרגול חדש. הממצא אינו מעכב את חבילות הקוד, שצורכות חומר פומבי קיים. אצוות צבי החדשה נבדקה ללא כתיבה לטבלת הביטויים, הממצאים או הבדים. אין שינוי פרסום תוכן במסירת האישור.
