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

<a id="world337-structured-research-implementation"></a>

## 337 · מימוש המחקר המובנה בעץ הקיים

המימוש ממשיך את [חבילת הקבלה c3872fc0](https://github.com/zuriel337/sod1820/blob/c3872fc06747719abf730b816143461c6c25d805/docs/reviews/world-one-tree-unified-discovery-20261101.md#world337-structured-research-acceptance). תחום הכתיבה הוא היטל וקורא ציבורי בענף עבודה נפרד. ההמחשה משתמשת בשלב התצוגה וה־trace של #1587. דפי המספר, המקור והממצא מחזירים לאיבר, לפעולה או להופעה המדויקים. נושא, סטטוס פרסום ואימות המנוע נשארים צירים נפרדים.

- **חישובים.** הקורא משתמש בנוסחת המנוע השמורה, בנוסח המקור כשנשמר בנפרד, באיברים לפי מקומם ובערכי אגפים שמורים. ערכי ביניים חסרים מוצגים כחסרים. פתיחת איבר מפעילה במפורש את הקורא הקיים של שיטת הגימטריה ואת ההמחשה, עם ערך צפוי ומקור. פתיחת נוסחה כשלעצמה אינה מפעילה את המנוע. נבדקו 29 נוסחאות בחמש הצורות השמורות. ממצא של חוקר נוסף משתמש באותו מבנה נתונים, ללא זיהוי חוקר במסלול המימוש. בבדיקת המקור הממוקדת לא נמצא לצורך קבלה ממצא פומבי מאומת של שמעון עם שדה `compound` זהה, ולכן הבדיקה האוטומטית מאמתת שקרדיט אחר אינו משנה את ההיטל.
- **אותיות ומקרא.** שני זוגות האנגרמות ו״משושם״ מתקבלים מרשומות המחקר, עם סדר אותיות וערך נפרדים. פתיחה מפורשת משתמשת ב־`fn_anagrams_engine` או בקורא הנוטריקון הקיים. לזוג 448 שתי הופעות מדויקות. הקורא הלשוני מחזיר לקטע ״נחל קדומים נחל קישון״ את `verse:shoftim:5:21` ומציג 2870 עבור הפסוק השלם לצד 842 עבור הקטע.
- **מרחב והתכנסות.** `readPublicSpatialFindingEvidence` קורא לפי זהות המודל הקנוני ומציג בנפרד מסלולי קטלוג, תמיכה ראייתית ועצמאות מקורות. ב־3060 התקבלו 5, 3 ו־2 בהתאמה לקטלוג, למסלולים מגובים ולמסלולים פתוחים. מופיעות הפניות מדויקות גם לטענות 510×6 ו־765×4 עם מצב האימות השמור שלהן. עצמאות עדיין לא הוכרעה. נקודת החיבור לאיחוד המרחב של Claude היא אותה קריאה מ־`nodes.metadata.spatial.operations` ומ־`nodes.metadata.research_refs`. היטל ההמשך יכול לספק מזהה ממצא מפורש לפעולה. תשתית הרינדור, המודלים הישנים, נכסי התלת־ממד ומד ההתכנסות נשארים בידי בעליהם.
- **הצמדות בבידוד.** תרגול ב־PostgreSQL מקומי ללא רשת הריץ את פונקציות הקבלה, ההצמדה וכתיבת הקשת הקיימות על נתוני בדיקה תחומים. התקבלו 18 הצמדות ל־13 צומתי מספר קיימים, 18 רשומות החלטה, ושני צומתי ביטוי עם קשת אנגרמה אחת לשתי הופעות. ניסיון להצמיד לפני קנוניזציה נעצר, כתיבה חוזרת של הקשת נשארה ללא כפילות, והחזרת העסקה שיחזרה את מצב הבסיס. זו הוכחת תרגול לפונקציות ולסדר הפעולות. החלה וחזרה תפעולית בייצור ידרשו חבילת אישור, טריגרים והרשאות מלאים.
- **שימור.** #1633 שימש בסיס קריאה למימוש. לאחר ששולב על ידי בעלי השחרור, ענף העבודה נשען על עץ `3634cbb7`, הזהה לעץ המועמד שנבדק. חבילות 217 ו־91 נשארו בענף הנתונים, ללא איחוד. מצב הידע נשאר ב־Supabase. אין פה החלת SQL בייצור, מיזוג, פריסה או שינוי במעטפת המשותפת.

בדיקות הקבלה השתמשו באורח ובדפדפן מקומי עם תשובות קריאה קפואות וללא בקשות חיצוניות. מסלולי הנוסחה, האותיות, הפסוק ומודל 3060 נבדקו ברוחבים 320, 390 ו־1440 בערכות יום, קלף ולילה. נבדקה פתיחת המחשת השיטה במקלדת, חזרה לאיבר המדויק מן המקור ומדף המספר וחזרה לפעולה המדויקת במודל. 51 בדיקות קוד עברו, והבנייה ושער תקציב המעטפת עברו מול אותו בסיס.

### קבלת המשך · ראיות מודל 1020 ומסלולי 3060

ב־2.12.2026 חזרה הקריאה הקנונית. מסמך 27, נספח Spatial v3 בחוזה הקליטה v14 והמסירות `a6653c74` ו־`c6c6a32c` קובעים שהקורא מציג את תפקידי הגורמים, מראי המקום ומצב האימות השמור. הסצנה מקבלת אותם להמחשה. תפקידי הגורמים ב־1020 נלקחים מהקצאת הביטוי וממאפייני המבנה שכבר שמורים בצומת `dc0eff81`.

- **1020.** `6` פאות, `10` חזרות בכל פאה, והביטוי ״טוב״ שערכו `17`. חיבור הראיות עוקב אחר המכפלה השלמה והקיבוצים של הכמויות שכבר הוגדרו במודל. הוא מחזיר אפס התאמות לפי תוצאה בלבד. קורא האורח פתר את [60×17](https://sod1820.co.il/world?finding=c8077b24-9701-4011-9fc3-4aa7969646f7), [10×102](https://sod1820.co.il/world?finding=378b2e92-86fd-46cb-acbd-2343f196f488) ואת [6×17=102](https://sod1820.co.il/world?finding=0acf4a26-85a7-46b9-9311-1a156f6a73a6) כשלב ביניים. במקרה זה למכפלה השלמה אין מצב אימות שמור. החזרה מהופעת המקור פותחת שוב את פעולת הממצא, וממנה אפשר לחזור לפעולה שנפתחה במודל.
- **3060.** `612×5`, `17×180` ו־`1020×3` מגובים. `510×6` ו־`765×4` פתוחים לבדיקה גם כשאפשר לקרוא את טענות המקור. ההיטל מציג חמישה מסלולי קטלוג. עצמאות הראיות והכרעת ההתכנסות נשארות פתוחות.
- **השוואת הענפים הישנים.** המסע ב־`fb6b089c6` הדגים תפקידי גורמים, פתיחת יעד מדויק וחזרה עם מוקד. היכולות האלה מופיעות בקורא הקיים גם ללא קנבס. מסע הפאות נשען על רכיבי התלת־ממד של הפיילוט, ודלתות ספר יצירה תלויות בזמינות הקורא המורשה. מעבדת 3060 הישנה בדקה מודל 4 מתוך 5, ולכן הספירה שלה אינה מתאימה לקבלה הנוכחית. עשרימון, משפחת הקוביות ודיאגרמות הקבועים ב־`5cca23aa7` נשארים ראיות לענפים. העברתם דורשת התאמה למקרי הקבלה של האיחוד המרחבי ולזכאות המקורות.
- **15 קטעי פסוקים.** שבע הצמדות בפעימה 01 ושמונה בפעימה 02, משמונה הודעות ציבוריות לשמונה צומתי מספר קיימים. בבדיקת קריאה חוזרת כל 15 גיבובי הממצא והמקור התאימו, וגם יעדי המספר תאמו. גיבוב SHA-256 של מניפסט האישור `129e3caf9e83fddf616f85179f408434ffcf1ee7be182e54735f4e86565fc332`. המזהים, מראי המקום, טווחי האותיות וסדר ההחלה והחזרה כלולים במניפסט. חבילות 217 ו־91 נשמרות בראש ענף הנתונים `c3872fc0`.

TO=ZURIEL
