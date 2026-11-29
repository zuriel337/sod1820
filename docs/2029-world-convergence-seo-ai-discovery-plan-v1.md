# SOD1820 — WORLD / CONVERGENCE SEO + AI DISCOVERY PLAN V1

**Status:** PLANNING / NAVIGATION · PARTIAL LIVE EXECUTION · Human-Gate direction approved by ZURIEL 2026-09-19  
**Mode:** EXTEND_EXISTING · no new SEO registry, Feed Store, Topic Store, AI truth store or parallel graph  
**Canonical project:** `linswmnnkjxvweumprav`  
**Primary owners consumed:** Experience Governance v7 · Research Workspace v4 · Research Strategy v15 · Reality Graph v8 · Truth Axes v3 · existing route/SEO/applySeo/sitemap owners

This document is an execution map. It does not replace active owners or authorize canonicalization/publication by itself.

---

## 1. Product / identity model

The public tree is:

```
World = discovery / breadth / freshness / navigation
  ↓
Convergence = stable public research identity
  canonical URL: /topic/:slug
  public label: התכנסות
  ↓
Number / Expression = exact numeric/detail home
Book / Source / Witness = source home
Researcher / Person = attribution lens
Heichal = deep action/research
Journey = path continuity
Raziel = contextual AI companion
```

### Locked invariants

- Internal storage/compatibility may continue to use `topic_cards`, `topic`, and `convergence`.
- Human-facing Hebrew uses **התכנסות / התכנסויות**.
- `/topic/:slug` remains the canonical public address unless a future explicit Human-Gate URL migration is approved after inbound/SEO audit.
- World may show the same Convergence in many contexts; it does not mint a second URL/identity.
- World discovery, Number, Researcher and Source projections link to the same Convergence identity.
- Convergence != Fact != Canonical Interpretation.
- Ranking/freshness/prominence never upgrades truth.

---

## 2. Current live baseline / DRIFT

Verified 2026-09-19:

