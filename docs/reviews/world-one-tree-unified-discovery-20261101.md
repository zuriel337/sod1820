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

## 337 · קורא הממצא וחבילות החיבור · 2.12.2026

קורא הממצא לפי מזהה נשאר הצרכן הציבורי המשותף. הפתיחה מציגה את מהות הממצא, מקור מדויק ושורת הפעולות של [#1470](https://github.com/zuriel337/sod1820/issues/1470) לפי כשירות. פרטי ראיות והופעות מקור זמינים בהרחבה. שומרים בנפרד אימות חישוב, אי־התאמה בממצא, קשת בעץ ואישור פרסום.

חבילות צבי 217 ו־91 הן שתי פעימות שחרור נפרדות בהכרעה אחת אחרי קבלת [#1621](https://github.com/zuriel337/sod1820/pull/1621). חתך ההמשך של 3,317 ממצאים משתמש במזהי מקור, ממצא וביטוי, בשיטה ובגרסתה. הפער בין מפקד 60 הפוסטים לרשימה המבנית העדכנית נשמר בראיית המסירה. בית וסטטיסטיקה צורכים את אותו [פיד D6](../../supabase/proposed/discovery-center-20261126/D6-world-activity.sql) עבור חומר העומד בתנאי הפרסום והמקור שלו.

### שילוב הראיות המובנות בקורא הממצא

קורא הממצא לפי מזהה מוסיף ראיות מובנות מחומר שנקרא בהרשאת אורח עם מקור מדויק. ראיות מפוסט מוצגות כאשר יש יחידה ציבורית יחידה במיקום השמור. תצוגות נוסחה, אותיות ופסוק נפתחות בתוך כרטיס הממצא. שלבי החישוב והמבנה נטענים לפי דרישה. החזרה משתמשת בזיכרון מקום הקריאה ובמצב החלוניות של #1595.

הפעולה `6×10×17=1020` מציגה את תפקידי הגורמים ואת `6×17=102` כשלב ביניים. במודל 3060 מופיעים שלושה מסלולים מגובים ושניים פתוחים, ועצמאות הראיות עדיין טעונה הכרעה.

שילוב הקורא נבדק מול ממשק רשימת הממצאים שצורך מסלול הפוסטים, ומול ממשק המעקב הקנוני שבבעלות האזור האישי. מסלולי ההחלה של צבי והשחרור נשארים באישור נפרד. הממצא 890 אומת במנוע ופורסם, אך במסד מתועדת שלמות חילוץ חלקית. מסלול הצמדת ממצא לצומת קיים עדיין חסום במקרה הזה.