- World 2029 Discovery entrance is LIVE on main.
- `/world` has page-level `applySeo({ path: "/world" })`.
- `/world` is now in the canonical sitemap STATIC list (released via PR #555).
- `/topic/:slug` is Class A in the route/SEO matrix.
- canonical sitemap already emits approved `topic_cards_public` as `/topic/:slug`.
- `topic_cards_public` contained **205** public Topics/Convergences at the 2026-09-19 baseline; live 2026-09-22 count is **204**. Treat the older detailed census below as a dated baseline, not a current row count.
- App2029 does not yet own a native `/topic/:slug` renderer; that canonical address still survives through LegacyDocumentHandoff.
- `lock_convergence_tree` was re-verified as the availability owner for the retired legacy `/numbers` Convergence Tree surface. Canonical `/topic/:slug` does not consume that flag and remains a separate public Topic identity route.
- Therefore `sitemap-public` removing only `/numbers` is consistent with the live route boundary; Topic URLs must not be removed merely because the old tree is locked.

These are migration/SEO parity gaps, not permission to change canonical URLs or bulk-deindex existing public content.

---

## 3. NOW — SEO parity and safety foundation

World Discovery is LIVE independently. Beit Midrash remains independently addressable by Human-Gate decision and must not auto-route into World. Do the remaining items before retiring any Legacy Topic renderer behind `/topic/:slug`.

### N1 — World sitemap admission — DONE / LIVE

Released via PR #555: `/world` is now in the existing sitemap owner as the public discovery/product hub.

Acceptance:
- one canonical URL: `https://sod1820.co.il/world`;
- page canonical, sitemap URL and OG URL agree;
- no duplicate `/2029/world` or query-state canonical identity;
- sitemap lastmod/changefreq is bounded and meaningful.

### N2 — Convergence capability-aware sitemap parity — RESOLVED / NO TOPIC CHANGE

Live verification corrected an earlier assumption:
- `lock_convergence_tree` governs the legacy `/numbers` tree.
- Canonical `/topic/:slug` does not consume that flag.
- `sitemap-public` removing only `/numbers` is therefore aligned with the current capability boundary.

Do **not** remove `/topic/*` from sitemap based on `lock_convergence_tree`. If Topic availability later gets its own owner-backed capability state, sitemap projection must consume that same state then — not before.

### N3 — Preserve /topic/:slug while native replacement is missing — DONE / LIVE

PR #557 is LIVE: `/topic/:slug` is now owned by native Topic 2029 on the same canonical route family. **Human Gate update 2026-09-22:** 79 automatically-created creator-prefixed slugs (`tzvi-conv-*` / `shimon-conv-*`) are approved for a bounded semantic URL cleanup. Topic card/node identity remains unchanged; every old URL must remain a permanent inbound alias/301 to the new semantic Latin slug, and sitemap/canonical/OG must converge on the new address. This is an addressability correction, not a new Topic identity.

Gate:
```
native Topic 2029 renderer
+ canonical/meta parity
+ structured-data parity
+ sitemap parity
+ OG/share parity
+ bot/no-side-effect parity
+ real-browser acceptance
= Legacy Topic renderer eligible for retirement
```

### N3.1 — Creator-prefixed Topic slug cleanup — HUMAN GATE APPROVED / IN IMPLEMENTATION

Live audit 2026-09-22 found 79 public Topics whose canonical slug encodes the contributor rather than the subject:
- 78 × `tzvi-conv-*`;
- 1 × `shimon-conv-827`.

The Hebrew titles already describe the Topic correctly; only the public slug/address drifts from subject-first identity projection.

Migration contract:
1. keep the same `topic_cards.id`, convergence `node_id`, `identity_key`, title, findings, provenance and rank inputs;
2. assign a semantic Latin subject-based slug;
3. old URL → permanent 301 → new URL;
4. dual-slug resolver must keep both addresses readable during the migration window;
5. sitemap/canonical/OG/Research Context emit only the new canonical slug after source migration;
6. no creator identity is removed from attribution;
7. no bulk index/noindex policy changes as part of the URL migration.

Historical GSC evidence already exists on creator-prefixed URLs (including a recorded click), so redirect continuity is mandatory.

### N4 — Indexability audit before changing policy

Current public != automatically future indexable, but existing indexability is SEO history.

### Census result — 2026-09-19

Live `topic_cards_public` baseline:
- 205 total;
- 0 empty titles;
- 0 without Numbers;
- 0 duplicate normalized-title groups;
- 172 without subtitle;
- 199 object-shaped `findings`;
- 198 with `caveat`;
- 187 with `hint`;
- 100 with `phrases` and source-style authored content;
- 16 with images;
- 10 with explicit `occurred_at`.

Implication: subtitle/image absence is **not** enough to classify a page as thin. Most semantic body material lives in source-authored `findings`, so Search admission must inspect meaningful authored content/provenance, not metadata completeness alone.

### GSC baseline — 2026-09-19

Live `gsc_metrics` evidence:
- 74 distinct `/topic/*` pages have appeared in Google Search;
- 689 total recorded impressions, 19 clicks;
- the recent 90-day window contains 74 pages, 687 impressions and 18 clicks;
- 9 Topic URLs received at least one click in the recent window;
- 18 `gapfill-* ` Topic URLs have appeared, with 52 impressions and 1 click total;
- therefore neither `created_by`, `gap-fill`, missing subtitle nor missing image can be used alone as an automatic noindex rule.

Migration rule:
1. preserve existing index behavior through the native renderer cutover;
2. protect pages with demonstrated clicks/search visibility from accidental deindex;
3. measure the native 2029 renderer after release;
4. only then propose cohort-level `index` / `noindex,follow` changes;
5. any bulk deindex remains Human-Gated.

The Search contract may use content richness + provenance + duplicate/thin detection + observed search value, but **never creator identity as a direct SEO verdict**.

Additional body-richness audit:
- 6/205 have 0 counted authored body units;
- 74 have 1–2;
- 27 have 3–5;
- 61 have 6–10;
- 37 have 11+;
- 75 have at least 3 phrases;
- 23 have at least 3 bullets;
- 100 carry an explicit source field;
- creator distribution is mixed: human/contributor, AI, SOD/system and engine-generated.

Therefore the future indexability rule must distinguish **source provenance + meaningful unique body + duplicate/thin risk**, and must not reward/penalize a page simply because the creator is AI/engine or because subtitle/image metadata is sparse.

Before any bulk noindex/index change:
- census all public Topics;
- detect thin/duplicate/near-duplicate pages;
- identify source-backed vs weak/synthetic pages;
- identify inbound/search traffic if available;
- preserve currently valuable indexed URLs by default;
- propose an index-admission rule separately, using content/provenance + duplication/thinness + measured search value;
- preserve current indexability during native cutover;
- Human Gate approves any bulk deindex policy.

No meter_score-only admission.

---

## 4. NEXT — Native Convergence 2029

Build the new renderer at the **same canonical address**:

`/topic/:slug`

### Required human-first structure

1. H1 — Convergence title.
2. concise answer: “מה ההתכנסות הזאת?”
3. “למה הדברים האלה מתכנסים כאן?”
4. key Numbers / Expressions.
5. Findings / calculations.
6. verification state where owner-backed.
7. sources / witnesses / locators.
8. people / attribution.
9. related Convergences.
10. open questions / unresolved material where public-safe.
11. actions: Number / Source / World / Raziel / Heichal / Journey.

The default public opening must be readable prose and semantic HTML, not a research dashboard.

### Crawlable identity links

Public stable identities use real links where an address exists:
- `/topic/:slug`
- `/number/:phrase`
- `/book/:slug`
- approved researcher route

Research Context can enhance transitions, but must not replace crawlable public links.

### Legacy Topic compatibility

Storage identity and old field names are compatibility details. Do not rename tables merely for UI vocabulary.

---

### Topic Golden experience — IN IMPLEMENTATION

Human Gate direction 2026-09-22: upgrade native Topic from a correct renderer into the shared 2029 Golden experience without forking data/rank owners.

Required composition:
- canonical Topic Finding opens immediately;
- convergence EntityHub/research/media loads as a secondary progressive layer;
- public-safe contextual prominence reuses `research_gold_hints_law v3` / `buildWorldContextualProminence`;
- Research Strength / Explain-Why / explicit Human Curation may project publicly when source-safe;
- the full Attention / pending-candidate admin lens remains Human-Gate-only;
- no universal truth score;
- Sparse / Medium / Rich presentation modes adapt to real authored material;
- Hebrew-first section language;
- Graph, Sources, People, Media, Number/Expression, Related Convergences, Raziel, Heichal and Journey remain one shared semantic tree.

## 5. NEXT — Search indexability contract for Convergences

Create one bounded Search admission decision under the existing SEO owner.

Candidate dimensions for audit/testing:
- stable canonical Convergence identity;
- meaningful title/summary/body;
- sufficient unique public content;
- source/evidence coverage;
- duplicate/thin-content detection;
- publication/access state;
- no autogenerated empty shells;
- canonical source/internal-link usefulness.

Explicit non-signals:
- meter_score alone;
- raw count alone;
- AI generation alone;
- graph proximity alone;
- being public alone.

Possible states are representation/SEO decisions, not Truth states:
- public + index;
- public + noindex,follow.

Do not introduce a second governance enum/table just for SEO.

---

## 6. NEXT — SEO / structured representation

Every native Convergence page should consume the existing SEO primitives and provide:

- title;
- human description;
- canonical URL;
- robots decision;
- datePublished/dateModified only when semantically valid;
- OG/share representation;
- representative image only when owner-backed;
- BreadcrumbList;
- WebPage/Article-like structured representation only when schema semantics truly fit;
- author/contributor only when attribution is proven;
- `isPartOf` SOD1820 / World relationship.

Structured data must not claim a Finding is a Fact.

---

## 7. NEXT — AI-readable without “AI SEO pages”

One public truth, multiple representations.

### Semantic content blocks

The page should expose machine-readable structure corresponding to the visible content:

- canonical identity;
- concise summary;
- entities/Numbers/Expressions;
- Findings;
- calculations/methods;
- verification;
- sources/provenance;
- attribution;
- unresolved questions;
- related Convergences.

AI/search consumers must be able to distinguish:

`Calculation ≠ Finding ≠ Claim ≠ Source Attestation ≠ Interpretation ≠ Canonical Fact`.

### No hidden alternate AI truth

Do not create:
- AI-only Topic text;
- separate AI Convergence database;
- “LLM facts” store;
- machine-only canonical interpretation.

If a machine representation exists, it projects the same owner-backed material.

---

## 8. LATER — Public machine projection / agents

After native Topic + Search admission + provenance parity are proven, add a bounded read-only public representation if justified.

Candidate:
`/api/public/topic/:slug`

It may expose:
- canonical_url;
- identity;
- summary;
- public Findings;
- source refs + human labels;
- verification/governance/publication distinctions;
- related canonical identities;
- modified timestamp.

Requirements:
- same access/publication gates as the page;
- no privileged payload;
- no new truth owner;
- cache/version semantics;
- crawler reads cause no user/research side effects.

---

## 9. LATER — Feeds / freshness / AI discovery

World “מה חדש” should eventually drive reusable public discovery outputs from the same public events/data, not parallel stores:

- RSS;
- JSON Feed;
- optional IndexNow/publishing notification if still useful;
- bounded public “latest Convergences” endpoint.

One meaningful public update may project to:
World freshness → Topic lastmod → sitemap/feed update.

Do not update lastmod on ordinary render/page view.

---

## 10. LATER — multilingual / hreflang

Sequence:

`Hebrew canonical source → English Golden Locale → parity acceptance → additional locales`

Rules:
- same Convergence identity across locales;
- translation is representation, not copied truth;
- language-specific Expressions/calculations retain their own provenance;
- hreflang only when a real localized representation exists;
- no fake alternate URLs for untranslated content.

---

### World full-corpus catalog — DONE / LIVE

World now exposes the complete public Convergence corpus through the existing canonical Topic reader:
- exact total;
- server pagination in pages of 24;
- title/description search;
- creator filter;
- real crawlable links to `/topic/:slug`;
- “מה חדש” remains freshness and “התכנסויות בולטות” remains discovery; “כל ההתכנסויות” is the full canonical catalog.

This is a projection over the existing Topic owner, not a new store.

## 11. World as SEO + AI discovery hub

`/world` is a public discovery/product hub, not the canonical URL for each contained identity.

Its semantic/crawlable content should include bounded sections such as:
- latest public Convergences;
- Numbers;
- Books/Sources;
- researchers;
- journeys.

Spatial presentation is additive. DOM/static semantic fallback remains usable for humans, search crawlers and accessibility.

World internal links should expose the canonical identity graph without claiming graph proximity is evidence.

---

## 12. Legacy / Beit Midrash disposition

### PUBLIC BEIT MIDRASH — HUMAN GATE CORRECTION / INDEPENDENT

PR #555 completed the deliberate public cutover:
- Historical PR #555 redirected `/beit-midrash` to `/world`; **superseded by Human Gate** — `/beit-midrash` now remains directly addressable.
- Historical PR #555 redirected `/beit-midrash/*` to `/world`; **superseded by Human Gate** — method/deep links remain within Beit Midrash.
- legacy calculator query intents resolve to `/gematria`;
- `/world` remains admitted independently; restoring Beit Midrash does not by itself change sitemap admission.
- public navigation/internal convergence links moved to World.

### PRESERVED

The cutover did **not** delete or rename:
- `topic_cards` / `topic_cards_public`;
- Convergence nodes/edges;
- research provenance;
- `/topic/:slug`;
- source/contributor relationships;
- calculator capability.

### TEMPORARY INTERNAL COMPATIBILITY

Legacy implementation may remain internally for calculator compatibility until the native calculator path fully replaces it. It is not a public Convergence home.

### LEGACY TOPIC RENDERER — PRODUCTION OWNERSHIP RETIRED

Native Topic 2029 now owns canonical `/topic/:slug` in production. Remaining Legacy Topic code is cleanup/compatibility debt only and must not become a second public owner.

---

## 13. Execution order

### NOW
1. planning/docs locked and live-state reconciled;
2. **DONE:** `/world` sitemap admission; **Human Gate superseded the Beit-Midrash→World cutover** and keeps Beit Midrash independent.
3. **DONE / clarified:** no Topic sitemap filtering under the legacy `lock_convergence_tree` flag;
4. **DONE:** public Topic census baseline;
5. **DONE / LIVE:** native Topic 2029 renderer + exact-head acceptance (PR #557).

### NEXT
6. **DONE / LIVE:** native `/topic/:slug`;
7. **FOUNDATION LIVE:** canonical/meta/robots/OG/WebPage+Breadcrumb structured-data parity; continue measured SEO quality validation;
8. crawlable internal-link graph;
9. Search indexability contract;
10. Legacy Topic renderer retirement after parity.

### LATER
11. public machine projection/API if justified;
12. RSS/JSON Feed/IndexNow-style freshness;
13. English Golden + hreflang;
14. broader agent discovery;
15. post-migration cleanup/retirement of remaining internal calculator compatibility after native replacement;
16. **PLANNED (337 flagship, 27.11.2026, documentation only):** index and expose every verified public gematria method, not only the regular one, with every approved public discovery reachable by expression, number, method, researcher and source without a post — see §16.

---

## 14. Acceptance gates

A Convergence/Topic migration is not complete until all apply:

- identity parity;
- canonical URL parity;
- access/publication parity;
- title/description parity or deliberate improvement;
- robots/indexability explicit;
- sitemap parity;
- OG/share parity;
- structured-data validity;
- provenance/source distinctions preserved;
- semantic HTML / accessible fallback;
- bot read has no side effects;
- World → Topic → Number/Source/Researcher links work;
- exact-return Research Context still works for humans;
- rich/medium/sparse Topic fixtures;
- duplicate/thin-content controls;
- mobile/desktop/reduced-motion/browser acceptance;
- no Legacy deletion before replacement proof.

---

## 15. Human-Gate decisions

### HG-1 — Existing 205 public Topic URLs

**Recommended default:** preserve their current public/indexable behavior during migration; run the census first. Do not bulk-deindex existing URLs merely because a new admission policy is being designed.

Human Gate needed before any bulk noindex/deindex operation.

### HG-2 — /beit-midrash SEO routes — RESOLVED / LIVE INDEPENDENT

Historical PR #555 redirected the public Beit Midrash route family to World, but that cutover is superseded by Human Gate. LIVE intent: `/beit-midrash`, `/beit-midrash/:method`, and `tool=midrash` remain inside Beit Midrash; World stays a separate discovery surface. Any future cutover requires a new explicit Human-Gate decision.

### HG-3 — Public machine endpoint / feed

Recommended: defer implementation until the native Topic renderer and indexability contract are proven. Architecture is preserved now; no new endpoint required for the first SEO release.

---

## 16. Addendum 27.11.2026 — all verified gematria methods in indexing and AI exposure (337 flagship)

**Status:** PLANNED · DOCUMENTATION ONLY. Human-Gate direction from ZURIEL, 27.11.2026. Nothing here is implemented, applied, merged or deployed; it starts only after the measurement closure (S1–S6, PR #1589) is done, and every live change needs a separate, exact approval.
**Mode:** EXTEND_EXISTING. This is an extension of the existing route / SEO / `applySeo` / sitemap owners and of this plan. No parallel SEO mechanism, no second registry, no per-method duplicate pages without a stated justification.

### 16.1 Goal
Every approved public discovery becomes reachable by search engines and AI systems through its **expression, number, method, researcher and source**, even when no post was written for it. Indexing and exposure cover **every verified gematria method**, not only the regular one.

### 16.2 Test case
"תפרצי בתשפז" is verified and published. Its engine value in the regular method is 1569; the discovery is 5787 in the squared-triangle method (ריבוע). The first text a search engine receives today emphasizes 1569 and not 5787. The expected result of this work is that the verified, published discovery (expression → 5787, method ריבוע, with its source and researcher) is what is exposed, while 1569 stays available as the regular value.

### 16.3 Findings handed over by ZURIEL (to be re-verified against the live database and the live sitemap when the work starts)
12,610 expressions are eligible for the sitemap; 12,009 of them have no registered link to a WordPress post.

### 16.4 Constraints
- Keep verified calculation, source and interpretation separate, as the active contracts require. A derived title or description is display metadata only; it is not a finding, a claim or a decision (Open Index Law 24.11.2026 §2).
- A number page opens only when it carries material (Open Index Law §4). A duplicate address stays canonical to the open one (§3). The life journey stays private.
- Method pages and method-qualified addresses are created only where a justification is recorded; the default is a single address per expression and number, with the methods carried inside it.
- No new collection of data and no change to any active contract without approval.

### 16.5 Future checks (read-only first; nothing is started now)
1. Coverage map of the researchers' contributions and of the deep research stores: which approved public stores and record types reach the SEO / AI layer and the sitemap, and which do not.
2. How the title, description and first server text are built today for an expression and for a number, who owns that code, and where the emphasized value is chosen.
3. Of the 12,009 expressions without a post, how many carry an approved discovery in a method other than regular.
4. **Number-page index eligibility by research richness across all methods** (not only the regular value): the criterion for "has material" counted over every verified method, researchers and sources.
5. A proposal to extend the existing owner (not a page per method), for ZURIEL's approval, with the end-to-end chain from Open Index Law §5: ingestion, title, page, share preview, sitemap, robots.

### 16.6 Not in scope now
Any code, SQL, page, sitemap or robots change; any bot blocking; any deployment.

## 337 · תאריכי כרטיסים, נושאים וחיבורים · 29.11.2026

### הצעת הנוסח המחייב לאישור

- **מזהה החוק** `relative_time_display_law`
- **גרסה מוצעת** 5 · מחליפה את סעיפי התצוגה של v4 והתוספת מ־4.11.2026
- **כותרת** תאריך עברי ולועזי גלויים בכרטיסי תוכן; זמן יחסי כתוספת
- **תלויות מוצעות** `israel_time_law`, `truth_axes_foundation_law`
- **מצב** טיוטה להכרעת צוריאל. הגרסה הפעילה היא v4.

1. בכל כרטיס תוכן שנפתח לקהל ב־2029 יוצג בגוף הכרטיס תאריך גלוי, ליד המידע המזהה את הפריט. הכלל חל גם על כרטיסי פוסט, הודעה, כתב או מקור, ממצא, נושא, התכנסות, מדיה, פרסום, אירוע ועדכון, ובכל מקום שבו כרטיס תוכן מוצג שוב. התאריך יוצג בכל שלוש הערכות, בנייד ובמחשב, בלי צורך בריחוף, בהרחבה או בקורא מסך.
2. התאריך יוצג בשני לוחות לאותו יום. תאריך עברי מלא כולל יום באותיות, שם החודש ושנה עברית מלאה, כולל אלפים. לצדו תאריך לועזי מלא בפורמט `DD.MM.YYYY`. לדוגמה, ״י״ט בכסלו ה׳תשפ״ז · 29.11.2026״. לחותמת זמן מחושב היום לפי `Asia/Jerusalem`, כולל שעון קיץ. שדה תאריך קלנדרי ללא שעה שומר על היום שנרשם בו. `time[datetime]` משמר את ערך היום או את חותמת הזמן המקורית באופן קריא למכונה.
3. ליד התאריך מסומן מה הוא מתאר. תאריך מקור או פרסום, מועד אירוע או יצירת המדיה, מועד גילוי או הוספה למחקר, אישור, קליטה ועדכון הם מועדים נפרדים. כאשר ידועים כמה מועדים הנחוצים להבנת הכרטיס, מציגים אותם עם תוויות נפרדות. בעת מיון לפי תאריך מציינים באיזה מועד משתמשים. סדר וייחוס נשענים על השדות והראיות של הקורא הקיים.
4. מועד חסר או שגוי יוצג כ״לא צוין״ ליד תפקיד המועד המתאים. אין לגזור מועד ממזהה, נתיב קובץ, שנת ייבוא, דרגת חוזק או מתאריך של פריט אחר. אם ידוע מועד אחר, מותר להציג אותו בתווית שלו. בדף ללא עדות למועד גילוי, מועד ההוספה למחקר יוצג בשמו.
5. זמן יחסי כגון ״לפני שלוש שעות״ מותר כתוספת לצד התאריך הגלוי של אותו מועד. הכלל חל גם בבית, ב״עכשיו״ וברצועות עדכון. בקהילה נשמרת מסגרת 24 השעות לפי `created_at` המקורי להוספת זמן יחסי. לא מציגים ״לפני״ עבור תאריך עתידי או חסר. שעה ועדכון נשמרים בקורא במקומם, בלי להמיר מקור או אירוע לזמן עריכה.
6. פורמטים ייעודיים של סכמה, SEO, ייצוא וארכיון מכונה נשמרים, וכן לוח הבקרה התפעולי ודף הייחוס הקפוא. כרטיסי תוכן ציבוריים בארכיון כפופים לסעיפים 1–5. הכלל מגדיר תצוגה, שומר על צרכני הזמן ועל סמכויות הפרסום הקיימות, ואינו משנה נתוני מקור. קבלה מחייבת דוגמאות של תאריך תקין, חסר, חסר שנה, תאריך עתידי וחציית חצות בישראל, וכן אימות ששני מופעים של אותו תפקיד ומועד מציגים אותו יום בשני הלוחות.

### ממצאי בדיקה

קורא ״נושאים וחיבורים״ ב־World משתמש ב־`fetchExplorerFacetPage("topic")`, שמעביר את הקריאה ל־`fetchTopicCardList`. רשומת `topic_cards_public` דורשת `status='approved'` ושער `_do_not_publish` פתוח. הקריאה חיפשה בכותרת ובכותרת המשנה, סיננה לפי יוצר אופציונלי ומיינה תחילה לפי `meter_score` כברירת מחדל. לא הייתה קריאה ברשימה הזאת לצמתי נושא ומושג. מפתח גלובלי למספרים ולעדויות גרפיות פועל בקוראים הקיימים. מופע של תוצאה במפת העולם אינו כשלעצמו תיעוד קשר או אישור.

- `topic_cards` כולל 215 שורות. 206 מסומנות כמאושרות, 3 טיוטות, אחת נדחתה ו־5 מוזגו. שער הפרסום מחזיר 204. הכרטיסים מחוברים ל־204 צמתים נבדלים מסוג `convergence`, מהם 202 פעילים ושניים לא פעילים. סוג הצומת משקף את הייצוג ההיסטורי של הכרטיסים. הוא אינו בדיקת עמידה בתנאי `cross_vs_convergence_criteria` v4. יעד `/topic/:slug` נשאר בגבול הקורא הציבורי.
- `nodes` כולל 6,713 צמתים. מהם 6,267 פעילים במרחב `core`, לפי תנאי המרחב של מדיניות הקריאה הציבורית. זהו מלאי תשתית, כולל צמתי מערכת. מוצגים רק סוגים שדרך העיון שלהם מתועדת. 17 נושאים מסוג `theme` ו־6 מושגים מסוג `concept` פעילים במרחב זה. הם מחוברים ב־49 קשרים בין קצוות פעילים ב־`core` — 44 קשרי `contains`, שני `represents` ואחד מכל אחד מ־`opposite_of`, `relates_to`, `seeded_by`. שם נושא או מושג ניתן לחיפוש דרך אותו שדה, וכרטיסו פותח את הקשרים המתועדים לפי דרישה. 213 צמתי `convergence` פעילים ב־`core`; ל־11 מהם אין כרטיס עם אישור פרסום ציבורי. הם נשארים במלאי העץ ובקוראים מורשים לפי תפקידם.
- `edges` כולל 7,278 רשומות. 7,230 מהן במרחב `core` בין קצוות פעילים ב־`core`. קשת שומרת סוג ומזהי קצוות. קשר הכלה, אזכור או שוויון הוא סוג קשת בפני עצמו. מקור מדויק נבדק לפי קשר המקור או מזהה המקור של הרשומה. 132 שורות `relation_evidence` מופרדות מהקשתות ומהפרסום. 118 מסומנות כמאושרות ברמת הראיה, ומתוכן 43 עם אימות מנוע.
- `convergences` כולל 8,917 זיהויי מנוע המסומנים `new`. מתוכם 8,902 שוויונות בשיטה אחת ו־15 פגיעות עוגן. כולם עם `first_seen` ו־`last_seen`. זו שכבת מועמדים נפרדת ממלאי הצמתים ומכרטיסי הנושא. אין להוסיף אותה לספירת כרטיסי פרסום. ב־`research_objects` יש 10,292 שורות עם `privacy_scope=public`, מתוכן 6,110 במצב `approved`, 969 `canonical` ו־3,213 `candidate`. ספירת כל המצבים ברישום הגישה אינה ספירת הממצאים שיוצגו לגולש בפועל. הקורא הקיים מבצע גם בדיקות הצגה ומקור.
- חוזק נשמר ב־`topic_cards.meter_score` בסולם 0–100. בשל 4 חסרים, ל־200 כרטיסים ערך שמור בטווח 13–95. החסרים הם `974-bina-melachutit`, `bereshit`, `hodu` ו־`trump`. מד המספר הקיים `convergence_meter(integer)` בוחן ראיות ומפריד ממשל ותלות בשיטות. בכרטיס מוצג הציון השמור. אין ראיה אחידה שכל הציונים השמורים הועתקו מריצה של המד. אשף קיים מסוגל לשמור ערך מסופק או ברירת מחדל. גם זהב ויהלום נשענים על סימון נפרד.
- איכות נשמרת בשדה `quality`. ברירת המחדל במסד היא 0, ו־173 ערכי 0 מוצגים כ״לא דורג״. ל־30 ערך תקין בטווח 1–10. התפלגותם היא 5×3, 6×1, 7×3, 8×16, 9×6, 10×1. הערך 88 ב־`gapfill-1234` מחוץ לטווח ומסומן ״ערך לא תקין״; בכרטיס זה החוזק הוא 88. אין בכך ראיה כיצד נוצר ערך האיכות. מיון איכות מציג את הכרטיסים המדורגים תחילה, ואז את חסרי הדירוג והערכים הלא תקינים לפי מועד אישור. מיון חוזק מציב חסרים בסוף. מיון תאריך מבוסס על `approved_at`, עם חסרים בסוף. כל מיון מתקיים לפני החלוקה לעמודים ובאותו קורא. ל־203 כרטיסים מועד אישור, ל־204 מועד הוספה ו־10 כוללים מועד אירוע מפורש.
- נושא הוא מוקד עיון. ממצא הוא טענה, תוצאה או ראיה עם מקור ומצב בדיקה. התכנסות מחברת ממצאים שעומדים בסף ובסיווג התלות של `cross_vs_convergence_criteria` v4. חוזק הוא מד תצוגה, איכות היא שדה דירוג, ואישור לפרסום קובע אם הכרטיס נכנס לקורא הציבורי. הבחירה בכל מיון משאירה נושאים ומושגים רגילים זמינים. הרשימה שלהם מסודרת לפי מועד הוספה לעץ. הבחירה ביוצר מסננת את כרטיסי הקטלוג בלבד.

### מלאי צמתים וקשרים

מספרים הם תמונת מצב שנקראה ב־29.11.2026. ״פעיל ב־core״ מציין את תנאי המרחב והפעילות בלבד. כשירות לפרסום ויעד שבאמת נפתח נבדקים בקוראים של כל משטח.

| סוג צומת | כל הרשומות | פעילים | פעילים ב־core |
|---|---:|---:|---:|
| `image` | 2480 | 2480 | 2480 |
| `number` | 2160 | 2160 | 2160 |
| `entity` | 736 | 734 | 734 |
| `rule` | 480 | 87 | 87 |
| `post` | 319 | 319 | 319 |
| `convergence` | 222 | 213 | 213 |
| `event` | 120 | 119 | 119 |
| `book` | 31 | 7 | 7 |
| `contribution` | 24 | 11 | 7 |
| `theme` | 17 | 17 | 17 |
| `phrase` | 14 | 14 | 14 |
| `foreign_word` | 13 | 13 | 13 |
| `language_bridge` | 13 | 13 | 13 |
| `year` | 12 | 12 | 12 |
| `spec` | 10 | 10 | 10 |
| `feature` | 8 | 8 | 8 |
| `music_reference` | 7 | 7 | 7 |
| `roadmap` | 6 | 6 | 6 |
| `concept` | 6 | 6 | 6 |
| `spatial_model` | 6 | 6 | 6 |
| `els` | 6 | 6 | 6 |
| `word` | 6 | 6 | 6 |
| `bot_settings` | 5 | 5 | 5 |
| `person` | 3 | 3 | 3 |
| `insight` | 1 | 1 | 1 |
| `hint` | 1 | 1 | 1 |
| `system` | 1 | 1 | 1 |
| `system_map` | 1 | 1 | 1 |
| `doc` | 1 | 1 | 1 |
| `interpretation` | 1 | 1 | 1 |
| `number_match` | 1 | 1 | 1 |
| `system_prompt` | 1 | 1 | 1 |
| `bot_behavior` | 1 | 1 | 1 |

| סוג קשר | כל הרשומות |
|---|---:|
| `mentions` | 2708 |
| `contains` | 2338 |
| `related` | 921 |
| `equals` | 392 |
| `scale_x10` | 302 |
| `documents` | 178 |
| `converges_on` | 174 |
| `demand_signal` | 80 |
| `cross` | 65 |
| `contributes_to` | 23 |
| `zero_scale` | 19 |
| `has_language_bridge` | 13 |
| `bridges_to` | 13 |
| `equals_word` | 12 |
| `discovered_by` | 9 |
| `derived_from` | 5 |
| `extends_rule` | 5 |
| `equals_by_depth` | 3 |
| `cipher_link` | 3 |
| `represents` | 3 |
| `contained_in` | 2 |
| `opposite_of` | 1 |
| `source` | 1 |
| `relates_to` | 1 |
| `is_kadmi_of` | 1 |
| `reverse_of` | 1 |
| `scale` | 1 |
| `seeded_by` | 1 |
| `kadmi_equals` | 1 |
| `interpreted_by` | 1 |
| `kadmi_reverse_of` | 1 |
