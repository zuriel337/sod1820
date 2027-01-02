# SOD1820 DESIGN CONTRACT V2

**Human Gate:** ZURIEL · 4.10.2026; the open Royal Palace (open artistic space and broad artistic freedom by default, §14.17) approved in direction 21.12.2026; selected color/density refinement approved 11.10.2026; Night Number research-blue scope approved 13.10.2026; desktop readability and mixed Hebrew/numeric typography approved 23.10.2026; shared icon color resolution and state precedence approved 25.10.2026; balanced RTL composition approved 26.10.2026; content visible before entry and public research findings labelled «טרם אומת» approved 12.11.2026; the Personal Area as the shared visual reference, royal blue for primary actions and share, consistent centering, one button family and the one upward-expanding bar approved 19.11.2026 (§14)
**Owner:** experience_governance_foundation_v1_law (active version; v9 when written) → canonical_colors_law / canonical_ui_components_law / Brand Core
**Verdict:** SUPERSEDE_EXISTING for the 2029 web product visual foundation. V1 remains historical/Legacy provenance.

## 1. Product goal
SOD1820 2029 is information-dense. The visual system must reduce cognitive load, not add ornament for its own sake. Foundation → Projection → Experience remains the order.

The target is one modern product that can project into three visual presets without changing product semantics, information architecture, truth, provenance, access, or navigation identity.

## 2. One theme tree
There is one canonical theme store and one semantic palette owner.

User presets:
- **☀ Modern Day** — cool, bright, contemporary.
- **📜 Parchment** — warm editorial / ancient-book atmosphere.
- **☾ Night / אור הכתר** — deep black, warm black-brown surfaces and restrained Crown gold.

These are three projections of the same semantic roles, not three design systems.

2029 UI reads the full preset. (Historical: until the Legacy removal of 5.11.2026, Legacy binary consumers read light/dark and Parchment projected as light for Legacy compatibility; those consumers no longer exist.)

## 3. 2029 color identity
Primary identity colors:
- **Royal blue** — structure, primary action, active state (ZURIEL-approved refinement · 10.10.2026), and **share** (ZURIEL 19.11.2026, §14). *[מוחלף חלקית ב־§14.18 סעיף 6, ‏24.12.2026: מילוי הפעולה הראשית הוא זהב; הכחול נשאר לבחירה, לטקסט פעיל ולקישור.]*
- **Violet** — depth, secondary focus, spatial glow.
- **Cyan** — discovery, focus, live research affordance. *(Share left cyan on 19.11.2026; see §14.)*

ZURIEL's 11.10.2026 selection supersedes the navy Night canvas and the earlier restriction of warm brown to Parchment: Night uses the approved “שחור · אור הכתר” atmosphere, including its warm brown surfaces. Royal blue/Violet/Cyan retain their interaction roles. Gold frames, identity accents and warmth do not encode quality, verification or Truth.

Semantic roles, not literal colors, are consumed by components:
canvas/page, surface, surfaceSoft, surfaceRaised, textPrimary, textSecondary, accentPrimary, accentSecondary, accentDiscovery, focusRing, border, borderStrong, onAccent, building/success/warning/danger/info.

No new 2029 component hard-codes a local hex/RGBA for a canonical control/status role.

## 4. Preset reference
*[‏24.12.2026] הערך Primary בטבלאות שלמטה הוא כחול הבחירה, הטקסט הפעיל והקישור. מילוי הפעולה הראשית הוא זהב, `accentBtn` (§14.18 סעיף 6), ומשטחי הלילה הם אלה שב־§14.18 סעיף 1.*

### Modern Day
Background #F4F7FC · Surface #FFFFFF · Primary #315DD5 · Action text #2454B8 · Secondary #7249A5 · Discovery #086C70 · Text #172B46.

### Parchment
Background #F4EDDE · Surface #FFF9EE · Primary #315DD5 · Action text #284E9F · Secondary #764B87 · Discovery #176965 · Text #312B23.

### Night
Background #0B0B0C · Surface #171719 · Raised/soft #202023 · Primary #315DD5 · Action text #A8C7FF · Secondary #C2A8FA · Discovery #69DED7 · Text #F5F5F0 · Secondary text #C6C6C1. Bounded content surfaces may mix Crown gold into the surface at 6% to preserve the selected black-brown warmth.

### Selected Day and shared finishing · ZURIEL 11.10.2026
Modern Day follows the light color treatment of review option 7, with cool white surfaces and restrained turquoise tint. This selects colors only; it does not move the global tools above the content. Parchment remains available through the same theme store.

Across Home, World, Post, Calculator, ELS, Heichal and personal panels: thin polished borders, restrained translucency, readable cream/white text in Night, and short transform/opacity feedback respecting reduced motion. The original full Crown lockup and sapphire/gold artwork remain unchanged. Purple supplies depth and Raziel presence; cyan supplies discovery/focus. Status colors remain owned semantic roles.

This refinement extends this existing contract and the canonical 2029 palette (`src/lib/paletteTokens2029.js` + `src/lib/palette2029.js`; the former `palette.js` and the Legacy palettes were removed on 5.11.2026), without a new theme store, page palette or primary plan. Branch/Preview acceptance does not imply a Production release; every merge and deployment needs ZURIEL's explicit approval.

Exact component mixtures come from the palette owner; page-local copies are forbidden.

## 5. Typography V2
2029 must not use the Legacy “small old-site” visual language.

Semantic typefaces:
- **UI / controls / navigation / system headings:** Rubik.
- **Body / long-form Hebrew reading:** Noto Sans Hebrew.
- **Display / hero:** Rubik.
- **Numeric / calculation / code-like values:** IBM Plex Mono with canonical fallbacks.

No font binary is stored in the repo. Runtime loading/fallback must remain web-safe and Hebrew-capable.

Readability floor for redesigned 2029:
- micro / metadata: **14px minimum**
- ordinary UI: **16px**
- body: **18px**
- lead: **21px**
- section title: **28px target**
- focal display: **46px target**, responsive as needed
- controls remain at least 44×44px

User-meaningful text below 14px is forbidden in redesigned shared 2029 chrome. Exceptions require an explicit non-text/decorative role.

### 5.1 Desktop readability is not desktop compression · Human Gate ZURIEL · 23.10.2026

Desktop width is available to improve reading, hierarchy and scanning; it is not permission to reproduce the Legacy small-type density. At viewports of **1024px and wider**:

- visible supporting copy, card descriptions, table/list metadata, audit notes and explanatory status text default to **15px minimum**;
- the **14px** micro token is reserved for short tertiary labels such as an eyebrow, compact index or isolated timestamp — never a sentence, control label, finding summary or publication/status explanation;
- interactive labels and ordinary interface text remain **16px minimum**, and reading/body copy remains **18px minimum**;
- when content does not fit, components reflow, wrap, widen, paginate or disclose progressively. They do not solve density by shrinking meaningful text below its semantic token.

The canonical 2029 type variables are `--s29-type-micro`, `--s29-type-ui`, `--s29-type-small`, `--s29-type-body`, `--s29-type-lead`, `--s29-type-title` and `--s29-type-display`. New and redesigned surfaces consume these variables directly or through aliases that preserve or increase their values. Page-local literal sizes must not create a smaller parallel scale.

This rule governs 2029 infrastructure and its consumers only. It does not restyle, rewrite or inherit from Legacy.

### 5.2 Mixed Hebrew and numeric typography

The numeric face is scoped to the numeric/calculation/code-like run itself. A parent containing Hebrew text must not receive `--s29-font-numeric` merely because it also contains a number.

Mixed values must expose separate semantic runs. For example, in `0 ציבוריים`, `0` may use IBM Plex Mono while `ציבוריים` uses Rubik as an interface label (or Noto Sans Hebrew when it is body prose). Hebrew letters, words and inflections never render in the numeric face. The same separation applies to counts, percentages, page locators, stages and verification states.

### 5.3 Typography acceptance

Browser acceptance must inspect computed styles, not only source declarations:

- at desktop width (reference: **1440px**), meaningful supporting sentences are at least 15px, UI/control labels are at least 16px and body copy is at least 18px;
- at **320px and 390px**, no meaningful text falls below the 14px global floor and controls retain at least 44×44px targets;
- representative mixed Hebrew/numeric values prove that Hebrew resolves to the UI/body family and only the numeric run resolves to the numeric family;
- density changes introduce no horizontal page overflow and do not alter truth, publication, privacy or navigation behavior.

### 5.4 Hebrew display weight and optical density · Preview proposal 23.10.2026

Large type is not permission to make Hebrew visually heavy. For multi-line Hebrew display and section headings, the default working range is **650–760** in Rubik; **780 is the ordinary ceiling**. Weights of 800–900 are reserved for short numeric values, very short one-line marks or an explicitly reviewed identity moment — not for a multi-line book title or explanatory heading.

Multi-line Hebrew display keeps a line-height of at least **1.04** and letter spacing no tighter than **-0.035em**. At 390px and below, prefer reducing weight and tightening the size range before reducing breathing room or forcing a word into an optically dense block. Body and long-form Hebrew remain in Noto Sans Hebrew at ordinary reading weight; emphasis is created through hierarchy, spacing and semantic color, not blanket boldness.

Acceptance inspects the computed family and weight in the browser. A heading that technically uses the approved Rubik family but resolves to an unreviewed 800–900 weight fails this rule when it dominates reading or closes the counters of Hebrew letters. This proposal is branch/Preview-only until the normal contract review and merge gate accept it; it does not restyle Legacy.

## 6. Environment is not theme
Research Lab, Journey, Heichal and future spatial contexts are environment projections over the selected preset.

Research Lab may become more blue/research-clean in any preset:
Modern Day + Lab, Parchment + Lab, Night + Lab.

An environment must never force a fourth theme or silently override the user preference unless a Human-Gate accessibility/safety reason explicitly says so.

### 6.1 Night Number research-blue projection · Human Gate ZURIEL · 13.10.2026

**Approved visual direction, not implementation/release acceptance.** This refines the approved Design V2 and its three user presets; it does not create a fourth theme, second palette store or independent Number design system.

- **Night / default product:** Global Chrome, Home, World, Posts, Calculator, Community, Journey and ordinary content surfaces retain the selected deep black + warm black-brown + restrained Crown-gold atmosphere. The shared precision finish is thin polished borders, controlled radius and compact readable content (§4, §8). Do not restyle these surfaces blue just because Number uses blue.
- **Night / Number identity:** The canonical `/2029/number/:value` content surface intentionally uses a *deep sapphire/navy research-blue* atmosphere (canvas, bounded cards, subtle focus and spatial depth) instead of the default black-brown content canvas. The numeric expression/value, verified calculation methods, relations and existing layer-depth visualization are the hero; keep these data live. The user-reviewed Number 1820 capture on 13.10.2026 guides the atmospheric direction, **not** a mandate to copy Legacy layout, large radii or heavy frames. Exact accessible values are calibrated in Preview by the single palette owner.
- **Contextual Number:** Opening the existing Number window/inspector from a Post, Calculator, World or another host projects the same *scoped Number research-blue* **inside the Number content area only**. The host page and Global Chrome keep their selected preset and ambient identity. Reuse the existing contextual Number owner; preserve expression, method, Research Context and exact return. Never add a competing drawer, palette provider or navigation system.
- **Shared Research Lab guard:** `RESEARCH_LAB` is also used by Books, Heichal and ELS. Do **not** turn every `research_lab` environment blue. Resolve the Night Number-focused variant using a semantic **Number surface/Number-inspector scope** through the existing 2029 palette (`src/lib/paletteTokens2029.js` / `palette2029.js`), the theme preset store (`src/lib/themePreset2029.js`) and System Frame consumers (`palette.js` and `themeMode.js` were removed on 5.11.2026). Pages consume shared palette roles / frame CSS variables rather than redefining hex values locally; coordinate the palette-token owner once across concurrent work.
- **Day and Parchment:** Retain the approved Modern Day and Parchment identities and the user's selected three-mode control `יום | קלף | לילה`. Number remains a research experience in both modes, but the Night blue override must not replace their backgrounds or user preference.
- **Semantic and accessibility safeguards:** Royal-blue actions *[מילוי הפעולה הראשית: זהב, §14.18 סעיף 6]*, violet/Raziel depth, cyan discovery, Crown sapphire/gold identity and true status/research-strength indicators keep their existing separate meanings. A blue Number backdrop, light/glow and gold decoration are **not** proof, verification or quality rankings. Preserve sufficient contrast, touch targets ≥44×44px, text minima from §5, keyboard focus, RTL and reduced-motion behavior.

### 6.2 Cross-session rollout of the same decision

- **Contract first:** All component-specific work sessions read this canonical V2 from current `origin/main` and report which revision they used. Existing §4/§8 compact-and-precise styling applies across the product; only the Night Number projection is specially blue.
- **Single color owner before consumers:** Any missing semantic palette roles are implemented by the existing palette/System Frame owner once; other sessions consume them, without local hard-coded page palettes or duplicate contract files. Concurrent branches with overlapping shared files must be coordinated before integration.
- **Scope per session:** Number session owns Number page and its existing contextual Number projection; Home/Post/Calculator/Community/other sessions polish only their assigned surfaces against the unchanged three presets. No changes to research truth, calculations, access, content or Brand assets are authorized by this visual approval.
- **Proof before merge/release:** Each session returns its precise branch/commit, working Preview URL and actual mobile/desktop screenshots in **Day, Parchment and Night**, including a Number page and a Number opened within a black-brown Night host where relevant. Compare 320/390px and desktop, keyboard/focus, text contrast, no horizontal overflow, preserved reading/return and reduced-motion as in §12. A static mockup or passing build alone is not visual acceptance. Human review and existing CI/release gates still control deployment.

## 7. Brand boundary
The approved canonical Crown + Hebrew wordmark remain protected artwork under Brand Core. Their blue-sapphire + gold identity is preserved.

The surrounding product UI does not inherit those colors as default control colors. Instead, the palette owner exposes three **Brand Atmosphere** roles:
- `brandSapphire` — blue-sapphire environmental/identity light;
- `brandGold` — restrained royal-gold environmental/identity accent;
- `brandGlow` — non-semantic atmospheric glow.

These roles appear in backgrounds, ambient fields, protected logo moments, spatial transitions and bounded identity ornament. Under ZURIEL's 10.10.2026 refinement, compact content-intro impressions and large Signature icon frames/depth layers share the Crown's gold and sapphire family. Foreground glyphs retain their capability color. These roles must not become the default button/label/status colors and must never imply truth, verification or epistemic importance.

The full approved lockup is the visual reference, resolved only through
`brandAssets2029.js`. Its source SHA-256 is
`3f8a2a2fdc0a5a141d10b63bc633eefbd9ba2bfe7dbf7521f3984c21830dcd18`.
The raster contains highlights, shadows and gradients, not a single flat brand
color. Representative opaque source pixels selected for this projection are
gold `#F9BA3F` and sapphire `#1957D9`; these are design reference samples, not a
replacement Brand artwork specification. `paletteTokens2029.js` (formerly `palette.js`) owns all runtime values:
Night gold `#F9BA3F`, Day gold `#875E13`, Parchment gold `#80570E`; sapphire
`#1957D9` supplies atmosphere/depth in all presets. Day/Parchment gold is a
contrast-adapted derivative rather than a claim of exact pixel matching.
The approved full lockup, asset path and wordmark remain unchanged. Do not crop
out the Crown or introduce per-page brand palettes. Thin ornament is decorative;
meaningful labels and controls must use readable semantic text/focus roles.

UI color and Brand artwork identity remain distinct semantic layers: Royal blue/Violet/Cyan own ordinary 2029 interaction; Sapphire/Gold enter when the experience intentionally calls for a Brand moment.

## 8. Density and simplicity
Because SOD1820 carries dense information:
- one primary focus per view;
- progressive disclosure over simultaneous panels;
- compact navigation may use icon-only projection when labels remain accessible;
- no duplicate Page Map / Context / Workspace information;
- decoration yields to reading;
- empty/rest states remain useful but quiet.

ZURIEL-approved density refinement, 11 October 2026: compactness applies to all surfaces. Post titles are slim, naturally wrapping live text; author/category/date and research metadata use a compact row with expandable details. Do not truncate the article title or remove source, method, journey, quality or future capability slots to gain space. Contextual research opens in place when requested or when arrival carries meaningful context. A gematria expression itself is actionable and opens the existing Number window with its expression/method context and exact reading return. Quality consumes existing assessment sources; no invented score or “AI verified” substitute. Controls remain at least 44px and meaningful metadata at least 14px.

Global Chrome placement and mobile projection are locked in §11. Desktop Adaptive Dual Rail depth/choreography continues in the same System Frame owner.

### 8.1 Living source sections and anchored updates · Human Gate ZURIEL · 12.10.2026

**Approved design direction; implementation/Golden acceptance are separate.** A Post is a reading/composition view of the existing Reality Graph, source occurrences and research — never a new article/Topic/notification truth store.

- Keep the author's original material in its natural reading order. The presentation may distinguish meaningful **living sections** (e.g. Elections → Netanyahu 77, Sharshar and source video, Bennett 631; FZ1073 → Oct 7), using genuine source-native locators and separately governed links; do not auto-create entities, Topics, claims, publication status or research scores from typography.
- At the start of a source, prefer **option A, one slim actionable anchored update strip**: newest real, authorized section revision in one line, with a bounded "+N" disclosure for other updates and a full historical list downstream under existing source/connections depth. On activation, focus/jump to exactly the changed section, briefly outline it without flashing and preserve Research Context / Exact Return after reload. Option B (updates hidden behind a single "what changed" button) is not the selected default.
- The source section itself is compact authored prose and media, **not a stack of oversized standalone cards**. *(21.12.2026: §14.17 מרחיב זאת לכל האתר — מרחב פתוח כברירת מחדל.)* Depth is progressive and context-aware: source/claim, proven calculation and method, Finding, Topic link, video/image and provenance remain visibly distinct. Gold/Diamond, quality, strength and contextual relevance are separate axes. Show directly relevant source connections even when their strength score is lower; never label unmeasured zero as measured weak or a candidate as verified.
- An update is visible as "new" only when the canonical source/segment identity, meaningful change and allowed revision/version are supported by the proper owner and access rules. posts.modified alone, a cover derivative or a heading ID alone never certifies **which** unit changed. Seen state must distinguish later revisions of the same section. Missing history → honest fallback, not fabricated news. A second projection on Home, World, Topic or Number links to the **same** authorized source fragment, not a duplicate research object; never expose restricted/candidate research through a public preview. *(Superseded in part 12.11.2026 by §8.3: a candidate whose `privacy_scope` is `public` is shown, labelled «טרם אומת»; restricted research — private, `public_candidate` outside its dossier policy, `person_only` — stays hidden.)*
- On mobile and desktop use concise semantic headings, thin borders, readable text and controls ≥44×44px. A subtle ≤2s focus outline after an explicit jump may be used; reduced-motion removes nonessential movement. Do not append updated units mechanically to the bottom of the source and do not displace the reader's active position.

**Owner routing:** project_codex.publishing_conventions for authored Post/source, Research Intake + research_object_identity_invariant_law for occurrence/fragment provenance, reality_graph_law for relations, and Experience/System Frame for these **presentation projections**. Tests/rollout under the existing G4 Posts-first + cross-surface Golden, not a new Golden or independent editor.

### 8.2 Balanced RTL composition · Human Gate ZURIEL · 26.10.2026

RTL controls reading direction, logical order and the start edge of Hebrew copy. It does **not** authorize pinning the whole page, its primary content plane, cards or module navigation to the physical right side of the viewport.

- Every ordinary 2029 content surface uses the existing centered, bounded content plane with balanced logical gutters. Implementations consume the shared System Frame/layout owner and logical CSS properties; they do not create a page-local shell merely to obtain centering.
- Hebrew prose, labels and scan-heavy lists remain `text-align:start` inside that plane. The outer wrapper, card grid and module composition remain visually centered and width-balanced. Applying `text-align:start`, `justify-items:start` or `direction:rtl` to an outer layout in a way that leaves an unexplained dead field on the opposite side is a contract violation.
- Surface identity headings, module switchers and primary action groups may be centered or symmetrically distributed when they orient the whole view. Long prose and ordinary link lists are not centered for decoration.
- Personal Area, My Page, profile/settings, Messages, My Research, saved Raziel conversations and progress surfaces are one explicit acceptance family for this rule. Message/thread rows may align by sender semantics, but their containing reading plane remains centered and usable.
- At 320px and 390px the composition becomes a near-full-width stack with balanced inline padding. It must not collapse into a narrow right-hand column, require horizontal panning or hide controls behind the logical start edge.
- Intentional asymmetric product chrome is exempt only where this contract defines it explicitly (for example the global navigation rail and contextual Companion). Such chrome must not displace the primary content plane into an accidental right-pinned layout.

This is a composition rule, not a command to center every Hebrew sentence. Page centering and text alignment are separate decisions and must be tested separately.

*(19.11.2026: §14.3 extends this rule with explicit centering of cards and action groups and an alignment table; where they differ, §14.3 governs.)*
*(3.12.2026, branch-only: §14.14 extends the Posts alignment below with alignment by rendered width and live content units.)*

**Posts alignment · Human Gate ZURIEL · 31.10.2026:** approved for the existing Post surface: the primary Post title is centered; article subsection headings and ordinary explanatory paragraphs align to logical start (right in Hebrew). Short gematria-box headings and separated equations are centered. A short standalone quotation or emphasis may center deliberately; a poem or intentionally short-line composition may retain its authored alignment. The bounded reading plane and its section navigation stay centered with balanced gutters. This presentation rule does not rewrite authored wording, source locators or calculation semantics, and does not authorize changes to shared chrome or other surfaces. Apply it through the existing Post styles after checking explicit semantic exceptions, rather than rewriting stored article HTML.

### 8.3 תוכן גלוי לפני כניסה · Human Gate ZURIEL · 12.11.2026

**כלל ברזל.** כל מחקר, תמונה, מוצר, פוסט, סרטון או פריט תוכן ציבורי ניתן לצפייה ישירות במקום שבו הוא מופיע, עוד לפני הכניסה לדף הפריט. לחיצה מרחיבה, מגדילה או פותחת לעומק — היא אינה תנאי בסיסי לצפייה בתוכן. הכלל חל על העולם, «עכשיו», פוסטים, גלריות, מחקרים, מוצרים, דף המספר וכל תצוגה ציבורית רלוונטית, במחשב ובנייד.

- **תמונה:** תצוגה מקדימה אמיתית של התמונה עצמה (הקובץ או נגזרת שלו), לא אייקון, שם קובץ או כותרת בלבד. תמונה שאינה נטענת מוסתרת או מוחלפת במצב כן; היא אינה נשארת ריבוע שבור.
- **מחקר / ממצא:** הכרטיס או התצוגה המקדימה מציגים תוכן משמעותי — נוסח הממצא או תקציר אמיתי שלו, המקור והמדיה הזמינה — בלי שהקורא נדרש ללחוץ «הצג» כדי לראות שיש בכלל תוכן. רשימת ממצאים נטענת מעצמה כשהיא נראית.
- **מוצר / ספר:** תמונה, שם ומידע מרכזי (מה הוא, מי, מצב זמינות) לפני הכניסה.
- **סרטון:** תמונה ממוזערת אמיתית ותצוגה מקדימה זמינה (נגן שנפתח במקום, או poster של הקובץ). מסגרת ריקה או קישור טקסט בלבד אינם תצוגה מקדימה.
- **כל פריט:** פריט שמופיע ברשימה חייב להיפתח — אין קישור מת, יעד שמחזיר «לא נמצא», כרטיס ריק או תמונה שבורה. פריט שאינו זמין לציבור אינו מופיע ברשימה הציבורית מלכתחילה.
- **הדרגתיות** (§8) חלה על **העומק** — מקורות נוספים, חישובים, היסטוריה — לא על המבט הראשון בתוכן עצמו.

**ממצאי מחקר ציבוריים · «טרם אומת».** כל ממצא ש־`privacy_scope` שלו `public` פתוח לצפייה בעולם בלי אישור פרטני. הוא נשאר במעמדו המחקרי המקורי: ממצא שלא עבר את השער האנושי (מעמד `candidate`) מוצג עם התווית «טרם אומת»; ממצא מאושר או קנוני שומר על תוויתו. התצוגה אינה מקדמת מעמד ואינה כותבת אותו; משמעות צירי האמת (סוג, אימות מנוע, ממשל, פרסום/גישה) נשארת בבעלות `truth_axes_foundation_law` ואינה מועתקת לכאן. סדר: ממצאים מאומתים קודמים, וממצאים «טרם אומת» באים אחריהם לפי אותו סדר קיים — ריבוי מועמדים אינו דוחק ממצא מאומת. מסכים שהם בחירה מאושרת במכוון (Golden/קנוני, חותם «אומת», `humanApproved` בעדשת ההתכנסות, דוגמאות הלימוד של בית המדרש, מפת הקשרים) שומרים על השער שלהם. כרטיס שיתוף של ממצא «טרם אומת» נושא את התווית ואינו נכנס לאינדקס. **האוצר של כל חוקר (ZURIEL, 29.12.2026 · יומן `88fc9ddd`):** בראשו גילויי הדגל החזקים ביותר, אחריהם הגילויים החדשים, ובהמשך האוצר המלא עם סינון והעמקה. בתוך כל חלק נשמר הסדר שלמעלה. גילוי דגל אינו מעמד אמת ואינו פותח הרשאה.

**פרטיות.** הכלל אינו חושף מידע אישי: `private` ו־`person_only` נשארים מוסתרים, `public_candidate` נשאר בכפוף למדיניות התיק הקיימת, ואין מזהים או פרטי קשר של תורמים בפלט הציבורי.

**בעלות ויישום.** הכלל נאכף ב־primitives הקיימים (כרטיסי העדכונים בעולם, כרטיסי הממצאים המשותפים, כרטיס הסרטון המשותף, כרטיסי הגלריה והפוסטים) ובעוזר התווית הקיים `researchPublicStatusPresentation` (`src/lib/research/researchObjectPresentation.js`). אין חוזה תצוגה נוסף, מאגר או פיד חדש. בדיקת הקבלה: `scripts/test-content-visible-before-entry-e2e.mjs`.

## 9. Migration
- 2029 migrates through shared tokens/components first.
- [Historical] Legacy was retired on 5.11.2026; there is no Legacy redesign pass.
- `src/theme.js` is a documented removal residue awaiting ZURIEL's decision (REMOVAL.md); new 2029 visual semantics come from paletteTokens2029.js + designTokens.js.
- `chromeTheme.js` was removed on 5.11.2026; do not create a second chrome palette.
- The existing theme store is extended, never forked.
- Research truth/calculation owners are untouched by visual migration.

## 10. Hero / Intro Projection Contract

Hero is a projection, not a new system, store or media owner.

### 10.1 Where Hero is appropriate
- **Home:** media-led Hero is allowed and preferred when there is a strong current story/image/video.
- **Post:** story/media Hero is allowed when the post has canonical media; otherwise use typographic presentation rather than inventing imagery.
- **Journey / major experience:** spatial Hero is allowed when spatial presentation materially serves the experience.
- **Number:** no generic system Hero. The number/expression itself is the focal identity.
- **World:** no large generic Hero. Use a compact Surface Intro only.
- **Heichal:** no large generic Hero. Use a compact Entry/Research intro only.
- **Topic / Books / tools:** default to compact or no Hero unless the surface has a specific approved reason.

The system must not force a large decorative Hero onto every route.

User-directed refinement, 9 October 2026: the shared page title strip stays narrow
on desktop and mobile, including Home and Journey. Its 44px identity uses the same
SVG family as navigation; retained decorative rings fit inside the small identity
area and do not orbit continuously. Title and lead remain live, wrap naturally,
and have no fixed height or truncation. A meaningful media/spatial Hero may still
appear in the page content under the existing media and provenance rules below.
Hover, keyboard focus and press/release use bounded feedback, with both motion
preferences respected. Large Signature icons reuse the same geometry with CSS
depth; no GPU renderer is needed for ordinary interface icons.

### 10.2 Canonical Hero projection types
Only three visual projection types are recognized:
- `media` — canonical image/video is the focal layer.
- `spatial` — bounded motion/depth/orbit for Journey or exceptional immersive experience.
- `typographic` — live title/lead/signals when no canonical media is appropriate.

Compact Surface Intro is not a fourth Hero type; it is ordinary System Frame orientation.

### 10.3 Canonical slots
When Hero exists, it consumes bounded slots:
- media asset reference;
- focal point / safe crop;
- eyebrow;
- live title;
- live lead;
- signals / numbers;
- one primary action;
- optional secondary action;
- optional canonical Brand lockup;
- media provenance / source identity where applicable.

Title, lead, numbers and actions remain live accessible UI. Required text is not baked into generated imagery.

### 10.4 Media and Brand ownership
Hero never invents a page-local media store or hard-coded image URL owner.
It consumes existing canonical media/provenance owners and canonical Brand assets.
If suitable media is unavailable, projection falls back to typographic/compact presentation rather than manufacturing unrelated imagery.

The protected SOD1820 Crown + Hebrew wordmark is consumed only through Brand Core. No page may substitute an arbitrary logo asset or retype/redraw the protected wordmark.

### 10.5 Motion / visual density
Spatial/orbit/particle presentation is exceptional, not default decoration.
Use at most one meaningful ambient motion focus per view.
Prefer transform/opacity motion; preserve reduced-motion behavior.
Large blur/backdrop/shadow stacks must not be multiplied merely for spectacle.

The content remains the hero of information-dense surfaces.

## 11. Global Chrome / Mobile Projection

Global Chrome is owned by the existing System Frame. No page creates its own topbar, global navigation drawer or mobile chrome owner.

### 11.1 Mobile topbar
The persistent mobile topbar is intentionally minimal:
- inline-start / RTL right: one global navigation trigger;
- center: current surface identity (`SOD1820 / surface`) without deep subject breadcrumb;
- inline-end / RTL left: Search and My Workspace only.

Exact Return and Issue Report remain available but do not occupy permanent mobile topbar space; they project into the mobile navigation sheet or contextual surfaces.

Minimum control target remains 44×44px. The mobile topbar target height is approximately 56–60px.

### 11.2 Mobile navigation sheet
The sheet is the mobile projection of the same global navigation tree used by desktop.
Rows use icon + live label. It is not a feed and does not add arbitrary thumbnails.
Secondary utilities may include Exact Return, My Workspace and Issue Report.

Theme control is now wired directly to the existing canonical `themeMode.js` store and may appear in Global Chrome as `יום | קלף | לילה`. Language control remains deferred until its canonical control is wired. Fake or locally-owned controls are forbidden.

### 11.3 Page Map relationship
The floating Page Map stays separate from Global Navigation:
- Global Chrome answers **where can I go in the product?**
- Page Map answers **where am I inside this surface?**

On mobile the Page Map should use a compact one-row projection and a thin progress indicator so Header + Page Map do not consume the first viewport.

### 11.4 Motion
Chrome motion is choreography, not decoration:
- immediate control response;
- bounded 180–420ms rail/sheet reveal;
- slow ambient Brand motion may continue independently;
- reduced-motion disables nonessential transitions/animations.

### 11.5 Brand lockup placement
The full approved Crown + Hebrew wordmark lockup may appear only in deliberate identity moments of Global Chrome:
- the persistent desktop Topbar owns the single visible full Brand lockup for ordinary desktop product views;
- the mobile Navigation Sheet may show the full lockup as its bounded identity moment;
- Home / approved media-Hero identity moments may use the lockup when composition allows without competing with Global Chrome.

The desktop Right Global Rail does **not** repeat a second full lockup. Its expanded top is a quiet functional navigation identity/header using live UI typography plus restrained Brand Atmosphere only. When the rail collapses, the header contracts to a neutral Home/navigation affordance. Crown-only projection remains forbidden.

The lockup is consumed through one centralized Brand asset pointer. Page-local logo URLs, crops and redraws are forbidden.

### 11.6 Theme tuning
The three user presets are live product controls now:
- יום → `light`
- קלף → `parchment`
- לילה → `dark`

The selector consumes the existing theme store and existing Design V2 palette owner. Changing colors later edits semantic palette roles at the owner, never per-page theme CSS.

The Bottom Command Island remains a separate Path/Action owner and is not redesigned by this contract section.
### 11.7 Final Global Chrome V1
Desktop Global Chrome is one persistent System Frame composition:
- **Right Global Rail:** sticky for the full viewport; expanded and collapsed states animate through one owner.
- **Topbar:** compact full Brand lockup, current surface identity, one Search / Command pill, contextual utility icons, and My Workspace projected as the authenticated user avatar.
- **Mobile:** the same navigation tree projects into the Navigation Sheet; the persistent topbar stays minimal.

Right Global Rail naming is canonical:
- בית
- העולם
- היכל
- פוסטים
- מסעות
- קהילה
- דף המספר
- ספרים ומקורות
- ELS

`דף המספר` is the canonical global label. Generic `מספרים` is not a Global Navigation label.
Because the live route is `/2029/number/:value`, selecting `דף המספר` without a value opens the canonical Search / Command projection rather than inventing a fake root route.

Desktop Brand hierarchy is singular: the Topbar owns the persistent full approved Brand lockup. The expanded Right Global Rail must not repeat it; its top is a quieter functional navigation header with restrained Brand Atmosphere. The collapsed rail uses a neutral Home/navigation affordance and must never create a crown-only logo.

> CHANGE-RECORD: 27.11.2026 · Human Gate ZURIEL (anchor the gematria display unification in the existing contracts) · pointer to `docs/g3-gematria-presentation-contract-v1.md` § 12; no other rule of this contract changes.

A gematria calculation (the steps, the triangle, the ledger, the composition of a method) is drawn only by the canonical stage defined in `docs/g3-gematria-presentation-contract-v1.md` § 12 (ZURIEL 27.11.2026): one stage for every consumer, the engine's numbers only, Royal buttons (`.r29-btn`), no horizontal overflow at 390px. A surface never adds its own renderer for a trace.

Global rail expansion preference may persist locally as a presentation preference. This does not create a new navigation store or product-truth state.

### 11.8 One Companion, contextual Projector, one bottom Command Island · Human Gate ZURIEL · 12.10.2026

- **Right side (RTL):** one existing global navigation rail. **Left side (desktop):** the existing CompanionPanel2029 is one capsule with **עדכונים | הקשר** (Updates | Context), compact/peek/pinned **[מוחלף חלקית ב־§14.16 סעיף 2 מרגע האישור: עדכונים יוצאים מההקרנה השמאלית ונשארים ב"עכשיו"]**; Home favors Updates and a focused source favors Context, without forcing away a manually chosen tab.
- The **Golden Projector** is contextual depth **inside** the existing SurfaceContextRail2029/Contextual Inspector, not another rail, map, store or independently owned source reader. Public viewers see only authorized public projections. The current experimental "מנהל / ציבור" compare layer is admin-only and scoped to its governed pilot (Posts 5112/92); approving this composition does **not** authorize expanding its reader or public access.
- The existing authorized World/source-arrival projection is shared across the desktop Updates tab and the mobile Now/Attention sheet; one frame-level reader and one seen/arrival identity, not two differently sorted "what's new" feeds. New authorized source events are not proof/quality/strength; editorial Gold/Diamond and research candidates remain distinguishable and private/candidate material never enters public feed or persistent shared Research Context.
- **Bottom:** keep exactly one SystemFrame2029 Command Island for Path, context/actions, Now and Raziel (center). *(19.11.2026: the island is one bar that expands upward with entries כאן · שיתוף · רזיאל · עכשיו · עוד — §14.5 and System Frame addendum §10.12.)* Where actual Post/Topic sections and the active section are available, an optional slender progress cue belongs **within its existing context trail**, opening the existing Page Map/Context sheet; never add a competing fixed floating bar. With no real sections, omit semantic progress/markers rather than guess. Do not replace global navigation with the bottom trail. *[עדכון 28.12.2026: סדר הסרגל התחתון הוא כאן · גימטריה · רזיאל · עכשיו · עוד (§14.16). הסדר מ־19.11.2026 שבסעיף הזה הוא היסטוריה. עדכונים מוצגים ב״עכשיו״ בלבד, והלוח השמאלי מציג הקשר. שאר הסעיף נשאר.]*
- Mobile already has Now/Attention and Context sheets; avoid feed-chip / context-cue / two-row dock overlap at 320/390px, respect safe-area and keyboard. Desktop pinned rail must not squeeze content; slim/peek recovery remains. All controls ≥44×44px, 3 presets **יום | קלף | לילה**, RTL/LTR, accessible names/focus, reduced-motion, source RLS and exact return must pass real browser acceptance.

**Current delivery boundary (not a release assertion):** shared-rail implementation lives in PR #1044; compact Post work in PR #1039; source-native fragment update fanout is an outstanding G4 owner-adapter. Human approval here selects the design **only**. The Roadmap/Owner Index point to these existing owners, not to a new Component/Rule engine.

## 12. Acceptance

קבלה טכנית וקבלה חזותית נדרשות בנפרד. יש להשוות לייחוס המאושר ביום, בקלף ובלילה, ברוחבי 320, 390 ו־1440 ובכל רוחב נוסף שנדרש במקור. יש לבדוק הופעה ראשונה, מצב טעינה, הפעלה, תנועה וחזרה. שיפור זמן אינו מתיר גרסה מצומצמת, הסרת תוכן ציבורי, החלפת אנימציה או פגיעה בנגישות, בקישורים וב־SEO.
A 2029 visual-foundation change must prove:
1. same semantics in all three presets;
2. no horizontal overflow at release mobile widths;
3. readable Hebrew and focus states;
4. reduced-motion compatibility;
5. no truth/status meaning encoded only by decoration;
6. historical (WordPress-era) posts are not mass-restyled accidentally (former wording: «Legacy routes are not mass-restyled accidentally» — no Legacy routes remain since 5.11.2026);
7. no new palette/theme store or page-local color owner.
8. the primary content plane is centered with balanced inline gutters; RTL text alignment has not pinned the whole composition to the right;
9. Personal Area, My Page, Messages and My Research are checked as a shared visual family at 320px, 390px, 768px and 1440px, with screenshots or browser geometry proving no unexplained opposite-side dead field or narrow right-hand column.
10. content is visible before entry (§8.3): on every public surface it touches, at desktop and phone width, an image shows its real loaded preview, a video shows a thumbnail/poster, a research card shows its text and source without a click, every listed item opens, and a public research finding that has not passed the Human Gate shows «טרם אומת» — proven by `scripts/test-content-visible-before-entry-e2e.mjs` (and its unit companions), never by inspection alone.

<a id="visual-quality-floor"></a>

### 12.1 רצפת איכות חזותית ומניעת נסיגה · החלטת ZURIEL · 1.12.2026

הדרישה חלה על כל משטחי 2029, על תוכן שמשנה תצוגה ועל כל מי שמכין שינוי. מסירת הקבלה הקיימת משווה את המועמד לייחוס המאושר של משפחת המסכים באותה ערכה, באותו רוחב ובאותו מצב פעולה. מתעדים מקור, גרסה, מסלול, מצב וצילומים. כשאין ייחוס מקובל למשפחה, מביאים לבעל התחום מועמד לכיול ושומרים אותו במעמד מועמד עד להכרעה.

המועמד שומר על ההיררכיה, ההמחשות, העיטור, הסימטריה והקומפקטיות שמקלים על גילוי וקריאה. החלטות על קומפוזיציה, קיבוץ, קצב והצגת הסיפור נתונות לעורכים בהתאם לתוכן. רכיבים, צבעי תפקיד, טיפוגרפיה, סרגלים ופעולות באים משפת Royal הקנונית. הצבע שומר על משמעות האימות והנגישות.

שער הקבלה בודק תפקוד, חפיפות, מרווחי עיטור, ניגודיות, סדר המחשות ותקינות מדיה. בהשוואת הצילומים מקבלים גם את ההיררכיה, העושר, המעבר לעומק והקריאות. בדיקות המהירות, הפוקוס ודרישות משטח נוספות ממשיכות בשעריהן. צילומי ייחוס שקיבלו אישור נשמרים דרך [מסירת הצילום הקיימת](docs/site-check-2029.md#visual-handoff) ומקושרים ביומן.

הקבלה נסגרת כשההשוואה קובעת שהאיכות נשמרה או השתפרה ומציינת את הראיה ששימשה להחלטה. בשינוי לפריט קיים נבחנים גם היחידות וההמחשות שהפריט כבר מציג. בפריט חדש הייחוס המשפחתי קובע את איכות הקריאה; סוגי ההמחשות, אופן הסידור ומספר היחידות באים מן התוכן. קבלת פוסט משייכת את ההשוואה לגוף ולשער שנבדקו בפועל.

האזור האישי הוא הייחוס לשפת Royal לפי §14.1. ״שינה, שפה וסימטריה״ (5151) הוא מקרה הכיול לעושר המחקרי בפוסטים. חפיפות וניגודיות לא תקינים מסומנים בתצלום הייחוס כליקויים לתיקון. בבית, בעולם, בצפנים ובמספרים בוחרים את הייחוס דרך קבלת משפחת המסכים הקיימת.

#### 12.1.1 נאמנות לייחוס אינטראקטיבי מאושר

לפני מימוש ממפים בעלות, תלויות ויכולות קיימות לפי מסמך 30. [תפקיד האמנות והחלופות: §14.20 סעיפים 3 ו־5 קובעים; Product Design מוביל, וחלופה מוצגת רק כשיש בה שיפור ממשי] לפי הצורך משתמשים ב־Product Design ב־Work לתכנון, לביקורת או להצגת שלוש חלופות, וב־MagicPath לאינטראקציה מורכבת. משתמשים בפרויקט הקיים 481004656454152192 וב־Royal Foundation. הבחירה בכלי תלויה במשימה. אין חובה להשתמש בשניהם.

בעל האתר בוחר ייחוס אחד בפריוויו מבודד. במסירת העיצוב הקיימת שומרים את קוד המקור והנכסים, הגרסה והגיבובים, מזהה הפריוויו, צילומים והקלטה של מחזור מלא, מצבי פעולה, רכיבים לשימוש חוזר, מקורות נתונים והקשר מחקרי. מסמנים נתוני הדגמה בנפרד. אישור הייחוס חל רק על המשטח שנבחר. תחולת סעיפים 14.12–14.15 נשמרת. הרחבה זו אינה משנה את דף המספר, את ההיכל או את מנגנון המספרים הלחיצים.

**מרגע שבעל האתר אישר יצירה, היא הייחוס החזותי והתפקודי המחייב למימוש, והמוצר הקיים הוא ייחוס טכנולוגי בלבד** (§14.20 סעיף 3). המימוש מחבר את המנועים הקיימים ליצירה ואינו כופה עליה את המראה הישן.

בעל המימוש משלב את הייחוס ברכיבים הקנוניים לפי Foundation → Projection → Experience ומשתמש בקוד המקור ככל שאפשר לשלבו בבטחה. שימוש חוזר בטוח בקוד התצוגה, בנכסים, בתנועה ובאינטראקציות המקוריים קודם לבנייה מחדש. לא מעתיקים את ה־HTML השלם של הפריוויו עם נתוני הדגמה, הרשאות מדומות או מנוע מקביל. כשנדרש, מתאימים רכיב קנוני בתיאום עם בעליו, בלי להכפיל אותו. שומרים על ההיררכיה, העומק, החומריות, התנועה, התזמון, התוכן, המקורות, הקרדיטים והפעולות. התאמות טכניות מותרות כשהתוצאה נשמרת. אין לקבע נתוני הדגמה כמקור מוצר או להקים מנוע, מאגר, גרף, חלונית או פלטה מקבילים. פער מהותי, לרבות החלפת סיפור מונפש בשורת טקסט, או סתירה לחוזה מתועדים עם חלופה ומובאים מראש להכרעת בעל האתר.

**השוואה מוקדמת בקליטה.** לפני שקולטים את יתר החדר משווים רכיב משמעותי אחד ומחזור פעולה שלם שלו מול היצירה, באותו ממצא ובאותו מצב, ברוחבים 390 ו־1440 ובשלוש התאורות. פער מתוקן או מובא להכרעה לפני שממשיכים. מרגע שיש פריוויו מחובר ממשיכים ממנו ככל האפשר, ולא בונים אבטיפוס מנותק חדש. חסימת גישה או חפיפת כתיבה עוצרות את השינוי ומדווחות. ההשוואה המוקדמת אינה מחליפה את הקבלה המלאה.

בקבלה הטכנית בודקים הרשאות, פרטיות, אמינות המקורות, נגישות, מגע, מקלדת, הפחתת תנועה, השהיה, פתיחה, חזרה מדויקת, תקציב הביצועים ו־CLS עד 0.1. בקבלה החזותית משווים את הייחוס לרכיב המשולב במועמד המדויק, עם נתוני אמת מורשים, באותו מסלול, פריט, רוחב, מצב ושפה. בודקים יום, קלף ולילה ברוחבים 320, 390 ו־1440, לרבות ניגודיות, חיתוך, חפיפה וגלילה. מצרפים את הראיות והפערים במסירת הצילום הקיימת. כשמצב מסוים חסר בייחוס מציינים זאת במפורש. אין דרישה לזהות פיקסל מול פיקסל.

שתי הקבלות נדרשות לפני שחרור. ראיה חסרה או פער מהותי שלא הוכרע עוצרים אותו. אישור עיצוב אינו מתיר כתיבה במוצר, מיזוג או פריסה. לאחר אישור החבילה המדויקת חלים נוהלי השחרור, הקנרית, הקבלה החיה והחזרה הקיימים.

<a id="room-review"></a>

#### 12.1.2 ביקורת חוויה עצמאית לפני קבלת חדר · Human Gate ZURIEL · 30.12.2026

ZURIEL (יומן `a601d13d`): «תנאי סף מחייב של ביקורת עצמאית על חוויית המשתמש לאחר עבודת Product Design ולפני קבלת כל חדר … אין לבטל יכולת קיימת ללא אישורי.» התנאי מצטרף לשתי הקבלות של §12.1.1 ואינו מחליף אותן. הוא חל על כל חדר בארמון, והראשון הוא הצופן.

1. **מתי.** אחרי שעיצוב החדר הושלם בפריוויו, ולפני שהחדר מוגש לקבלה. פריוויו מוקדם מותר להציג, ואז כתוב עליו "לפני ביקורת". תיקון תקלה, פרטיות או אבטחה בחדר קיים אינו הגשה לקבלה, ואינו מחכה לביקורת.
2. **מי.** שני מבקרים שלא עיצבו ולא בנו את מה שנבדק:
   - חוויה ומראה: `audit` של Product Design.
   - שימור התפקוד: Codex, מול שורות החדר במטריצת הקבלה.

   כשסשן של Work עיצב או סשן של Codex בנה, סשן אחר מבקר. כלי חסר מוחלף לפי טבלת הכלים של [Royal Design](docs/agent-workflows/royal-design.md) ונרשם. על העצמאות אין ויתור.
3. **מה נבדק.** שמונה שאלות, על הגרסה המדויקת שמוגשת, כאורח וכחבר, ברוחבים, בתאורות ובמצבים של §12.1.1:

   | נושא | השאלה |
   |---|---|
   | עומס חזותי | מה מתחרה על העין במסך הראשון, ומה מזה אינו משרת את הגילוי? |
   | עומס פעולות | כמה פעולות מוצגות יחד, ואיזו מהן ראשית? |
   | בהירות | האם מבקר חדש מבין איפה הוא ומה אפשר לעשות, בלי הסבר מבחוץ? |
   | היררכיה | האם הגילוי קודם, ואחריו ההמשך, המקור והכלים? |
   | פשטות | כמה צעדים עד הגילוי הראשון, וכמה עד הבא אחריו? |
   | יופי | צבע, אור, חומר והרמוניה, לפי התמונות ולא לפי בדיקה ירוקה |
   | שימושיות | משימה שלמה עד הסוף: גילוי, שמירה, רענון, חזרה למקום, תקלה |
   | נגישות | מקלדת, קורא מסך, יעד מגע, ניגודיות והפחתת תנועה |

4. **ארבע המלצות.** כל ממצא מקבל אחת: **להשאיר**, **להסיר מהתצוגה הראשית**, **להעביר לשכבת העמקה** או **להוסיף**. הממצא נוקב במזהה היכולת במטריצה. בהסרה מהתצוגה הראשית ובהעברה כתוב גם איפה היכולת תימצא ובכמה צעדים מגיעים אליה.
5. **שימור.** המבקר ממליץ ואינו משנה. "להסיר מהתצוגה הראשית" אינו ביטול: היכולת נשארת, נקראת בשמה ונבדקת. ביטול יכולת נעשה רק באישור מפורש של ZURIEL. מה שזז מוצג לו בקבלת החדר, בתמונות לפני ואחרי.
6. **רישום.** במטריצת הקבלה, בשורת החדר: הגרסה המדויקת, מי עיצב, מי ביקר, תאריך, תשובה לכל אחת משמונה השאלות, ההמלצות ומה נעשה בכל אחת. בלי רישום מלא החדר אינו מסומן כמתקבל. ביקורת שלא רצה, שדילגה או שנעשתה על גרסה אחרת אינה ביקורת. שינוי מהותי אחריה מחזיר לביקורת את מה שהשתנה.
7. **בתוך הקבלה הקיימת.** התנאי הוא חלק משערי הקבלה שכבר יש. הוא אינו מנגנון נוסף, אינו פותח סבב עיצוב חדש ואינו משנה את סדר התוכנית. ממצא שאינו חוסם נרשם בחבילה הקיימת שלו.

<a id="one-design-language"></a>

#### 12.1.3 שפה אחת לכל סשני Product Design · Human Gate ZURIEL · 30.12.2026

חל על כל סשן Product Design, קיים ועתידי, בכל סביבה (יומן `a601d13d`).

1. **אותה שפה.** החוזה הזה ו־[Royal Design](docs/agent-workflows/royal-design.md). לסשן אין שפה, פלטה או כללים משלו.
2. **אותם רכיבים.** Royal Foundation. צורה חסרה נכנסת כווריאציה או כהרחבה לפי §14.17 סעיף 6א, ולא כהעתק בפריוויו.
3. **אותה מעטפת.** המעטפת של המוצר (§14.16). פריוויו אינו מצייר כתר, תפריט, טיקר או סרגל משלו. פריוויו שנבנה מחוץ לקוד המוצר מציג את המעטפת של גרסת הייחוס ומסמן מה בו הדמיה.
4. **אותה גרסת ייחוס.** שורה אחת ביומן, במשימה `DESIGN_REFERENCE_337`: ה־SHA של `main`, הסעיפים שבתוקף, והייחוס המאושר של כל חדר. השורה האחרונה היא הקובעת. מנהל השחרורים מעדכן אותה אחרי שחרור או אישור שמשנה מעטפת, רכיב או חדר. סשן מצטט את מזהה השורה ב־BEFORE שלו ובשדה `decision` של `DESIGN_2029`. מי שעבד על גרסה ישנה מתיישר לפני שהוא מציג.
5. **תיאום ביומן.** לפני העבודה קוראים מי מחזיק בחדר, ורושמים חדר, גרסת ייחוס ומה לא ישתנה. מעצב אחד לחדר בכל זמן. אחריה רושמים AFTER. הרישום פסיבי ואינו מפעיל סשן.
6. **שפה אחת אינה מראה אחד.** האופי האמנותי של כל חדר נשמר (§14.17 סעיף 2).

## 13. Action adjacency — a control and the text beside it · Human Gate ZURIEL · 5.11.2026

Defect class: a button followed directly by a link or text ("הרשמה לעדכוני האתר" then "פרטיות") rendered with no
gap, because the two were bare siblings separated only by whitespace. This is fixed once, in the contract, so it cannot
return when another button is added.

1. **One primitive owns the gap.** Any control (`button`, `.sod29-action`, `[role=button]`, or a link styled as one)
   that has a link, label or note next to it is placed with that neighbour inside one `.sod29-action-row`
   (`display:flex; flex-wrap:wrap; gap: var(--s29-action-gap)`, default 12px; 8px between wrapped lines).
   The gap is a token, never a one-off margin, `&nbsp;` or whitespace.
2. **Targets.** Direct children of the row keep a 44px minimum height; wrapping to a second line is allowed, overflow is not.
3. **Legacy safety net.** The shared stylesheet also gives `button.sod29-action` / `a.sod29-action` followed by a bare
   link/button the same inline gap, so old markup is not left glued together while it is migrated. New code uses the row.
4. **Automated check.** `test/action-adjacency-2029.test.mjs` fails the build when (a) the primitive or its token is
   missing/under 8px, (b) a `.sod29-action` button is directly followed by a link/button in JSX without the row wrapper,
   or (c) the shared newsletter and footer render bare control+link siblings. A new button next to text therefore fails
   before review, not after ZURIEL notices it on the page.
5. A change that adds a control beside text cites this section in its handoff; it is not a visual-owner change and does
   not alter thresholds, gates or presets.

## Top bar — crown at the centre, dark glass, rounded arc · 5.11.2026

ZURIEL asked for this bar and approved its look from a standalone preview; it was integrated into the single System Frame as one final design (no draft switch, one stylesheet: `systemFrame2029-topbar-crown.css`; contract: `test/topbar-crown-2029.test.mjs`). Presentation only: no threshold, budget or baseline changes; CLS stays ≤ 0.1.

- **Bar.** 64px flat bar in every theme. Its glass is a separate `::before` layer with `blur(18px) saturate(1.3)`: dark = `panel` at 72%; light and parchment = `rgb(16 11 28 / .90)`, and on those themes the bar and its ☰ button take the dark palette (ink `#f5f5f0`, muted `#c6c6c1`, panel `#17120e`, gold `#f9ba3f`, line-strong `rgba(212,175,55,.38)`, accent text `#a8c7ff`, focus ring `#69ded7`). A `backdrop-filter` on the header itself is forbidden (it hides the page from the children).
- **Crown.** The approved lockup, whole (`BRAND_LOCKUP_NAV_2029`), never cropped or recoloured, centred with `left: 50%` (never `inset-inline-start: 50%` in RTL), 100px desktop / 84px to 980 / 72px to 340. No bright glow behind it, only a dark halo (`drop-shadow(0 0 9px rgb(0 0 0 / .6)) drop-shadow(0 3px 6px rgb(0 0 0 / .45))`). The crown link is the home link; the menu entrance is a plain ☰ on the start side.
- **Arc and line.** A rounded arc under the verse, 320x62 (250x54 to 980, 220x48 to 340), the same glass as the bar (an SVG line plus a masked glass layer). One 2px line for bar and arc, no fading ends, 3px overlap at each joint; the gap under the arc is a mask (not a gradient) so the fill continues beneath it, and `@property --s29-gap` makes the gap animate smoothly.
- **Scroll.** Over 48px (back under 10px) the arc folds away, the line goes straight and the crown settles inside the bar (scale .62 desktop / .7 phone). Reading progress: `--s29-read` on `<html>`; the line fills from the start side in `#7fe7ff` and the arc turns the same colour past 50%. One passive capture-phase listener (it also hears a page that scrolls inside its own region), one `requestAnimationFrame` per frame.
- **Layout.** Three equal zones, so the crown is the page centre (collapsed rail: the bar runs over the 72px rail column, `margin-inline: -72px 0; padding-inline: 78px`). On desktop the theme choice is one 44px control; under 620px it lives only in the drawer *(superseded by §14.8, Human Gate ZURIEL · 19.11.2026: on phones the bar shows the theme choice named in Hebrew where search was)*; under 340px the "where am I" line is hidden. Targets are at least 44px. `prefers-reduced-motion` and `prefers-reduced-transparency` (solid fallback) are honoured.
- **What the bar costs below it.** The header reserves `--s29-bar-reserve` (the arc's depth + 6px, 68px on desktop) so nothing is covered and nothing shifts. A sticky post or topic context rail that has not pinned yet therefore rests 184px below the top (64 bar + 68 reserve + 52 stage padding; it was 130px under the previous 56px bar), and its height budget follows the bar through `--s29-rail-natural-offset` (bar + reserve + 72px = bar and reserve plus the stage padding and a 20px margin), so it ends above the floating bottom bar from any resting position, pinned or not (Release Visual Gate: Bennett, desktop). A new height budget that assumed the old bar must read the same token.
- **Verified in a real browser** at 1440, 1024, 768, 390, 360 and 320 in dark, light and parchment, at the top and scrolled (36 cases): crown centre = bar centre (0px), no horizontal scroll, line rows exactly 2px on both sides of every joint, every control at least 44px, ESC closes the drawer and returns focus to ☰, the theme choice survives a reload. The cleaned stylesheet renders byte-identically to the reviewed draft in all 36 header captures.

## Navigation icon family — approved 8.10.2026

Global navigation and the research action island consume `NavigationIcon2029` as their shared decorative SVG projection. Controls retain their existing accessible names, labels, routes and owners. Icons use a 24×24 viewBox, 1.8px rounded strokes and semantic currentColor; minimum touch targets remain 44×44px. Home, globe, simplified gateway, document, 123, open book, journey, people, search, clock, tools, action and return share consistent geometry. ELS uses a 3×3 matrix with the three diagonal cells highlighted; no microscopic letter text. User avatars and Raziel keep their canonical identity components.

Ordinary icons use theme text; selected controls consume the canonical accent. Sapphire/gold remain Brand atmosphere. Motion is bounded interaction feedback (180ms press/hover; a finite 320ms pointer pulse that also works on touch; ELS diagonal response up to 480ms), with no permanent loop. Both operating-system and frame reduced-motion preferences disable decorative motion. Mobile navigation retains visible live labels; collapsed desktop retains accessible names/tooltips.

**Addendum — 5.11.2026: one symbol per destination (proposed in the contracts pull request; pending ZURIEL's visual approval).** Every global navigation destination names its own symbol (`symbol` on the item in `SystemFrame2029.jsx`), and no two destinations of the same rail share one. A live scan of the rail found the calculator and the Number page both drawn as "123", Books and Beit Midrash both as the open book, the World and the site map both as the globe, and Community, "Updates by mail" and "Privacy" all as the generic tools grid: their text glyphs were shared or missing from the glyph table, and the component fell back to the tools grid without marking it. The family gained five navigation shapes in the same 24×24 / 1.8px / `currentColor` language — `calculator`, `study` (Beit Midrash: a Torah scroll), `map`, `mail`, `privacy` — for 49 catalogued shapes; existing silhouettes are unchanged. A text glyph is a compatibility input only: an unmapped glyph, an unknown name or no input renders the tools grid and now carries `data-icon-fallback`, which it did not before for glyphs. `test/navigation-symbols-distinct-2029.test.mjs` reads the four navigation lists from the frame, renders every item through the real component and fails on a missing, uncatalogued, aliased, shared or fallback symbol; it runs in `release-contracts-2029` (`.github/workflows/live-contracts-2029.yml`).

### Compact research introduction implementation
World, Heichal, Topic, Books, ELS and Calculator use the shared compact System Frame intro (explicit none remains none). Existing copy stays live and unchanged. A 44px identity tile consumes the navigation SVG family beside a 24–30px heading; no orbit/rings, fixed height, truncation or large decorative media. Content follows directly. Day/Parchment/Night consume semantic panel/text/accent roles. One-shot entry (280ms copy, 420ms icon, 620ms fading edge light) honors both reduced-motion preferences. Home, story media and Journey retain their separate approved Hero behavior. The topbar preserves orientation when the intro scrolls away.

### Number method learning and Spatial M3 continuation — implementation projection

Branch implementation, 9.10.2026; extends the existing Experience/Method Registry/engine owners and `spatial_research_runtime_vision_v1`. The M0–M3 lineage through `ce4858a2` is reconciled with current main. Its historical V1 addendum remains provenance; V2 controls palette, typography, icons and motion. This section does not activate a new method or publish an engine/source definition.

- Number page and contextual Number drawer use the same inspector, method list and trace presentation adapter. Learn explains the current expression using the existing registry definition, engine-supplied steps, component dependencies and separately labelled interpretation. Number entry orientation uses the existing Learn runtime.
- Letter/substitution ledgers, adjacent differences, cumulative prefixes (per-word and full phrase, including reverse order), position weights and composite traces have explicit presentations. Composite component order and identity are preserved. Missing values remain missing; zero is displayed only when supplied. Context-required methods never expose an unactivated numeric result.
- A verified result alone is insufficient for step rendering: expression, method, verification and the required step shape must agree. Unknown or incomplete shapes keep an explicit fallback. Presentation never invents a numeric intermediate, result, source attribution or method identity.
- Milui variants share the existing Letter Anatomy projection. Current spelling metadata, including illustrative second-level spelling, remains `ui_transitional_unverified`: numeric parity does not confer spelling authority. A future canonical spelling field requires the existing engine/Registry owner; this implementation makes no live RPC or formula change.
- The bounded 2D method stage and existing lazy S4 renderer consume the same 27 M3 vector assets. Codepoints remain identity; geometry remains representation. The manifest's `SOURCE_GAP` source gate remains unchanged. Selection of this implementation lineage does not silently approve a new canonical font or logo.
- `NavigationIcon2029` owns shared vector geometry. ResearchIcon is a compatibility wrapper; SignatureResearchIcon adds bounded CSS depth from the same geometry. Existing navigation silhouettes remain intact. No independent large-icon drawing set or perpetual decorative animation.
- Default explanation remains S2; the inherited Mistater S4 action is explicit and lazy, uses the same scene/sockets/trace and returns to the static view on failure. Both reduced-motion settings apply. General method coverage does not imply every method has a GPU renderer. Corpus-wide ELS SVG/atlas work remains separate and requires measured performance; no per-letter Torah DOM rollout.
- Acceptance covers real engine trace shapes, contextual/null/stale negatives, method switching, desktop/mobile, all three presets, reduced motion, SVG lineage and the lazy S4/fallback boundary. A local tested branch is not a merged or live release.

### Shared content color/action projection — 10 October 2026

User-approved color-role mapping extends the same V2 palette: Day/Night borders
become less chromatic; primary numeric identity remains indigo, discovery uses
its existing cyan (warm discovery in Parchment), and spatial Signature icons use
secondary violet. Shared content actions use the same NavigationIcon2029 geometry:
share, copy, save, check and add. Social channel marks retain CHANNELS brand identity.
V2 successText/dangerText live in paletteTokens2029.js (formerly palette.js); success color requires a successful
copy or save outcome, with text and accessible status retained. Save state denotes
an item in the existing research library, not publication or cloud-sync completion.
The original ShareActions and ResearchProvider remain behavior owners. The former Legacy
QuickActions/DocActions were removed on 5.11.2026; this bounded 2029 projection is the active one.


## Royal color and shared press refinement · 10.10.2026

ZURIEL approved the reviewed royal-color direction and requested touch feedback in bars.
EXTEND_EXISTING: this updates V2 references, not Brand artwork or a second palette.
Primary fills use royal blue with onAccent white; action text uses the separate
accentText role for contrast. Default button gradients stay within blue, never
ending in violet. Violet is reserved for spatial depth/secondary focus. Discovery
and share use cyan/teal in all three presets, including Parchment. **[Superseded for share by §14,
ZURIEL 19.11.2026: share uses royal blue; discovery keeps cyan/teal.]** Gold/champagne
remains restrained identity ornament (including a thin content-intro impression),
never a verification signal or the default control color. Lab alters surfaces
while preserving these control meanings. (The Legacy palettes were removed on 5.11.2026.)

Shared SVG-bearing controls respond to pointer pressure and keyboard focus.
Feedback is finite, transform/opacity based, does not intercept navigation or
scrolling, and respects both OS and frame reduced-motion preferences. Disabled
controls do not move. Shared icon feedback must not require a second global
listener, navigation store, or animation engine. Whole-frame layout, palette
context propagation and command-island typography remain with the existing
SystemFrame owner; this refinement does not claim those gaps closed.

## Shared icon and surface color resolution · Human Gate ZURIEL · 25.10.2026

**Status: APPROVED DIRECTION — ZURIEL, 25.10.2026.** ZURIEL explicitly adopted the clarification
reviewed in PR #1158 in the active user conversation. This governs shared 2029 implementation;
repository integration, runtime implementation and visual acceptance remain separate. Existing
role meanings and preset values are preserved; no new universal subject-kind color mapping is
approved. Owner action: **EXTEND_EXISTING** Design V2, semantic palette and canonical UI components;
no new palette, icon registry, theme store or domain owner.

1. **Geometry and meaning are separate.** `NavigationIcon2029` owns SVG geometry and
   `currentColor`. A glyph name such as `personal`, `layers` or `signal` does not determine a
   subject's color, availability, authority or status. Replacing a glyph for the same semantic
   role must not silently change its color policy.
2. **Resolve color through the existing shared owner.** The caller supplies the authorized
   semantic purpose and state; the existing palette/shared component resolves the preset's
   foreground, surface, border and focus roles. Reuse or extend the existing tone seams where
   appropriate. Pages consume that result rather than establishing their own glyph-to-color map.
3. **Keep the approved role meanings.** Ordinary icons use theme text; primary actions and
   selection use their accent roles **[primary fill superseded by §14.18 item 6, 24.12.2026: gold; selection stays royal blue]**, including the separate accessible action-text role;
   discovery/share use cyan/teal **[share superseded by §14, 19.11.2026: share uses royal blue; discovery keeps
   cyan/teal]**; secondary/spatial depth uses violet. Existing numeric identity
   retains its approved treatment. Crown gold/sapphire remain bounded identity ornament and
   never imply research standing, verification, delivery success or account authority.
4. **A subject-kind palette requires an explicit shared decision.** Fixed rules such as
   “every writer is gold” or “every category is violet” are not established by a page stylesheet
   or by the SVG selected for that subject. If such a mapping is desired, define it once in
   this existing contract and implement it through the existing shared owner after acceptance.
   Compatible local tokens alone do not establish a universal subject taxonomy.
5. **Availability/status have explicit precedence.** An unavailable or disabled channel/control
   consumes the owned unavailable/disabled treatment, even when its glyph is also used by an
   active discovery feature. Unknown, loading, unread, confirmed Follow and delivery remain
   distinct states with visible text. Color alone never establishes availability or success.
6. **Own reusable treatments once.** Repeated icon/tile/card tints, selected fills and state
   mixtures belong to the existing palette/shared component owner. Surface CSS supplies layout
   and requests approved roles; it does not copy a second subject-color table or mixture scale.
   Apply adopted treatments to bounded 2029 consumers; do not mass-restyle Legacy.
7. **Preview the actual canonical controls.** Follow uses `WatchButton`; sharing uses
   `ShareActions`. Representative previews render these existing controls with safe fixtures or
   authorized read-only data. A static specimen must not be the acceptance oracle for a different
   component that will replace it during wiring. Previewing a control never grants consent or
   permission to contact readers.
8. **Verify semantics as well as contrast.** Tests assert the expected owner-resolved role and
   state, rather than requiring an arbitrary number of distinct hues. Include the same glyph in
   active and unavailable contexts, glyph replacement without semantic change, and representative
   shared consumers across Day/Parchment/Night at 320/390/1440. Preserve text/icon contrast,
   44px targets, keyboard focus, reduced motion and non-color status labels. Do not introduce a
   runtime alternate-color system merely to test this policy.


## 14. The Personal Area as the shared visual language · Human Gate ZURIEL · 19.11.2026

**Status.** The decisions in §14.1–§14.5 are **APPROVED by ZURIEL on 19.11.2026** in the active user
conversation. The items in §14.7 are **PENDING PREVIEW**: they are proposed values that ZURIEL accepts
or changes after seeing the combined preview. This section approves no merge, deployment, database
write, flag change or Production change.

**Owner action: EXTEND_EXISTING.** This section extends this contract and the existing owners: the
palette (`src/lib/paletteTokens2029.js` + `src/lib/palette2029.js`), the shared Royal 2029 layer
(`src/components/experience2029/royal2029.css`), the System Frame and `canonical_ui_components_law`.
It creates no parallel contract, palette, component set or per-screen colours.

### 14.1 The reference

The **Personal Area 2029** chosen by ZURIEL is the reference for the shared visual language of the
whole site:

| Item | Exact reference |
|---|---|
| Version | PR #1314, squash commit `42a509edc` on `main` (12.11.2026); reviewed branch head `18ea65e6b` (`claude/personal-area-2029-royal-20261111`) |
| Shared layer | `royal2029.css` (“ROYAL 2029”, PR #1312, `d5fa184f8`, 11.11.2026) |
| Surface | `PersonalHome2029.jsx` + `personalArea2029.css` (`.pa29-*`), inside `WorkspaceProjection2029` |
| Record | `docs/reviews/personal-area-2029-20261111/README.md` and its screenshots (`signed-in-{mobile,desktop}-{night,day,parchment}.jpg`) |

Components of the reference, all from the shared layer:

- `.r29-hall` — the royal surface: layered light, a double hairline frame and a gold top sheen;
- `.r29-medal` — a gold-ringed medallion holding a `NavigationIcon2029` glyph, logo or avatar;
- `.r29-card` — a compact row: medallion, title and hint, chevron, a lit edge in the row's hue;
- `.r29-btn` — the pill button (`is-primary`, `is-quiet`), 44px minimum height;
- `.r29-coin` — a number struck in gold; `.r29-badge` — new / updated / pinned / state;
- `.r29-chip` — a choice with a medallion; `.r29-rule` — the gold diamond divider;
- `ProviderMark2029` — the real platform marks inside buttons (Google, Facebook).

*[מוחלף חלקית ב־§14.17]* הרכיבים האלה הם ארגז כלים. `.r29-hall` ו־`.r29-card` אינם מיכל חובה לכל משטח: ברירת המחדל לתוכן היא מרחב פתוח, וקופסה משמשת רק כשיש לה תפקיד.
The Royal layer stays the one implementation. Surfaces adopt it on purpose (`.r29` scope),
surface by surface; they do not copy its rules into a page stylesheet.

### 14.2 Royal blue for primary actions and share

*[מוחלף חלקית ב־§14.18 סעיף 6, ‏24.12.2026]* מילוי הפעולה הראשית הוא זהב ולא כחול. שאר הסעיף בתוקף: כחול מלכותי נשאר לטקסט פעיל, למצב נבחר
ולקישור.

- Primary actions and **share** use **royal blue**: the palette's `accentPrimary` fill with
  `onAccent` text, and `accentText` for royal-blue text on a surface. This includes the bar's
  “שיתוף” entry, the main share button and the selected state of a share option.
- **Superseded:** the instruction that share uses cyan/teal (“Royal color and shared press
  refinement”, 10.10.2026, and “Shared icon and surface color resolution”, item 3, 25.10.2026).
  Both places carry an inline marker. Discovery keeps cyan/teal.
- **Superseded in the reference itself:** the Personal Area's gold main action (`.pa29-primary`) and
  the violet/purple fill of `.r29-btn.is-primary` become royal blue when they adopt this section.
- Brand ornament stays in a measured dose: gold rings on medallions, the hall's gold hairline and
  sheen, the `.r29-rule` diamond under a section heading, and gold coins for numbers. Gold is never
  the default fill of a control and never signals verification, quality or success.
- Platform marks keep their own recognisable colours inside the shared button (WhatsApp, Telegram,
  Facebook, Google). Only the mark carries the platform colour; the button around it is the shared one.
- **Presets (ZURIEL, second round, 19.11.2026):** Day and Parchment keep the look shown in the preview
  and its current amount of gold. Night keeps the blue cards, the royal-blue actions and the crown; only
  the shell surfaces (page, panel, raised surface and the gold wash inside the shell) are open, between
  the current warm black-brown and a darker warm charcoal with less brown (§14.7). Gold stays for brand
  ornament (rings and thin lines). Success, error and warning keep their status meanings.

### 14.3 Consistent centering

Extends §8.2 (where they differ, this section governs):

| Element | Alignment |
|---|---|
| Page structure, content plane, card groups, action groups, button rows | centered, with balanced gutters |
| Surface and section titles; short (one or two line) helper text under them | centered |
| A card's inner content (medallion, title, hint) | logical start inside a centered card |
| Long prose, ordinary lists, form fields and their labels | logical start (right in Hebrew) |
| Numbers and equations standing alone | centered |

An action group is centered as a group; its buttons have equal widths when they share a row.
The Posts alignment of 31.10.2026 (§8.2) stays as approved. *(3.12.2026, branch-only: for a Post reading plane §14.14 governs where it differs.)*

### 14.4 One button family

Every 2029 button follows the reference: the `.r29-btn` pill — one shape, one height scale, one
UI type style, `NavigationIcon2029` glyphs at one size, and one set of states (hover, pressed,
focus ring, disabled, busy). Primary = royal blue fill; secondary = quiet (surface fill, hairline
border); destructive and status use their owned status roles. Text links stay links.
`ShareActions` stays the one share component; its options render with this button family through
a variant prop (one component, props select the presentation), with the platform marks of §14.2.
`WatchButton`, the account entry and tiles consume the same family when they adopt it.

- Text keeps its readable size and every target is at least 44×44px; content is never fitted by
  shrinking text.
- The main share button follows the browser's actual support for system sharing (`navigator.share`),
  not the device type: with support it opens the system share; without it, it copies the link. Copying
  the link stays available in both cases.
- Share options sit in a centered grid of equal buttons; an odd last option is centered on its own row.

**Amendment · 25.11.2026 · Human Gate ZURIEL: one family for the whole site, enforced.** The family is `royal2029.css` and nothing else: `.r29-btn` (`is-primary` royal blue; `is-quiet` gold hairline), `.r29-btn-group` (a centered group, equal widths in a row), `.r29-btn.is-icon` (one 44px square) and, for a multiple choice, `.r29-check` rows inside `.r29-check-group` (a checkbox, never a large button; `WatchButton` renders it through `variant="check2029"`). Height at least 44px, type 14–16px, no repeated headings or texts, no local colour, size or shadow. A page stylesheet or an inline `style` that draws its own button is a deviation: `test/button-family-guard-2029.test.mjs` fails a new one and lets the existing ones (`scripts/button-family-baseline-2029.json`, 319 rules in 101 files on 25.11.2026) only go down; a gradual migration plan is in `docs/reviews/button-family-20261125/README.md`. The approved dedicated designs of §14.12 C (Raziel, Heichal, research areas) are not changed by this amendment. First adopter: the Post's follow panel.

### 14.5 One bar that expands upward

The bottom Command Island is one bar with the entries **כאן · שיתוף · רזיאל · עכשיו · עוד**. **[מוחלף חלקית ב־§14.16 סעיף 1 מרגע האישור: כאן · גימטריה · רזיאל · עכשיו · עוד; השיתוף ב"עוד" ובפעולות התוכן.]**
“עוד”, “שיתוף” and “כאן” open an expansion that rests on the bar, in the same visual language
(hall surface, centered heading with the diamond rule, cards and buttons of §14.1/§14.4). One
expansion is open at a time; the bar's row stays reachable; switching keeps the research state.
Active operations show a compact, visible indicator attached to the bar (operation, context, real
phase, elapsed time). Frame behaviour is owned by System Frame addendum §10.12.

Approved in the second round (19.11.2026): the bar itself joins the royal surface family in a compact
form for each preset (gold hairline frame and top sheen, sapphire floor); the bar and its expansions
share one width, the expansion is visually joined to the bar, and all three behave the same; panel
titles are centered exactly (the icon and close button sit at the two ends). Raziel stays centered,
the row stays reachable, the active-work indicator stays visible while expansions are closed, and
existing availability and permissions are unchanged.

### 14.6 Owners to align

- **`canonical_ui_components_law` (database, active v12):** v8 §1 forbids “a new bottom island
  action” and “a duplicate persistent share button”; v5 names `GoldButton` among the shared controls.
  The exact text of v13 (an additive block; v12 is kept unchanged) is drafted in
  `docs/reviews/design-language-20261119/canonical_ui_components_law-v13-DRAFT.md`: it permits the
  bar's canonical share entry, keeps “שתפו בקהילה” as an option inside the one share mechanism, and
  names `.r29-btn` as the shared button family. **Not written**: a database write needs ZURIEL's
  explicit approval of the exact text. Until then, nothing that depends on it merges.
- **`canonical_colors_law` (database, active v2):** unchanged; this section uses its roles
  (primary/secondary/ghost/disabled/focus). No new role is required for the preview.
- **System Frame:** `docs/sod1820-system-frame-contract-v2-addendum.md` §10.12 (19.11.2026).

### 14.8 Phone top bar: the theme named in Hebrew · Human Gate ZURIEL · 19.11.2026

On phones (up to 620px) the top bar shows the existing theme control where search was: the current
theme's sign and its Hebrew name (☀ יום · ▤ קלף · ☾ לילה); a tap opens the three choices, Escape closes and
returns focus. Search moves out of the phone's top bar and stays one tap away in “עוד” (and in the
drawer); on desktop the top bar keeps both search (with its keyboard shortcut) and the theme control.
The crown stays at the exact centre of the bar; targets stay at least 44px.

*Human Gate ZURIEL · 19.11.2026 (later the same day):* the theme control is the same at every width: the
sign and its Hebrew name (☀ יום · ▤ קלף · ☾ לילה) also on desktop and tablet, replacing the icon-only 44px
desktop control of §5. Search stays in the desktop top bar; only phones move it to “עוד”.

### 14.7 Pending (not yet approved)

Nothing in §14 is pending any more: the Night shell was decided on 19.11.2026 (§14.9). Exact pixel values
follow the preview and are re-checked at acceptance.

### 14.9 Night: a blue-charcoal frame around warm pages · Human Gate ZURIEL · 19.11.2026

ZURIEL chose option 5 of the Night comparison (the current warm Night, a warm charcoal, a full blue
charcoal, the full blue charcoal also inside posts, and a blue frame around warm content).

- **Night only.** Day and Parchment do not change.
- **The frame** — the top bar, the right navigation rail, the left context rail, the bottom bar, the
  panels that open from the bar (“עוד”, “שיתוף”, “כאן” and the other frame panels) and the mobile
  drawer — uses a deep, quiet blue charcoal from the palette owner: `frame #10141D`, `frameSoft #171C28`
  (`src/lib/paletteTokens2029.js`, Night), exposed by the System Frame as `--s29-frame` and
  `--s29-frame-soft`. Day and Parchment have no frame tone; their frame uses their card surfaces.
- *[מוחלף ב־§14.18]* **Pages and posts keep their warmth.** The page background, post halls and content surfaces keep the
  current warm Night (`pageBg #0B0907`, `card #17120E`, `cardSoft #211A13`) and their character.
- **Primary actions** use a stronger royal blue at Night: `accentBtn` `#3A6BEE → #2858DE` with
  `onAccent` text (formerly `#315DD5 → #2454B8`). White text reads at 4.65:1 and 5.93:1 on the two stops.
  The first preview used `#3D6EF2` (4.46:1, below 4.5:1), and it was darkened by two steps so the text stays readable.
- **Gold stays restrained:** thin hairlines, rings and the diamond rule; the gold wash inside the “עוד”
  panel is lowered at Night. Status colours keep their meanings.
- **The bottom bar and its panels share the frame tone**, so an expansion reads as part of the bar.
- **Side rails match the top bar:** no outer glow; the thin gold top line stays (the 17.11.2026
  “Royal, subtle” rail shadow loses its outer sapphire glow in every preset).
- Superseded: the 11.10.2026 selection's Night surfaces apply to the frame no longer; they remain for
  pages and posts.

### 14.10 Post colour, series colour, video first and the end of a Post · Human Gate ZURIEL · 20.11.2026

ZURIEL: «לא מתאים לי שאין שום צבע ... זה על כל הקטגוריות», «לא מתאים לי שבכל פוסט רואים תמונה קטנה כזאת ואז וידאו», and on the
end of a Post: comments only when they exist, no "previous site" wording, and a way for a reader to add something that reaches the
community. Approved for every Post, present and future, with no per-Post list: each rule is derived from facts the Post already
carries. Presentation only — no stored source, wording, claim, calculation or image_url changes.

- **Reading colour (every Post, every category).** Night: warm cream text `#ede4d3`, title `#f6e27a` with a soft gold glow, subheadings
  `#e8c840` — the Legacy reading ink. Day and Parchment: title `#7a4a00`, subheadings `#8a5a0a`; Parchment text `#3a2a18`; Day text
  keeps `--s29-ink`. Every pair ≥4.5:1 on the theme's reading surface. Authored colours (`[data-legacy-color]`), text inside authored
  panels (`[data-legacy-panel]`) and the Matrix character keep their own palette. Gold is decoration, never a rating.
- **Series colour.** One colour per mapped series for the series chip (white text on a darker gradient, ≥4.5:1), the heading rule,
  quotes, links, list markers and the video frame: Dimension Five violet (Legacy `#8458ff → #3a1d8a`; `#6a43e6` / Night `#a991ff`),
  Sod HaHashmal electric blue (`#1f5fb8` / `#6cb8ff`), Mah Kore HaBora olive (`#556b12` / `#b5c96a`); a Post outside a mapped series
  keeps the gold. The series is read only from the marker the page and the first-document article both carry
  (`data-post-background`, from `contentSeries2029Identity` through `postBackground2029`), never from a slug or title. A new series
  gets its colour here first, then in the stylesheet.
- **Dimension Five centring — exception to §8.2 "Posts alignment" (31.10.2026) for this series only.** The column, media, subheadings,
  the lead line and quotes are centred, as on the Legacy series page; paragraphs and lists stay at logical start. Every other Post
  keeps §8.2 unchanged.
- **Video first.** A Post whose body carries its own `<video>` shows the post details and then the video: no separate cover image
  above it, and the body's copy of the cover stays hidden. One rule for the page and the first-document article
  (`postReadingCoverYieldsToVideo2029`).
- **End of a Post.** Existing comments for the Post are shown only when there are some; when there are none nothing about them is
  shown — no empty archive line and no "previous site" wording. «רוצים להוסיף משהו? · להוסיף בקהילה» uses the existing community
  share draft (the reader's own words are required; nothing is sent from the Post).
- **Implementation:** `src/pages/post2029-legacy-grade.css` (colour, series, centring), `src/lib/research/postArticleCore2029.js` +
  `postArticleDocument2029.js` + `Post2029Page.jsx` (video first), `PostComments2029.jsx` (end of a Post). Acceptance:
  `test/post-reading-colour-2029.test.mjs`, `test/post-comments-2029.test.mjs`, `test/article-first-browser-2029.browser.mjs`.
  Speed law: CSS and a pure function only; the article-first list is unchanged.

### 14.12 One Royal language for the whole site: front, interior, rails · Human Gate ZURIEL · 25.11.2026

**Status.** ZURIEL's clarification to the design contract, given in the active user conversation on 25.11.2026, is **recorded here as a binding cross-cutting design decision**; points A–C were decided in the same conversation (below) and point D is a recipe presented for approval. Implementation: the Home "עדכונים אחרונים" and the "עכשיו" panel are built on the existing Royal components **on a branch only** (not merged, not deployed, not verified in Production); nothing else is implemented. This section approves no merge, deployment, database write, flag change or Production change, and no visual change to any surface by itself. **Owner action: EXTEND_EXISTING** — it extends §14.1–§14.2 and §14.9 and the existing owners named in §14 (palette: `src/lib/paletteTokens2029.js` + `palette2029.js`; shared layer: `src/components/experience2029/royal2029.css`; the System Frame; `canonical_ui_components_law`). It creates no new contract, palette, theme store, component set or per-screen colours.

**The decision (ZURIEL's words, kept):** «האזור האישי הקיים והמאושר הוא תקן הייחוס החזותי לכל אתר 2029. אני רוצה שכל האתר ייראה מלכותי, יפה, עשיר, מעודן וקומפקטי, באותה שפה עיצובית של האזור האישי. חזית האתר — רויאל כחול וזהב. פנים האתר — רויאל חום וזהב. הסרגלים — שומרים על זהותם האחידה. השתמש ברכיבי Royal 2029 הקיימים, בעיטורים, במסגרות, בכותרות ובכפתורים של האזור האישי. אין להמציא שפה עיצובית נוספת. עושר חזותי ללא עומס, תוך שמירה על מהירות מקסימלית.»

1. **Reference standard.** The Personal Area 2029 (§14.1: PR #1314, `PersonalHome2029.jsx` + `personalArea2029.css`, over the shared Royal layer `royal2029.css`) is the visual reference for **every** 2029 surface. The reference is the **language**: its medallions, ornaments and hairline frames, headings, rows and buttons (`.r29-hall`, `.r29-card`, `.r29-medal`, `.r29-coin`, `.r29-badge`, `.r29-chip`, `.r29-btn`, `.r29-rule`, and the `.pa29-*` row parts where a surface needs them). A surface adopts these on purpose (`.r29` scope) and does not copy their rules into a page stylesheet (§14.1).
2. **Character.** Royal, beautiful, rich, refined and **compact**. Richness comes from the shared stack of layers (light, double hairline frame, gold sheen, medallion rings, the diamond rule), never from extra decoration, extra blur/3D/animation or gold floods. Compactness follows §8 and the Dense Row Law. *[מוחלף חלקית ב־§14.17: טשטוש, עומק, תאורה, תלת־ממד, תנועה ואינטראקטיביות מותרים לפי §14.17 סעיפים 1 ו־6; האיסור על הצפת זהב ועל עיטור שאין לו תפקיד נשאר.]*
3. **Surface roles under one language.**
   - **Front of the site — Royal brown and gold with royal-blue actions** *(amended 25.11.2026, see point A below; the first wording was "Royal blue and gold")*. The Home as it is today: warm surfaces, gold as measured ornament, royal blue for the primary actions (§14.2).
   - **Interior of the site — Royal brown and gold.** The warm surfaces of pages and posts (§14.9: `pageBg`, `card`, `cardSoft`) carrying the same Royal components, with gold as the dominant ornament.
   - **Rails and bars — keep their unified identity.** **[מוחלף חלקית ב־§14.16 סעיפים 3 ו־6 מרגע האישור: הכתר, הרקע והחומריות של המעטפת נקבעים בהחלטות הסעיף.]** The top bar, the side rails, the bottom bar, the panels that open from the bar and the drawer keep the frame identity of §14.9, §11 and §14.5 unchanged. This decision does not restyle them.
4. **No second language.** No new hex colour, gradient recipe, border/shadow scale, button or icon family and no per-route theme. A difference between front and interior is expressed as a **semantic role resolved by the shared owner** (a data attribute or token on the existing Royal layer), never as a copied page stylesheet. If a role cannot be expressed with the approved tokens, the **smallest additive role** is proposed to the palette/Royal owner after a preview, with three-preset contrast tests (as §14.11.3 item 3 of the draft in PR #1475 already requires).
5. **Speed is part of the decision.** **[מוסף ב־§14.16 סעיף 8: החלפה נטו־אפס ופריוויו מבודד בדיווח בלבד.]** "Maximum speed" is binding together with the Speed Law (`CLAUDE.md`): the Royal layer loads **with the surface that uses it** (each surface imports `royal2029.css` itself, as `PersonalHome2029`, `NowRoyalCenter2029` and the post reading do today), never through the System Frame; the frame CSS and the always-loaded entry do not grow (`scripts/test-2029-shell-budget.mjs`, measured 25.11.2026 on `97fc9de`: `frameCssGzip` 34,355 of a 34,362 limit, i.e. **7 bytes** of headroom, so no Royal rule may be added to the frame); no new webfont, image, preload or heavy layer to create richness; CLS stays ≤ 0.1; no threshold is raised to pass.

**Relation to existing text.** This section **extends** §14.1, §14.2, §14.9 and §14.10 (series colour stays a small identity accent, never a second palette) and **settles, in direction only**, the front/interior part of the *proposal* "§14.11 One Royal Design Family" carried by draft PR #1475 (**not on `main`**; it is not edited here). Where #1475's proposed matrix (Editorial warm / Research blue / Frame) differs from the front-blue and interior-brown roles above, **this section governs** the roles; the rest of that proposal stays a proposal. When #1475 is reconciled, its numbering and text must be aligned with this section.

**Decided by ZURIEL, 25.11.2026 (second message) — points A–C; point D is a recipe PRESENTED FOR APPROVAL:**
- **A. Scope.** **The Home and the entrance pages are the front.** **The inner content pages are the interior.** **The bars and the panels that open from them keep the frame identity** (§14.9, §11, §14.5). *Amended by ZURIEL, 25.11.2026 (third message), after seeing the real Home on a branch:* the front is **Royal brown and gold with royal-blue actions**, as the Home is today — the blue-and-gold hall of the earlier wording is **not** applied to the Home (a blue hall on the warm cathedral atmosphere added a third colour). The front and the interior are therefore the same warm-and-gold language; they differ only in the weight of the light (D below). Royal blue stays where §14.2 puts it: the primary actions and share. On the Home every row's edge is the one gold hue (the source's own hue stays in "עכשיו" and other surfaces), so the list is not multi-coloured.
- **B. Presets.** **Royal is the design language in all three theme presets.** The existing differences between Day, Parchment and Night are kept (Night's blue-charcoal frame around warm pages, §14.9; Day and Parchment's own card surfaces and contrast-adapted gold).
- **C. Reference and exceptions.** The Personal Area stays the reference standard. **Raziel, the Heichal and the research areas that have an approved dedicated design (§6.1 Night Number research-blue, Beit Midrash, ELS matrix colours) are not changed now.**
- **D. The exact visual recipe — PRESENTED FOR APPROVAL, not approved, not implemented as a rule.** Royal, refined, compact and not over-coloured, from the existing components only (`royal2029.css`, `personalArea2029.css`). One language, two weights of the same layer (front and interior are both brown and gold; the front carries the layer at its full light, the interior at a quieter one):

| | Front (Home, entrance pages) — brown and gold, blue actions | Interior (inner content pages) — brown and gold, blue actions |
|---|---|---|
| Surface | `.r29-hall` as it is today (its default gold hue) over the warm `--s29-panel` | `.r29-hall` with the gold hue (`data-tone="gold"`) over the page's warm `--s29-panel` |
| Surface · *[§14.17]* | מרחב פתוח כברירת מחדל; `.r29-hall` רק כשיש לקופסה תפקיד | the same |
| Light and wash | the layer as it is (`--r29-wash` 10% Night / 6% Day, Parchment; `--r29-glow` 34% / 16%) | the same layer, **quieter**: `--r29-wash` 8%, `--r29-glow` 22% at Night (16% → 12% Day, Parchment): the violet and sapphire corner lights recede, the gold top sheen stays |
| Frame | double hairline, hue 46% (the layer as it is) | the same double hairline in gold |
| Rows | `.r29-card` / `.pa29-card`; **the edge is the one gold hue** | the same rows; the edge is gold unless the row carries a semantic hue |
| Ornament | gold medallion rings, the gold diamond `.r29-rule`, section labels in `--s29-brand-gold` | the same; gold is the dominant ornament |
| Actions | `.r29-btn.is-primary` royal blue (§14.2), `.is-gold` / `.is-quiet` secondary | **the same royal-blue primary** (§14.2 holds everywhere); `.is-quiet` secondary |
| Density | rows ≤ 76px, thumbnails 56–64px (Dense Row Law) | the same |
| Not allowed | a new colour, gradient, shadow scale, extra glow layer, extra blur, a webfont, an image | the same |

  **Implementation of D, if approved:** the smallest additive role on the existing layer — one data attribute (for example `data-r29-surface="interior"`) that sets only `--r29-wash` and `--r29-glow` for the hall and leaves the hue to `data-tone`; no new component, no new token outside `royal2029.css`, loaded with the surface (not through the frame). The static preview of both weights, in the three presets, is `docs/reviews/home-now-unified-20261125/preview-recipe.html`.

**Overlap with draft PR #1475 (settled here, #1475 itself not edited).** #1475 carries a *proposal* "§14.11 One Royal Design Family" (Editorial warm / Research blue / Frame) and §§10.6–10.8 (Hero and single primary media). **§14.12 governs the front and interior roles**: #1475's matrix says "Home, posts, categories … Royal Editorial / warm", and after ZURIEL's amendment of 25.11.2026 this section agrees: **the Home and entrance pages (front) and the inner content pages (interior) are both brown and gold**, with royal-blue actions, and differ only in the weight of the light. #1475's "Royal Research / blue" zones are the areas §14.12 point C leaves unchanged; its frame row equals §14.9. The two texts do not otherwise conflict (§10.6–10.8 are media and Hero rules, outside §14.12). **When #1475 is reconciled it must cite §14.12 in place of its own front/interior wording, and its §14.11 numbering must not collide with this section.** Reconciling it needs ZURIEL's decision on #1475; the branch of #1475 is not touched from here.

**Acceptance for any surface that adopts it** (extends §12): the three presets (Day / Parchment / Night) at 320 / 390 / 1440, RTL, text ≥ 4.5:1, touch targets ≥ 44px, `prefers-reduced-motion`, forced-colors fallback (already in `royal2029.css`), no new hard-coded colour outside the palette, unchanged import cost and shell budget, LCP/CLS measured before and after between identical builds. Status colours keep their meanings; gold never signals verification, quality or success (§14.2).

**First adopter (on a branch):** the Home "עדכונים אחרונים" area and the "עכשיו" panel (`docs/reviews/home-now-unified-20261125/`), built on the existing Royal components only, without the interior recipe (D), which awaits approval.

**#337 compact Knowledge Palace · Human Gate ZURIEL · 1.12.2026.** The Home uses the existing Royal hall and medallion for its compact opening, followed immediately by the shared recent-publications list. Its warm surfaces use the gold ornament and its primary search action uses royal blue, as in A. The site pulse and statistics use a compact Royal hall near the bottom. The shared update rows keep the 76 px density with the complete Hebrew date, Gregorian date and relative age visible. Day, Parchment and Night use the existing palette, typography, frame, controls and focus treatments. The existing Design V2 acceptance in this section applies to the implemented Home.

**Front direction · Human Gate ZURIEL · 2.12.2026 (the Home stays royal BROWN; supersedes the earlier wording of this paragraph in the same branch).** ZURIEL first asked for royal blue («תן לי כחול רויאל»), saw the preview `docs/reviews/home-royal-blue-337-20261202/preview-blue-front.html`, then decided «תשאיר חום ... רויאל חום»: the Home keeps the warm brown-and-gold Royal hall of point A. The blue-glass front survives only as ONE additive, opt-in role of the existing layer in `royal2029.css`: an ancestor (or the hall) carrying `data-r29-surface="front"` re-weights the hall's corner lights and wash from the same tokens; **no surface carries the attribute today** and the Home does not. No new colour, component, blur, image or webfont. The interior, the bars and panels and the areas of §14.12 C are unchanged.

> CHANGE-RECORD: 01.12.2026 · #337 · The approved compact Knowledge Palace from `8354fb9e` is incorporated into the cipher release candidate. The existing Home cipher section reads the canonical saved-cipher shelf.

### 14.13 Forms, dialogs and action feedback in the one Royal layer · Human Gate ZURIEL · 25.11.2026

**Status.** Extends §14.4 (one button family) to the three families the gap map found without an owner (`docs/reviews/design-language-gap-map-20261125/README.md`, families 5, 9 and 10). No new contract, no parallel library: the components are added to the existing `royal2029.css` and a surface adopts them by class. Branch only; not merged, not deployed. Counts in the gap map are **candidates for review**, not proof that every deviation is a defect; approved dedicated designs (§14.12 C) are not touched.

| Family | Component (royal2029.css) | The rule |
|---|---|---|
| Form field | `.r29-field` (label + control + hint), `.r29-input` (input / textarea / select), `.r29-hint` | Label 14px/600, control 16px (no zoom on phones), min height 44px, hairline gold border, logical-start text (§14.3: fields and labels are not centered); invalid = `aria-invalid="true"` (status colour), the message in `.r29-status` below; a typed value is never lost on an error. |
| Dialog | `.r29-sheet-backdrop` > `.r29-sheet` (`h2` title, helper text, content, one `.r29-btn-group`) | `role="dialog"`, `aria-modal`, `aria-labelledby` the one title; compact (max 400px, 80vh), centered title and group; **closes** on Escape, backdrop press and its one close/primary button; focus moves in and returns to the opener; no second heading repeating the opener's text. |
| Action feedback | `.r29-status[data-state="loading" \| "success" \| "error"]`, with `aria-busy` on the busy control | Loading: `role="status"` and `aria-busy`, the action disabled meanwhile; success: `role="status"`, short and factual; error: `role="alert"`, says what happened and offers a retry, keeps the user's input. Never an invented percentage (Operation Visibility Law). |

**One action, one look: page help · Human Gate ZURIEL · 26.11.2026 (extends this §14.13; no new component).** **[מוחלף חלקית ב־§14.16 סעיף 4 מרגע האישור: "מה זה" צמוד לכותרת התוכן ולא לפינת הפתיחה.]** The action "what is this page" is `? מה זה?` everywhere (`PAGE_HELP_LABEL`; Hall intro `RoyalIntro2029` and `LearnMark2029` surface scope): a quiet text button (no border, no fill), 44px high, 14px, at the inline-end corner of the page's opening (14px from the top and 16px from the side; 13/15px inside the Post's 1px border), opening one disclosure box with the gold line over the page (no layout push), closed by Escape (wherever the focus is) or "סגירת ההסבר" with focus returned to the button, on every surface. It explains the **page** only. "Why is this finding shown" is another action, drawn beside the finding (inline "למה?" / ⓘ, 44px hit area) and never uses the page-help label. Public connections of a Post use the rail's "חיבורים נוספים" in the Post's own chip language (`k29-cat`), only when real, lazy, each with its own address so an exact return lands on it. They come from the canonical Reality Graph for any Post (one reader, one admission resolver; a graph edge is structure, never "verified"), show four chips and "עוד N", every target is 44px and targets do not overlap, and the public block never shares an id with the admin tool (`#post-public-connections` vs `#post-connections`). Guard: `test/post-connections-page-help-2029.test.mjs`.

Type, spacing and centering inside these components follow §5 (UI type 14–16px, text never shrunk to fit), §8 and §14.3 (action groups centered, equal widths in a row). A new component **adopts these classes instead of drawing its own**; the warning scan `scripts/report-design-families-2029.mjs` lists candidates (warning only, never fails), and only the button family is a ratchet (`test/button-family-guard-2029.test.mjs`). The static preview of the canonical components in the three presets is `docs/reviews/design-language-gap-map-20261125/canonical-components-preview.html`. **Not decided here:** applying `.r29` to the whole site shell (impact and speed analysis first: `docs/reviews/design-language-gap-map-20261125/README.md`, "r29 ברמת המעטפת"); adopting these classes across the existing surfaces (gradual, each stage approved).

### 14.14 Posts: live content units, colour by content and alignment by rendered width · Human Gate ZURIEL · 3.12.2026

> **IN MAIN** (PR #1657, commit `674a65b9c4`). Prepared on `claude/design-live-units-proposal-337-20261203`; ZURIEL approved the text and its writing to publishing conventions on 3.12.2026 (head `d6af1cf25a`, with the scope above). Evidence: `docs/reviews/design-live-units-20261203/README.md`. The banner was updated by the 7.12.2026 anchoring package; the wording below is unchanged.

**Scope (ZURIEL, 3.12.2026).** At this stage the implementation of this language applies **only to Posts of the reality-map series** (the exact tag), existing and future. The standard and the mechanism are shared and may be extended on demand later, without duplicating infrastructure. The Home, the left rail, the Heichal, the Number page and the admin area are not redesigned now.

**Status.** Extends §8.2 (Posts alignment, 31.10.2026), §14.3 (the alignment table), §14.10 (Post colour) and §14.12 (one Royal language). It is not a new contract, mechanism or owner. It is a presentation rule for the existing Post surface: it changes no stored wording, source locator, calculation, claim, image, access rule or capability. Where this section differs from §14.3 or §14.10 for a Post reading plane, this section governs.

1. **A unit is alive, not a card.** Each unit of a Post (`section[data-sod-unit]`) shows its central hint at its front, in a way that comes from its own material: a large number, an equation, a timeline, a visual comparison, a source image, coloured letters, a verse, an interactive calculation. There is no fixed visual template for units and no mandatory frame, box or card. An open composition is the default; a frame needs a reason (grouping unlike items, one source object, an action). Kept without change: the centred page structure, "הסיפור המלא והמקורות" depth, expansions, sources and credits, media, calculations, links and the exact return.
2. **Colour comes from the content, and colour is a language of relations.** Deep royal sapphire with living yellow/gold and turquoise accents is the **design direction of the reality map** (the reference preview), **not a mandatory background for every Post on the site**; a Post outside the reality map keeps the Post colour of §14.10 unless its owner chooses otherwise. Further hues are chosen by editorial judgement from the Royal palette owner's tokens. Headings are not required to be white, and the size and intensity of emphasis are an editorial decision, not a blanket rule. Emphasis may colour the digit, the phrase, the whole calculation or its key words. **Colouring the phrase itself is an editorial judgement by the importance of the hint:** a key phrase (for example the first phrase of a result, or one named in the unit's headline) may take the full family colour, while the rest may stay calmer, with the number alone carrying the family colour; the shared colour still expresses the relation inside the Post. **Source colours stay stored as they are in the database;** visual adaptation to the Royal tokens happens only in the existing display layer, never by rewriting stored content. **Numbers of one family that carry the same hint keep one shared colour family through the whole Post** (for example 14, 140, 1,400 and 14,000 in yellow) so that the eye sees the relation at once, and words and phrases tied to the same gematria may take that same colour. The colour is chosen per Post by editorial judgement; **it is not fixed for a family or a number across the site.** A unit may have its own atmosphere (background light, heading gradient) without recolouring the families inside it. Hierarchy is made with colour, size, light, weight and spacing: not every number is large and not every unit glows. Gold stays decoration, never a rating (§14.10). Per-unit atmosphere inside a Post is an interpretation of the tokens, not a per-route theme (§14.12 (4)); a colour outside the tokens, or an ambient background token, goes to the palette owner first.
3. **Significant numbers and gematria phrases are links.** A number the Post declares (`data-gem`, `data-result`, a `/number/N` link) or that belongs to a declared zero-scale family is coloured and links to its Number page wherever it stands, including inside sentences, headings and gematria lines. Where a phrase belongs to a gematria, **both the phrase and the number link** to the canonical destination `/number/<N>?focus=<phrase>&method=<method>`, so that the phrase context travels. Touch targets are at least 44px, focus is visible, and a decorative duplicate (for example a large number) is `aria-hidden` while the original link stays reachable.
3a. **Equal gematria is shown one expression per line.** When several expressions share one value, each expression and its result stand on their own line, never as a chain of equalities. The group stays centred, shares one colour family, and the phrase and the number are two independent links to the same canonical destination with the phrase context. The way the group is composed is open to creative judgement.
3b. **The method name shows only when it is not regular gematria.** In regular gematria (`רגיל`) no method name is shown. In any other method its **exact registry name** (`gematria_methods.display_label`, for example `מילוי`) appears in small, quiet type **below** the calculation line, centred under it, and travels in the link as `method=<method>`. The value shown for each expression is the value of the existing canonical engine for that method (for example `fn_miluy('עופר וינטר') = 1820`); a displayed value that the engine does not return is a defect to report, not to adjust, and no figure is computed by the display layer.
3c. **No duplicate gematria groups in the display.** The same expression with the same value and the same method is shown once per unit. Where one phrase is declared in several forms (a research calculation row, an equation line, a line of links), the research calculation row, which carries the method, is the primary record, and the others are not repeated. Nothing is lost: the remaining row keeps the links and the sources, and the surrounding text stays as written.
4. **Alignment follows the rendered width (§14.3, Posts).** Headings, numbers, gematria and equations: centred. Short sentences and text of up to two actually rendered lines: centred. Continuous text above two lines: logical start (right in Hebrew, left in English). Verses, quotations and key sentences: creative judgement. The page structure stays centred. The decision is by the width that is actually rendered, never by a fixed word count; it applies site-wide, to existing and future Posts, through the shared display mechanism, without rewriting content and without a parallel mechanism. **Speed Law:** in production this must not be a layout-shifting measurement (CLS stays 0 and the article document stays identical to the page); the JavaScript measurement used in the reference preview is for illustration only, and the technique is chosen at implementation by the owner of the Post reading styles and proved by the article-first proofs.
4a. **Alignment rule: one uniform rule for every Post, reality-map units included (ZURIEL, 9.12.2026; implementation `src/lib/research/postLineAlignment2029.js`).** Headings, numbers, gematria, equations and text of up to two rendered lines are centred; continuous prose above two rendered lines is at the logical start, in every Post, old and new, and inside the reality-map units too (this supersedes the earlier note that unit paragraphs stay centred for an unmeasured reason). Artistic freedom stays in the discovery units: the unit's own composition, its numbers, equations, verses and Hero, and an editor's explicit unit choice (`data-sod-unit-align="center"`), are not overridden. **No threshold:** the decision is the rendered line count only, never a character or word count. **One function, two places:** the same self-contained function decides in the page and in the first document of an article-first Post (inlined as one script after the article, run before the first paint and again when the fonts arrive), so the document and the page agree and nothing jumps; headings are marked statically because they are always centred. It writes only a display marker (`data-sod-lines`), never stored text, and needs no per-Post markup. Proof: the article-first proofs and the browser acceptance of the document against the page (`test/article-first-browser-2029.browser.mjs`).

5. **Unchanged limits.** Text and touch sizes, contrast ≥4.5:1 (≥3:1 for large text) in every theme, `forced-colors`, reduced motion (counting, swaying and reveal movement are off), CLS ≤0.1, the shell budget, no new font or preload, Post images through the rendition set, the Dense Row Law, §8.3 (content visible before entry) and the Open Index Law. No flag, Production, database or live-contract change follows from this section.
6. **Acceptance.** Posts-first, under the existing G4 gate: calibrated on Post 5151 (Shimon) and Post 5157 (Bennett), accepted by comparison and an interactive preview, then on the live site in the browser, phone and desktop, in both privacy modes (§0.6 of CLAUDE.md). A passing fixture check is not proof of use.
7. **Owners.** Post presentation: the existing Post reading styles and `postArticleDocument2029.js` graph. Number-family colours: the palette owner (`number-royal-sapphire-palette-337`). The Number front is coordinated with `number-expression-design-337`. The publishing conventions addendum is prepared in `docs/reviews/design-live-units-20261203/` and is written into `project_codex.publishing_conventions` only on ZURIEL's approval.

> **APPROVED by ZURIEL (round 9, 3.12.2026) as the design direction, including front-of-unit centring, the Post Hero, dash-free editorial titles and creative freedom (items 8–10).** Entered main in #1657. Extends §14.14 and §10; creates no new contract, mechanism or palette. Scope as above: reality-map Posts only.

8. **Night base and the three presets.** One canonical palette and three presets only: Day, Parchment, Night. The Night **base** of a reality-map Post is one deep blue; brown, gold, violet, turquoise and further hues stay available **as atmosphere** chosen by the content. Day and Parchment are as creative and as colourful as Night. No fixed colour per number anywhere on the site; six colours in one Post are acceptable when they serve content and hierarchy. Frames are neither required nor forbidden; avoid frames inside frames and backgrounds that compete. Implementation: a scoped, series-only override derived from the existing sapphire role (`post2029-reality-map-units.css`); the palette owner (`paletteTokens2029.js`, branch `claude/number-royal-sapphire-palette-20261203`) later replaces it with a named base role; a site-wide Night base is a separate decision and approval (it would amend §14.9, which today keeps warm pages inside a blue-charcoal frame). **Round 7:** ZURIEL approved deep blue as the canonical future base of the Night preset across the whole site, under §14.9 and in coordination with the palette owner, rolled out gradually by work area; for now the implementation stays in the reality-map series only (the reality map). Families of numbers keep a colour identity inside their context; no colour is fixed to a number site-wide.
9. **Post Hero (V2 §10 projection) — final decision of ZURIEL, 3.12.2026.** The Post's own existing cover image is its central Hero and is shown once (never also as a medallion). On the Home the general site Hero stays; on entering a Post the Post's own Hero **replaces** the general one and is not added to it; the logo, navigation and system actions stay in the compact, uniform shell. A video Post: the video or its cover takes the stage (the opening is a compact title above it). A Post with no image: a creative typographic opening, led by the story's number only when the Post itself declares one the title does not already show. The title, numbers, dates and credit are integrated into the Hero with creative freedom as live text (a large numeral is decorative CSS, never a second copy of a number the title shows). The top medallion is not required and is used only when it adds value. The choice follows the story and the content, never an automatic number-in-title detection, and no Post is turned into a number page; variety is expected. It is a projection of the existing header (the one mechanism of §10: `realityMapHero2029.js`): no new media owner, no flag, no change to speed. Every existing capability stays (series, categories, source, details, actions).
10. **Centring and operational uniformity.** The page structure and content units are centred; titles, rules and ornaments are centred together (the ornament never stays at the start edge when the title is centred); text up to two rendered lines is centred; long running text is at the start edge (right in Hebrew, left in English); verses and quotations by editorial judgement. Hierarchy of size, colour, weight and spacing is kept. **Artistic freedom does not apply to system actions:** share, save, follow and navigation use the existing canonical components (`PostActionBar2029`, the one `.r29-btn` family, §14.4), compact, uniform, centred on one row when the width allows, with an accessible target; no new button family. **Round 7 clarification:** the *front* of a content unit is centred in its entirety (titles, rules and ornaments together); the writer's signature (e.g. "מאת יניב לוי") is a byline aligned to the start edge (right in Hebrew); long running text in an expansion (depth) is start-aligned (right in Hebrew, left in English); update dates are small coloured text and never look like an action button. The canonical button family and the uniformity of share, save, follow and navigation are unchanged. **Round 8–9 clarification:** editorial titles in a reality-map Post never use a dash as a separator (hierarchy is made by size, colour, line and spacing; original spelling, quotations and identifiers keep their own hyphens); method names written in a gematria line stay readable text after the number (never only in a data attribute), shown once by the display layer.


### 14.15 רשת ההתגלות החיה: משטחים, עומק ואינטראקטיביות · יעד מוצר עתידי · Human Gate ZURIEL

> **PROPOSED — נכנס לתוקף רק במיזוג ענף זה באישור מפורש ומדויק של ZURIEL (§0.4 ב־CLAUDE.md).** הגרסה המתקדמת של העיצוב היא **יעד המוצר העתידי** (ZURIEL, 7.12.2026), **אינה העיצוב שבייצור**: היא נכנסת לאתר רק בענף, באישור ובשחרור לפי השערים הקיימים, ללא התחלת מימוש מכוח סעיף זה, ועד אז חלים §14.12–14.14 על מה שבייצור. ** מרחיב את §14.12 ו־§14.14, ואינו חוזה, מנגנון או בעלים חדש (EXTEND_EXISTING). הוא תקף רק למשטחי רשת ההתגלות המנויים בסעיף 1. אינו משנה טקסט שמור, מקור, חישוב, טענה, הרשאה, דגל או Production.

**1. משטחים בתחום.** (א) חזית התוכן בבית החי; (ב) פוסטים של סדרת מפת המציאות (התגית המדויקת) ויחידות התוכן החיות שלהם; (ג) גימטריות לחיצות בפוסטים וביחידות; (ד) זרם המציאות (עכשיו, עדכונים אחרונים בתחתית פוסט); (ה) ״העת הזאת״; (ו) הטיקר ושרשרת הגילויים; (ז) עומק ואינטראקטיביות של המשטחים האלה; (ח) **כלל הגימטריה הלחיצה בסעיף 11 חל על כל האתר ואינו מוגבל למשטחים אלה**. כל משטח אחר — כפי שהוא היום, פרט לסעיף 11.

**2. חזית הבית החי.** הגילוי האחרון הזכאי מוביל בגדול בראש חזית התוכן, כותרת הגילוי ראשונה ושם הפוסט והיחידה כהקשר. מתחתיו רשימת ״עדכונים אחרונים״ של שבעת הפוסטים האחרונים לפי מועד עדכון תוכן מוכח, ללא מימד חמש. מפת המציאות נשארת באזור הדגל הקיים בתצוגתה בייצור ואינה מתרוקנת כדי למנוע כפילות. כפילות בין רשימה למפה מוסדרת בכלל נפרד שיוחלט בנפרד (ראו שאלה 4); עד אז אין מסירה של שינוי כזה. אנימציית פתיחה אמנותית אחת בלבד לפוסט האחרון לפי doc 37 §ד; כל אנימציית פתיחה או חזית נוספת היא החלטה נפרדת של ZURIEL. **מפת המציאות בבית (ZURIEL, 29.12.2026 · יומן `68543bf7`):** היחידה הקיימת נשמרת בעיצובה ועומדת מיד מתחת ל״עדכונים אחרונים״. היא מציגה אוטומטית את הפוסט האחרון מקטגוריית ״תיעוד אירועים״ שנושא את התגית המדויקת ״מפת המציאות״ ושכבר אינו מוצג בעדכונים. הפוסט אינו חוזר גם ברשימה שנפתחת ב״פתח עוד״. אין בחירה ידנית ואין מנגנון נוסף: הקריאה היא של הסדרה הקיימת, והכלל נמצא במקום אחד (`mapPost337`). כשאין פוסט כזה היחידה מובילה לסדרה כולה. הכלל הזה הוא ההכרעה בכפילות שבין הרשימה למפה, ובא במקום ההמתנה שלמעלה. **צורה אחת לעדכון האחרון (ZURIEL, 29.12.2026 · יומן `49f990d3`):** היחידה האחרונה שנוספה מוצגת תמיד באותה צורה ובאותו מקום. תוכן ארוך יותר נחתך שם, ו״הצג עוד״ פותח את השאר במקום. הקישור אל הפוסט נשאר תמיד גלוי.

**3. פוסט ויחידות חיות.** נשמרים במלואם §14.14 סעיפים 1–10 וה־LIVE CONTENT UNITS (יחידת אם יציבה, תחנות מהחדש לישן, מקורות ועומק בתוך ״הסיפור המלא והמקורות״, מיון תצוגה לפי מועד פרסום מהותי מוכח). הרחבה: מותר לבטא את הרמז המרכזי של יחידה בשכבות עומק ותאורה לפי סעיף 8.

**4. גימטריה לחיצה.** כל ביטוי גימטריה וכל מספר שהפוסט או היחידה מצהירים עליהם הם שני בקרים נפרדים, נגישים במקלדת, שנכנסים דרך מנגנון החלונית והקישורים הקיים (`shell.openNumber` ונתיב המספר הקנוני) ולא דרך מנגנון מקביל. הביטוי נושא להקשר: ביטוי, שיטה (כשמתועדת), תוצאה והקשר הגילוי; המספר נושא את תוצאתו. כתובת `/number/<N>?focus=&method=` נשארת כתובת השיתוף והחזרה הקנונית. **הבהרה, לא החלפה:** היעד בתצוגה הוא החלונית הקיימת עם אותו הקשר. שיטה מוצגת רק כשאינה רגיל. ביטוי בשוויון שכתב הכותב בלי שיטה מתועדת נפתח בחלונית כבדיקה חדשה במנוע, מסומנת ״אינה אימות של חישוב המקור״, **ללא בחירת שיטה** (מימוש נוכחי ב־#1677 `c823fd9558`). שוויון בתוך משפט, כותרת או הדגשה מסומן רק כשמספר כתוב צמוד ל־״=״; ביטוי אינו נגזר מפרוזה.

**5. זרם המציאות.** מקור אחד ומזהה יציב לאירוע המהותי (DEC-GRAPH-001); חזית הבית, ״עכשיו״, ״עדכונים אחרונים״, הטיקר, ״העת הזאת״, הפוסט, העולם, הנושא, המספר והחלונית צורכים אותו לפי הקשר וזכאות. אותו אירוע לא מופיע פעמיים באותה חזית; שורה אחת לפוסט ב״עכשיו״; בתחתית פוסט מוחרג הפוסט הנקרא. אין מחיקת תוכן כדי לפתור כפילות. גילוי זכאי מאוחר מחליף את החזית; הישן נשאר בציר ובהיסטוריה. תיקון שקט, מטא, ייבוא או זמן קליטה אינם אירוע חדש.

**6. ״העת הזאת״.** עדשת זמן/שנה על העץ, לא קטגוריה ולא סדרה (DEC-TIME-004): ציר גלילה וניווט, שנה → תקופה/תאריך → יחידה → תחנה, סימון ״אתה כאן״, בולטות הקשרית שדועכת בלי אובדן היסטוריה. הציר אינו ציון אמת ואינו ממציא מועד תחנה.

**7. הטיקר ושרשרת הגילויים.** הטיקר מקרין גילויים נבחרים ואינו מקור או מאגר: כותרת הגילוי מקשרת לתחנה, המספר לחלונית. לא כל גילוי חייב להופיע בו; לכל היותר שני צבעים; קצב נגיש עם בקרי הקודם/השהה/הבא; ללא הבהוב מהיר; התחלה באירוע האחרון ואחריו החוט המחבר לגילויים הקודמים. **השורה הרצה (ZURIEL, 29.12.2026 · יומן `88fc9ddd`):** בטיקר העליון רצים פסוקים, וביניהם גילויי דגל נבחרים בלבד. צוריאל בוחר כל גילוי. הברכה ושורת הספר אינן בשורה. בשורה הרצה הכלל הזה בא במקום ״התחלה באירוע האחרון״.

**8. עומק, תאורה, תנועה ואינטראקטיביות — חופש יצירתי מתקדם בשפה המלכותית (אין איסור גורף על תלת־ממד אמיתי; ההכרעה לכל משטח היא פר־מקרה בכפוף לתנאים א–ח).** במשטחי סעיף 1 מותר ורצוי חופש יצירתי מתקדם: שכבות עומק, תאורה, הילות, תנועה, אנימציה ואינטראקטיביות, **כולל תלת־ממד** (CSS תלת־ממדי, קנבס או WebGL) כאשר הוא משרת את התוכן. אין איסור גורף על תלת־ממד אמיתי, והעובדה שהוא לא הופיע בהמחשות שנאספו אינה עילה לאסור אותו. החופש כפוף לתנאים אלה בלבד: (א) **שפה מלכותית:** אסימוני Royal וצבעי הפלטה הקיימים; צבע חדש עובר לבעל הפלטה; (ב) **מהירות:** חוק המהירות מלא (טעינה עצלה עם המשטח ולא דרך המסגרת, תקציב המסגרת והמעטפת לא גדל, ללא גופן/תמונה/preload חדשים, CLS ≤ 0.1, ספירת עומס מדווחת לפני ואחרי, ספריית תלת־ממד נטענת רק ברגע הצורך); (ג) **נגישות:** `prefers-reduced-motion` מציג חלופה סטטית שוות ערך, ניווט מקלדת, יעדי מגע ≥ 44px, `forced-colors`, ושום מידע או פעולה אינם קיימים רק בתלת־ממד או רק בתנועה; (ד) **קריאות:** טקסט עובר ניגודיות ≥ 4.5:1 (≥ 3:1 לטקסט גדול) בשלוש הערכות, וכל תוכן חיוני נקרא במבט ראשון ללא הפעלה; (ה) **שליטה:** תנועה מתמשכת ניתנת להשהיה, ללא הבהוב מהיר; (ו) שמירה על מכשירים חלשים: נסיגה חינוכית נקייה כשאין יכולת גרפית; (ז) מקסימום מוקד תנועה אמביינטי אחד בכל תצוגה (§10.5 נשמר; תנועה שהמשתמש מפעיל אינה נספרת; טיקר עם בקרי השהיה והתחלה בלחיצה נחשב מופעל־משתמש, וטיקר בלי בקרים נספר כמוקד); (ח) קבלת מסך מעוצב לפי §14.12: 320/390/1440, RTL, שלוש ערכות.

**9. קבלה.** קבלה = שמירה, רענון, פתיחה מחדש ושחזור בדפדפן מול האתר החי, בנייד ובמחשב, בשני מצבי הפרטיות (CLAUDE.md §0.6), מול ראיית `evidence/` שבתיקייה זו. PASS של CI או fixture אינו הוכחת שימוש. עד אז הסטטוס UNVERIFIED.

**10. רוחב המסך במחשב.** בתצוגת מחשב הקומפוזיציה מותאמת לכמות התוכן שבפועל ולרוחב הזמין, בלי שטחים ריקים מיותרים. (א) מקטעים משלימים וקצרים יושבים זה לצד זה (שניים או שלושה בשורה כשהתוכן מאפשר), בלי לשנות את סדר הקריאה המקורי. (ב) מקטע שתוכנו מעט מתכווץ אליו ולא נמתח לרוחב מלא עם חלל באמצע (Dense Row Law, 21.11.2026). (ג) הקומפוזיציה נקבעת לפי כמות התוכן: פריט אחד או שניים בפריסה של שניים, לא שלוש עמודות עם עמודה ריקה. (ד) שטח ריק מכוון, כמו מרווח נשימה או רקע אמנותי, מותר כשהוא משרת את התוכן. (ה) חובה: מקום קבוע לטעינה (CLS ≤ 0.1, אותו סף), שימור סדר ה־DOM והקריאה במקלדת, קריאות וניגודיות, חוק המהירות, והנייד והטאבלט ללא שינוי כשהכלל נוגע למחשב בלבד. (ו) קבלה: צילום 1440px לפני/אחרי, מדידת CLS בבנייה מיוצרת מול הבסיס, והוכחת שימור בנייד ובטאבלט. היקף: משטחי סעיף 1; הרחבה למדורים נוספים בהחלטה נפרדת.

**11. כלל מחייב לכל האתר: כל גימטריה מוצגת היא לחיצה — הביטוי והמספר בנפרד (ZURIEL, 7.12.2026 · בתוקף מיידי, אינו חלק מ״יעד המוצר העתידי״ שבראש הסעיף).** בכל מקום שבו מוצגת גימטריה — דף הבית, כלל הפוסטים הישנים והחדשים, יחידות תוכן ותחנות גילוי, הטיקר, ״העת הזאת״, זרם המציאות, העולם, דפי מספר וביטוי, נושאים וגלריות, תצוגות חישוב מורחבות, המחשבון ויתר משטחי הגימטריה — הביטוי והמספר הם שני בקרים נפרדים, נגישים במקלדת (Enter ו־Space), ללא תלות בעיצוב, בכותב, בתאריך הפרסום או בשיטת החישוב. (א) **מנגנון אחד:** הבקר הקנוני הוא `GemOperand2029` (`GemExpression2029`, `GemValue2029`, `GemEquation2029`), הנכנס לחלונית המספר הקיימת (`shell.openNumber`); הדף בפוסט משתמש באותם כפתורי operand (`markLegacyEqualityLines`); אין מנגנון מקביל ואין עיצוב חדש (הבקר הוא `span` שנושא את סגנון הטקסט שסביבו). (ב) **שיטה:** השיטה מועברת רק כשהיא ידועה (מפתח שיטה רשום במנוע); כשאינה ידועה החלונית נפתחת על הביטוי והמספר והבדיקה במנוע נשארת צעד מפורש, ואין להציג אימות שלא בוצע. השיטה המדויקת של כל ממצא נשמרת כפי שהיא. (ג) **אין ניחוש:** ביטוי נקשר למספר רק כשהוא מוצהר או כשהוא ריצת המילים הקרובה שערכה הרגיל הוא המספר המוצהר; תאריך, שנה, כמות ומספר שאינם מוצהרים כגימטריה (בלי ״=״ או ״בגימטריה״ ובלי מבנה גימטריה של המשטח) לעולם אינם הופכים לגימטריה. מספר שאינו שלם מדויק נשאר טקסט. (ד) **חריג יחיד מאושר (ZURIEL, 7.12.2026):** פעולת חשבון פנימית שאינה גימטריה מוצהרת (ערך אות × מיקום, הפרשים, סכומים חלקיים בפירוט החישוב) אינה בקר; כל מקרה אחר — כרטיס־קישור, שורת רשימה, כותרת `details`, שלב השיטה — מוסדר במנגנון המשותף (קישור־כיסוי והבקרים מעליו, או בקר שעוצר את הלחיצה), בלי עיצוב חדש. חריג נוסף הוא החלטת ZURIEL. (ה) **אכיפה:** (1) `test/gematria-clickable-everywhere-2029.test.mjs` סורקת את כל `src/**/*.jsx`, מוודאת שהפוסט מסמן גימטריה מוצהרת בלי לנחש ושגימטריה היסטורית בשיטה רשומה שאינה רגיל נושאת את השיטה המוצהרת בלבד (טבלה סגורה); (2) `test/gematria-clickable-browser-2029.browser.mjs` בודקת בדפדפן אמיתי שביטוי ומספר בפוסט פותחים את חלונית המספר עם השיטה המוצהרת וסגירה מחזירה למקום הקריאה, וגימטריה היסטורית בשיטה רשומה שאינה רגיל מקבלת ביטוי רק כשהמנוע הקיים, באותה שיטה, מזהה ריצת מילים אחת בדיוק (אחרת הביטוי נשאר טקסט); (3) `test/gematria-clickable-functional-2029.test.mjs` מרנדרת רכיבים אמיתיים ובודקת שלחיצה ו־Enter ו־Space על כל ביטוי ועל כל מספר קוראים ל־`openNumber` עם הביטוי, המספר והשיטה המדויקים. (ו) **קבלה:** UNVERIFIED עד שמירה, רענון ושחזור בדפדפן מול האתר החי בנייד ובמחשב לפי §14.15 סעיף 9; PASS של CI אינו הוכחת שימוש.

**כללי יחס לסעיפים קיימים.** (1) §14.12 סעיף 2 וטבלת D (שורת "Not allowed": extra glow layer, extra blur) חלים כפי שהם בכל האתר; במשטחי סעיף 1 בלבד הם כפופים לתנאי סעיף 8 כאן, ללא מחיקת האיסור. (2) §14.14 פסקת ה־Scope ("The Home, the left rail, the Heichal, the Number page and the admin area are not redesigned now") נשמרת, פרט לחזית הגילוי בבית, לטיקר ול"העת הזאת" לפי סעיף זה; הסרגל השמאלי, ההיכל, דף המספר והניהול נשארים מחוץ להיקף. (3) §14.14 סעיף 3: היעד בתצוגה הוא החלונית הקיימת (`shell.openNumber`) עם אותו הקשר; כתובת השיתוף הקנונית `/number/<N>?focus=&method=` נשארת (הבהרה, לא החלפה). (4) §14.9 והפלטה אינם משתנים; החלה גורפת של בסיס הלילה הכחול דורשת תיאום ואישור נפרדים. (5) כפילות רשימה/מפה בבית: כלל נפרד בשלב הבא, ללא ריקון המפה.

> CHANGE-RECORD: 07.12.2026 · #337 · Human Gate ZURIEL (anchor the advanced design as the future product target) · adds §14.15 (PROPOSED: takes force only when merged on ZURIEL's exact approval) and updates the two §14.14 banners from BRANCH-ONLY to IN MAIN (#1657); no other rule of this contract changes. Branch `claude/design-anchor-20261207`, PR #1680.
> CHANGE-RECORD: 07.12.2026 · #337 · Human Gate ZURIEL (binding rule for the whole site: every displayed gematria is clickable, expression and number separately) · adds §14.15 item 11, widens §14.15 item 1 with (ח) so the rule is not limited to the live-grid surfaces and takes force immediately on merge on ZURIEL's exact approval; no other rule of this contract changes. Branch `claude/gematria-clickable-everywhere-20261207`. 07.12.2026 (order 337, continuation): item 11(ד) reduced to the ONE exemption ZURIEL approved (an internal arithmetic step that is not a stated gematria), the four other earlier exemptions are settled through the shared mechanism, historical gematria in a registered non-regular method keeps its stated method (closed wording table, never guessed), and item 11(ה) adds the functional click test; no design change.

### 14.16 מעטפת Royal 2029 · החלטות כיוון מאושרות · Human Gate ZURIEL · 17.12.2026

**סטטוס (17.12.2026).** אושר בתנאים (רישום `work_log:e78592c9-8d87-47cd-8731-24823b0a9609`) והוחל במסד: `canonical_ui_components_law` v14 ו־`canonical_colors_law` v4. **תחולה מבוקרת:** הסעיף מחייב את פיתוח Royal, את משטחי הפריוויו המבודדים ואת בדיקות הקבלה של מועמד שחרור; עד אישור מיזוג מפורש של ZURIEL `main` והייצור נשארים כפי שהם ואין לשחרר מועמד שאינו עומד ב־royal-parity-337 (מפקד פונקציונלי ומשפחות דפים כלולים). אין כאן תקופת ביניים בלתי מבוקרת: כל סטייה נבדקת בשער. אישור הנוסח אינו אישור כתיבה במוצר, מיזוג, שחרור, שינוי נעילה, הפעלת AI או שינוי דגל. הסעיף **מחליף חלקית** רק את הניסוחים המסומנים [מוחלף חלקית ב־§14.16] ב־§11.8, §14.5, §14.12 (סעיפים 3–5), §14.13 (עזרת עמוד) ובנספח המסגרת §3.5.3 ו־§10.12. כל שאר הסעיפים נשארים.

**רישום ב־`main` (21.12.2026).** הנוסח של סעיפים 1–11 נרשם ב־`main` כפי שאושר ב־17.12.2026, מהענף `claude/royal-integration-337-20261217` @19629bbe2, כדי ליישב את ההפניות לסעיף מהחוקים הפעילים `canonical_ui_components_law` v14 ו־`canonical_colors_law` v4. הרישום אינו אישור מיזוג לחבילת 337, ואינו משנה את התחולה המבוקרת שלמעלה. הסימונים בנספח המסגרת (§3.5.3, §10.12) נשארים בענף עד ליישור הנספח.

1. **סרגל תחתון.** סרגל אחד בחמש כניסות. הסדר הפיזי בעברית משמאל לימין: **כאן · גימטריה · רזיאל · עכשיו · עוד**. גימטריה פותחת את חלונית המספר והמחשבון הקנונית בהקשר הבחירה, או בקלט פתוח, ושומרת את מצב הנעילה הקנוני שלה. רזיאל פותח את החלונית הסגולה האחת. השיתוף נשאר ShareActions הקנוני, נגיש מתוך "עוד" ומפעולות התוכן, בלי אובדן יכולת, כתובת, OG, מדידה ונגישות. אין כפתור שישי ואין כפתור שיתוף קבוע נוסף. הסדר הפיזי באנגלית ייבחן בפריוויו ואינו הכרעה משתמעת.
2. **כאן, עכשיו ואזור שמאל.** "כאן" הוא מצפן זהוב: הקשר, מחקר והמסע שלי, עם מסלול חזרה מדויק. עדכונים יוצאים מההקרנה של הסרגל השמאלי ונשארים ב"עכשיו" (אותו קורא משותף, טיקר ונהר נשמרים; לא נמחק מידע ולא נבנה פיד מתחרה). כאן ורזיאל נפתחים בנפרד או זה לצד זה ברוחב מתאים. ResearchProvider נשאר הבעלים היחיד של עוגן, ביטוי, שיטה, תוצאה, מקור, חתך, כתובת וחזרה. הודעות קצרות מוגבלות ל־24 שעות ממקור מורשה; שער גילוי עתידי נשמר בלי מנגנון הטלה.
3. **כתר ורקע.** כתר דינמי: במרכז בכניסה, קומפקטי ליד הניווט במרחבי מחקר, שלם גם בצמצום, בלי קפיצות ועם מקום קבוע לכותרת, למקור ולחזרה גם במעבר שפה. הרקע שייך למרחב, עצמאי מהכתר, ואינו מזיז תוכן.
4. **מה זה.** צמוד לכותרת התוכן בהקשרה. נשמרים שם נגיש, יעד מגע 44px, סגירה ב־Escape והחזרת מיקוד.
5. **רזיאל.** בסרגל: רזיאל. בכותרת: רזיאל — הבינה המלכותית. במוקד תוכן: בינה מלאכותית · רזיאל. באנגלית: Raziel · Royal Intelligence. אותו רזיאל משותף לניתוח, הבנה, תרגום ושיחה. פתיחת ניתוח שמור מרחיבה אותו באותה חלונית ושומרת ספק, מקור והקשר, בלי בקשת מודל חדשה ובלי הרצה כפולה או אוטומטית.
6. **חומריות, פלטה ומצבים.** הצבעים והחומריות נקבעים **לפי תפקיד סמנטי** מתוך הטוקנים הקיימים, ובמשפחה משותפת אחת: מעטפת, תוכן, נתונים, גילוי, בינה ועזרה הם וריאציות. מצבי חוויה (מלכות, מצפה) ושלוש ערכות תאורה (יום, קלף, לילה) עצמאיים זה מזה ומהפריסה. ארבעה מצבי פריסה (גלישה, קריאה, מחקר, מיקוד) הם התאמה של אותה מעטפת לפי `workspace_layout_standard` v2, עם התאמה אוטומטית כברירת מחדל ובחירה ידנית עדיפה. **הפלטה האמנותית הסופית אינה נקבעת בסעיף זה**: היא תיקבע רק לאחר הקבלה החזותית של בעל האתר בפריוויו, ותתווסף אז לבעל הפלטה (`canonical_colors_law` v4). אין hex או גרדיאנט מקומי ברכיב.
7. **שימור ללא נסיגה (קבוע).** SEO וכתובות, מנועי אמת ותוצאות, פונקציונליות ויכולות קיימות, הרשאות ונעילות (רק דרך ה־resolver הקנוני), פרטיות, נגישות (44px, מקלדת, מופחת תנועה, שלוש ערכות, RTL/LTR, 320/360/390/1440), ביצועים (CLS עד 0.1). אישור עיצוב אינו אישור לשנות סמנטיקה, SEO או מנועי אמת. כל פער מהמוצר החי חוסם שחרור עד אישור מדויק (`royal-parity-337`).
8. **ביצועים.** שינוי במסגרת הוא **החלפה נטו־אפס**: מה שהוחלף מוסר, ו־`frameCssGzip`/`frameJsGzip`/`eagerJsGzip` אינם גדלים. אין העלאת baseline ואין החלשת שער ב־main. פריוויו מבודד שאינו ניתן למיזוג רשאי להריץ את שער התקציב במצב דיווח (CLAUDE.md, חוק מהירות סעיף 14); **מועמד לשחרור חייב לעבור את השער במלואו**, לאחר החלפה נטו־אפס.
9. **Royal Foundation** היא הספרייה הקנונית והמחייבת לכל הסוכנים ולכל משטח עתידי (`canonical_ui_components_law` v14).
10. **קבלה.** שתי הקבלות של §12.1.1 (טכנית וחזותית) נדרשות לפני שחרור, והפלטה נבחרת בקבלה החזותית.
11. **DESIGN IN PLACE · חוק עבודה רוחבי לכל הסוכנים, Codex וClaude (ZURIEL, 17.12.2026 · יומן `cc9a1ef2-354a-43a6-8842-9828a9168779`).** בקשת עיצוב מתחילה מקוד מוצר אמיתי בענף מבודד ומרכיב קיים בספריית Royal Foundation; אין פירוק מנגנון, החלפה מקבילה, הסרת יכולת או אב טיפוס עצמאי בלי הצדקה ואישור נפרד. **לפני שינוי:** מפקד יכולות ופעולות במשטחים המושפעים מול בסיס SHA מאומת (`node scripts/royal-parity-2029.mjs census`, ו־`urls` למפקד הכתובות), עם מיפוי רכיב · פעולה · הרשאה · מקור · תוצאה. **אחרי שינוי:** השוואה סטטית ובדיקות התנהגות בפועל (אורח, רשום ומנהל בסביבת QA מבודדת בלבד; משפחות דפים ומקרי קצה; SEO ומנועי אמת; ללא כתיבות ניסוי בייצור), ו־`node scripts/royal-parity-2029.mjs release-check`. יכולת חסרה או לא מאומתת מהותית חוסמת קבלה ושחרור; חריג רק באישור מדויק של ZURIEL ב־`parity-approvals.json`. אין להתאים בדיקה כדי להסתיר נסיגה — התאמת ציפייה רק להחלטה מאושרת. ביקורת עצמאית לפני שחרור. האכיפה היא הרחבת `royal-parity-337`, לא מערכת מקבילה.
12. **חופש עיצובי ומרחב פתוח — הוחלפו ב־§14.17 (21.12.2026).** הנוסחים של 18.12.2026 לסעיפים 12 ו־13 הוצעו ולא הוחלו, ותחולתם הייתה משטח אחרי משטח. הם נשמרים בהיסטוריה של הענף `claude/royal-integration-337-20261217` @19629bbe2, ובמקומם חל §14.17 על כל האתר.

### 14.17 הארמון המלכותי הפתוח · חופש אמנותי ומרחב פתוח כברירת מחדל · Human Gate ZURIEL · 21.12.2026

**סטטוס.** כיוון אושר על ידי ZURIEL ב־21.12.2026: «מאשר את כיוון הארמון המלכותי הפתוח … הדגש הוא חופש אמנותי רחב, לא רק הסרת מסגרות … אחידות משמעות ופעולות אינה מחייבת אחידות חזותית בכל המרחבים. אפשר לכל חדר בארמון לקבל אופי אמנותי ייחודי, במסגרת Royal Foundation». הסעיף נכנס לתוקף עם המיזוג שלו ל־`main` ועם החלת `canonical_ui_components_law` v15, כחבילה אחת ובאישור מפורש של ZURIEL. הוא מרחיב את §14.12–14.16 (EXTEND_EXISTING). אין בו חוזה, בעלים, ספרייה או שער בדיקות חדשים. הוא אינו משנה דבר בייצור מעצמו, ואינו אישור לפריסה.

תקופת העיצוב המלכותי המבוססת על כרטיסים מסתיימת. מתחילה תקופת **הארמון המלכותי הפתוח**: האתר הוא ארמון, וכל מרחב בו הוא חדר.

1. **חופש אמנותי רחב לכל הסוכנים.** מותר להמציא צורות הצגה חדשות, ולא רק לשנות או להסיר מסגרות. מותרים קומפוזיציה, טיפוגרפיה, חומריות, זכוכית (glass-1/2/3), עומק, תאורה, קווי אור, הילות, תנועה, תלת־ממד ואינטראקטיביות. הבחירה נעשית לפי התוכן, הצורך והייחוס. אין תבנית פריסה, צורת מיכל או סגנון אחד שמחויבים בכל המרחבים. אין צורך בהחלטה נפרדת לכל משטח: כל עבודת עיצוב רשאית להחיל את הסעיף על המשטח שהיא נוגעת בו, לפי DESIGN IN PLACE (§14.16 סעיף 11).
2. **כל חדר והאופי שלו.**
   - כל מרחב רשאי לקבל אופי אמנותי ייחודי משלו: חומר, אור, תנועה, קצב וצורת הצגה. דוגמאות למרחבים: הבית, העולם, הפוסטים, דף המספר, ההיכל, המחשבון, הצופן, הקהילה, רזיאל והאזור האישי.
   - **מה שמאחד את הארמון** הוא Royal Foundation, תפקידי הצבע, הכתר והמעטפת האחת. **אחידות חזותית בין החדרים אינה נדרשת.**
   - עיצובים מקומיים שכבר אושרו נשארים אופי החדר שלהם, עד שבעל האתר פותח אותם מחדש: המספר בכחול מחקר (§6.1), צבעי מטריצת הצופן, ההיכל, רזיאל ובית המדרש. [מוחלף חלקית ב־§14.20: נפתחו לבחינה מחדש ומשמשים ייחוס]
3. **אחידות משמעות ופעולות.**
   - אותה פעולה נושאת אותו שם, אותה התנהגות ואותה תוצאה בכל חדר: למשל שיתוף, שמירה, פתיחת מספר, חזרה, «מה זה» ורזיאל.
   - אותו מצב נושא אותה משמעות: למשל נבחר, נעול, בבנייה, טרם אומת, פרטי וציבורי.
   - מכאן שהאחידות נדרשת במשמעות, בשם, בהתנהגות ובנגישות. אין חובה שהצורה החזותית תהיה אחידה, כל עוד המשתמש מזהה את הפעולה ואינו מתבלבל.
4. **מרחב פתוח כברירת מחדל.**
   - בכל משטח 2029, התוכן, האמנות, הכותרת, המספר, התמונה והסרטון עומדים במרחב הפתוח של הדף.
   - אין צורך במסגרת, במילוי מלבני, בצל מעטפת או בפינות מעוגלות כתבנית.
   - «כרטיס דף» שעוטף משטח שלם אינו נדרש.
5. **קופסה היא כלי ולא תבנית.** קופסה (מסגרת, מילוי, צל או רדיוס) מותרת כשיש לה תפקיד:
   - שדה קלט או בקר;
   - פריט שהוא עצמו פעולה, בחירה או פריט נבחר;
   - חלונית או גיליון שנפתחים מעל התוכן;
   - אזור גלילה מוגדר;
   - קבוצת נתונים שנקראת יחד;
   - הפרדה שנדרשת לניגודיות או לקריאות.

   אין להסיר רכיב, פעולה או חיבור לוגי רק כדי להסיר את המסגרת שלו.
6. **רצפה קבועה שאינה נפתחת לחופש:**
   - (א) **Royal Foundation** היא הספרייה האחת (`canonical_ui_components_law`). המשפחות שלה מאורגנות לפי תפקיד: מעטפת, תוכן, נתונים וגילוי. המשפחות הן וריאציות ולא תבניות קשיחות.
     - צורת הצגה חדשה נכנסת כווריאציה של רכיב קיים או כהרחבה שלו, אחרי סריקת בעלים (EXTEND_EXISTING).
     - אין רכיב, ספרייה או דף רכיבים מקבילים.
     - צורה שהומצאה בחדר אחד ונמצאה שימושית נרשמת ב־Royal Foundation, ואינה מועתקת בין חדרים.
   - (ב) **צבע וחומר** נקבעים לפי תפקיד סמנטי ומטוקנים בלבד (`canonical_colors_law`).
     - ערך פריוויו חדש נשמר כמשתנה אחד.
     - צבע, גרדיאנט או צל שאינם בפלטה עוברים לבעל הפלטה בקבלה החזותית.
     - במועמד לשחרור אין hex או גרדיאנט מקומי ברכיב.
   - (ג) **שימור יכולות ללא נסיגה:** פעולות, הרשאות ונעילות, מנועי אמת, SEO, כתובות ונתונים (§14.16 סעיפים 7 ו־11, `royal-parity-337`).
   - (ד) **נגישות:**
     - יעד מגע ≥ 44px, מקלדת ומוקד גלוי, וקורא מסך.
     - תנועה מופחתת: כל תנועה, תלת־ממד ואינטראקציה אמביינטית נעצרים או מוחלפים במצב סטטי. גם `forced-colors` נשמר.
     - ניגודיות 4.5:1 (3:1 לטקסט גדול), נמדדת מול הרקע בפועל, כולל אמנות ותאורה שמאחורי הטקסט.
     - שלוש ערכות תאורה, RTL ו־LTR, וברוחבים 320/360/390/1440.
     - אינטראקטיביות זמינה גם במקלדת ובמגע, ואינה התנאי היחיד להגעה לתוכן או לפעולה.
   - (ה) **מהירות** לפי חוק המהירות (`CLAUDE.md`):
     - החלפה נטו־אפס במסגרת (§14.16 סעיף 8), בלי העלאת סף ובלי החלשת שער.
     - CLS ≤ 0.1, ו־0 במאמר השרת.
     - אמנות, תלת־ממד, תנועה ואינטראקטיביות נטענים לפי התקרבות או פעולה, ומושהים מחוץ לתצוגה. התוכן המרכזי והפעולה הראשית מקבלים קדימות.
     - מוקד תנועה אמביינטי אחד לכל היותר בתצוגה (§14.15 סעיף 8).
   - (ו) **פרטיות:** אין מידע אישי באמנות, בכתובת או בטלמטריה, ותוכן פרטי אינו מוצג כאמנות ציבורית.
   - (ז) **ארכיטקטורה אחת:** מעטפת אחת, סרגל אחד, `ResearchProvider` אחד ומקור עדכונים אחד. עיצוב של חדר אינו יוצר בעלים, מאגר או מנגנון מקבילים.
   - (ח) **מה נשמר ללא שינוי:** חוק שורה מלאה, §8.3 (תוכן גלוי לפני כניסה), חוק אינדוקס פתוח, שמות, §14.2 (פעולה ראשית; מילוי הזהב לפי §14.18 סעיף 6), §14.14 סעיף 5 והסרגלים (§14.9, §11, §14.5, §14.16). [מוחלף חלקית ב־§14.20: מראה הסרגלים פתוח לבחינה; פעולותיהם והרשאותיהם נשמרות]
7. **מרחב פתוח אינו ריק.**
   - חוק שורה מלאה ממשיך לחול על פריטים קצרים: שורות סטטיסטיקה, תגיות, חיוויים וקישורים.
   - המרחב הפתוח חל על הבמה האמנותית ועל התוכן.
   - שורה רחבה שרובה ריקה עדיין אסורה.
8. **קבלה.**
   - שתי הקבלות של §12.1.1 (טכנית וחזותית) נשארות.
   - הייחוס החזותי הוא החדר המאושר בפריוויו. הייחוס נבחר חדר אחרי חדר, ואינו מוחל אוטומטית על חדרים אחרים.
   - האזור האישי נשאר ייחוס לשפה: מדליונים, כפתורים, קווי זהב וצבעי פעולה. הוא אינו ייחוס לצורת המיכל.
   - בייצור אין שינוי גורף מכוח הסעיף. משטח חי משתנה רק בעבודה שעוברת פריוויו, שימור, מהירות וקבלה, ומשוחרר באישור לפי §0.4.
9. **מה מוחלף.** הסימון [מוחלף חלקית ב־§14.17] נוסף רק במקומות האלה:
   - §14.1: `.r29-hall` כמיכל חובה.
   - §14.12 סעיף 2: האיסור על טשטוש, תלת־ממד ותנועה.
   - §14.12 טבלה D: שורת Surface.
   - §14.16 סעיפים 12–13: הוחלפו בסעיף זה.

   כל שאר הסעיפים נשארים.

10. **תקן רוחבי מחייב לכל הסוכנים (ZURIEL, 29.12.2026, 337; אושר עקרונית באותו יום).** התקן חל על כל דף, חדר וגיליון חדשים או משתנים, בתוך הארמון הפתוח ולא מעליו. הוא אינו מחליף את סעיפים 1–9 ואינו מבטל אופי חדר שאושר. הוא תקן כללי: הוא קובע תפקידים וכללים, ואינו קובע פריסה. פתרון פריסה מסוים של חדר (למשל הקהילה) נכתב בחוזה של אותו חדר ואינו חל על חדר אחר.
    - **ארבעה תפקידים, כל אחד לתפקיד אחד:**
      - **מדליון** משמש לזהות ולפעולה מרכזית (אדם, חדר, הפעולה הראשית של הדף).
      - **שער** משמש לכניסה למרחב: שורה אחת דקה, מתקפלת, שאומרת איפה הקורא נמצא ומה פתוח לפניו.
      - **חוט זהב** משמש לרצף של תוכן וגילויים (שרשור, ציר, סדרה). קו, לא מסגרת.
      - **קופסה** מותרת רק כשיש לה תפקיד ממשי לפי סעיף 5.
    - **מרחב פתוח.** כותרות, תמונות, תוכן, רשימות ולשוניות עומדים במרחב הפתוח של הדף. הנבחר מסומן בצבע ובקו, לא בקופסה.
    - **איסורים.** אין קופסה בתוך קופסה. אין שני כפתורים או קישורים לאותה פעולה (מאחדים; הפעולה נשארת אחת עם שם אחד). אין כותרת שחוזרת על מה שכבר נאמר באותו מסך. אין שטח ריק שאינו משרת את העיצוב; חוק שורה מלאה (סעיף 7) נשאר.
    - **חכם בנייד ובמחשב.** אותו תוכן ואותו סימון, והרוחב והכמות מכריעים את הפריסה. אין דף נפרד לנייד, ואין עמודות ריקות כשהתוכן מועט.
    - **חופש הפריסה.** אין חובה להשתמש בעמודות, בחוט זהב או בכל צורה אחרת כשאינן מתאימות לתוכן החדר. התקן אוסר רעש (קופסה, כפילות, ריק), ואינו כופה צורה.
    - **שימור.** אין הסרה של פעולה, יכולת או הרשאה כדי להשיג מראה נקי; מה שאינו נחוץ ברגע נקרא מקופל, לא נמחק.
    - **חובת הכלים.** כל סוכן משתמש ב־Royal Foundation ובתוספי העיצוב המקצועיים הזמינים לו (`royal-design`) לפי §14.19; הצהרת `DESIGN_2029` מציינת את התקן.
    - **חופש אמנותי.** כל חדר שומר על האופי הייחודי שלו (§14.17 סעיף 2).
    - **בדיקה.** הקבלה כוללת שלוש ערכות תאורה (יום, לילה, קלף), נייד ומחשב, נגישות (סעיף 6ד), מהירות (סעיף 6ה) והתאמה לרקע (סעיף 11).
11. **התאמה אוטומטית לרקע (ZURIEL, 29.12.2026, 337).** כל טקסט, כותרת, מדליון, כפתור וסרגל נשארים קריאים בכל מצב של הרקע: תמונה, תאורה משתנה, אנימציה ותלת־ממד.
    - **אמצעים.** הצללה חכמה, גרדיאנט שקוף, עומק והילה, לפי הצורך ובדומה להיכל הספרים, דרך מנגנוני Royal Foundation הקיימים בלבד: `data-veil` (ברירת מחדל, `foot`, `side`, `glass`) ו־`data-veil-ink` מ־`royalArt2029.css`, והטוקנים שלו. אין מנגנון מקביל.
    - **חדר שעוד לא חובר לשכבת האמנות.** `data-veil` פועל רק בתוך `.r29-art` או בחדר שרשום ב־`ROYAL_ART_CONNECTED_2029`. בחדר אחר משיגים אותה הצללה ב־CSS הקיים של החדר (גרדיאנט שקוף, צל, `mask`) ובצבעי הערכה, בלי ליצור רכיב או מנגנון משותף חדש. אין לחבר חדר לשכבה רק כדי לעמוד בסעיף; חיבור נשאר באישור מפורש.
    - **אסור.** לפתור קריאות בהחזרת קופסה, מסגרת או מילוי מלבני, ולא בכיסוי האמנות או בעמעום שלה. מי שאינו מצליח בהצללה מדווח, ואינו מחזיר קופסה.
    - **מדידה.** הניגודיות נמדדת מול הפיקסלים שהמבקר רואה, לאורך כל תנועת הרקע, ביום, בלילה ובקלף, בנייד ובמחשב: לפחות 4.5:1, ו־3:1 לטקסט גדול (`measureLegibility` ב־`scripts/lib/legibility2029.mjs`, ו־`test/royal-legibility-337.test.mjs`). `forced-colors`, ניגודיות מוגברת והפחתת שקיפות נשמרים.
    - **אוטומטי.** הבדיקה והתיקון הם חלק מעבודתו של כל סוכן, לפני הצגה, ומשער הקבלה הקיים (`royal-design` §5, `site-check`), בלי בקשה נפרדת מבעל האתר. תוצאה מתחת לסף חוסמת הצגה לקבלה עד תיקון.
    - **בלי עומס.** ההצללה נעשית ב־CSS בלבד (גרדיאנט, צל, `mask`), בלי JavaScript בזמן ריצה, בלי בקשה נוספת ובלי שכבה שמוסיפה עבודת ציור רציפה. המדידה רצה בבדיקה ובקבלה, לא אצל המבקר.

> CHANGE-RECORD: 30.12.2026 · #337 · Human Gate ZURIEL (29.12.2026, approved in principle; journal `f88b1af4`, `05f02ab3`) · adds §14.17 items 10–11 (the cross-site open standard, and legibility over every background). Takes force only when merged on ZURIEL's exact approval; items 1–9 and every other rule of this contract stay. PR #1929.

### 14.18 ערכת הלילה: ספיר כהה בכל המשטחים, וסרגל תחתון אחד · Human Gate ZURIEL · 23–24.12.2026

ZURIEL, 23.12.2026: «מאשר עקרונית את כיוון הספיר הכהה במקום המשטחים החומים בערכת הלילה, תוך שמירה על זהב, עומק וחופש אמנותי. הצג את
השינוי בספרייה לפני החלתו.» ‏24.12.2026: «להפוך את הכל למלכותי ויש גם את הסרגל התחתון למטה».

1. **משטחי הלילה.** הערכים יושבים רק ב־`src/lib/paletteTokens2029.js`: `pageBg #050B1D` · `card #0A1530` · `cardSoft #0F2045` ·
   `cardRaised #142A58` · `frame #081228` · `frameSoft #0E1C3C`. אין משטח חום בלילה. הסעיף מחליף את "Pages and posts keep their warmth"
   שב־§14.9. ערכות היום והקלף אינן משתנות.
2. **זהב הוא אור, קו ודיו, ולא מילוי של משטח.** מילוי זהב שקוף מעל לוח כהה נראה חום. לכן כל שטיפת צבע בשכבה המשותפת (`royal2029.css`) נושאת
   בלילה רק `--r29-own` מהגוון שלה מעל ספיר, והגוון המלא נשאר במסגרת, בטקסט ובסמל. אור הכתר באולם ארוך שומר על גובהו ואינו מציף את העמוד.
3. **סרגל תחתון אחד.** הסרגל הכללי וסרגל הכלי (הצופן) חולקים גוף אחד, סמלי קו בזהב, תוויות של 14px, מונה כמטבע זהב ליד הסמל, ו"בבנייה"
   באותה שורה עם השם. הפעולות, הסדר, הנעילות והתוויות אינם משתנים.
4. **חופש אמנותי.** §14.17 נשאר בתוקף. עיצוב שאושר בחדר מסוים שומר על צבעיו.
5. **מקור אחד, גם בפריוויו.** משטח רגיל קורא את משתני הפלטה. חדר שיש לו קרקע משלו קורא `royalGround`, `royalGold` ו־`onRoyalGold` דרך
   `royalRoomVars`. אין העתק מקומי של ערך. תמונה, יצירה וחומר מצויר אינם משטח ממשק. היישור לפי סשן:
   `docs/reviews/royal-night-alignment-337-20261224/README.md`.
6. **הפעולה הראשית בזהב (ZURIEL, 24.12.2026: «והכפתור הצהוב בסדר»).** מילוי אחד בשלוש הערכות, `accentBtn`, ועליו דיו כהה אחד,
   `onAccentBtn`. שניהם יושבים ב־`src/lib/paletteTokens2029.js`. לשונית, מתג או תיבה שנבחרו נשארים בכחול מלכותי עם `onAccent`, כדי שפעולה
   ומצב לא ייראו אותו הדבר. הזהב כאן הוא זהב אטום ובהיר, ולכן אינו נראה חום. זהב אינו סימן לאימות, לאיכות או להצלחה.

### 14.19 Royal Foundation כברירת מחדל בקוד, מיומנות אחת ושער אחד · Human Gate ZURIEL · 26.12.2026

**סטטוס: בתוקף** מהמיזוג שאישר ZURIEL ב־26.12.2026 (#1857, יומן `0e0fc977`). המיזוג אינו חיבור של האמנות החדשה לחדר קיים. הסעיף מרחיב את §14.17 ואת §14.18 (EXTEND_EXISTING), ואינו חוזה, ספרייה או שער נוסף. החלטות: יומן `75a66f15`, `d0783eb7`.

ZURIEL: «אני רוצה שהעיצוב המלכותי הפתוח שאישרתי יהיה ברירת המחדל בפועל בקוד, ולא רק בחוזים.» «כל דף חדש חייב לרשת אוטומטית את השפה המלכותית
המאושרת, כולל טעינה, שגיאות, טפסים, חלוניות וכפתורים.» «אל תגביל את חופש היצירה המלכותי או תחזיר את הקופסאות הישנות.»

1. **מה שאושר אינו משתנה** [מוחלף ב־§14.20: עיצוב שאושר הוא ייחוס; האתר החי אינו משתנה בלי קבלה] (יומן `e0926fe2`, 26.12.2026). המעטפת כולה, הרקעים בבית ובכניסה להיכל, המבנה של כל חדר שאושר, הסטטיסטיקה, המדים והמחוונים
   נשארים כפי שהם. שינוי בתשתית משותפת אינו דורס עיצוב מקומי, גם לא בעקיפין.
2. **שכבת אמנות אחת, נפרדת וכבויה.** החומר החדש יושב ב־`royalArt2029.css` ובערכה אחת, `src/lib/royalArtKit2029.js`. חדר לובש אותו רק כשהוא רשום
   ב־`src/lib/royalArtRooms2029.js` עם מזהה האישור. **דף חדש** נרשם שם מהיום הראשון, ואז אלמנט בלי מחלקה מקבל את מראה המשפחה: כותרת, טקסט, רשימה, קישור,
   כפתור, שדה, תיבת סימון, טבלה, טופס, הודעה וחלונית. קופסה מופיעה רק עם תפקיד: פקד, או `data-box="field|choice|sheet|scroll|data|contrast"`.
3. **רקע חופשי, טקסט קריא.** `.r29-scene`, ‏`.r29-scenery` ו־`data-veil` (רך, `foot`, ‏`side`, ‏`glass`) נותנים הצללה בלי קופסה. הניגודיות נמדדת
   לאורך התנועה, בשלוש הערכות, עם `scripts/lib/legibility2029.mjs`.
4. **צבעי חדר** מוכרזים פעם אחת בשם `--room-…` או `--art-…`. יצירה חופשית תחת `.r29-scenery` או `data-art`.
5. **שער אחד, הקיים.** סריקת משפחות העיצוב מקבלת בדיקה חוסמת, `scripts/report-design-families-2029.mjs --check`: קובץ חדש נקי, וקובץ קיים אינו
   מוסיף. הבסיס של השינוי הוא המידה, ולכן אין סף שאפשר להעלות. חדר שאושר שומר על צבעיו בציון ההחלטה בראש הקובץ:
   ‏`/* approved-design: <מזהה יומן> */`.
6. **מיומנות אחת לכל הסוכנים:** [Royal Design](docs/agent-workflows/royal-design.md). הכלים משתנים לפי הסביבה, התקן אינו משתנה. בכל PR שמשנה
   תצוגה נרשמת שורת `DESIGN_2029`: רכיבים, כלים, מצבים, מה נבדק ומה לא, ומקור ההחלטה.
7. **אמנות מתחלפת בלי לגעת בקוד.** [חל על נכסים מתחלפים; קוד התצוגה, התנועה והאינטראקציה של יצירה מאושרת נכנסים לקבצי החדר לפי §12.1.1 ו־§14.20 סעיף 3] תוצר של Product Design נכנס דרך הערכה בלבד, אחרי בדיקת גודל, שקיפות ומשקל (`scripts/royal-art/`). רכיב מבקש
   משבצת ולא קובץ. הסרת הערכה מחזירה את מה שהיה. הכניסה להיכל היא חריג אמנותי מאושר: המקור נשמר, והחלפה נעשית רק אחרי בחירה של ZURIEL.
8. **רציפות תצוגה בכל הארמון** (ZURIEL, 26.12.2026, יומן `0e0fc977`; נכנס לתוקף במיזוג). בכניסה ישירה מגוגל ובמעבר בין חדרים, הפריים הראשון הוא החדר עצמו:
   אותו מקום, גודל, צבע ומילים כמו בדף המוכן. אין כיתוב שמתחלף, רקע שמצטרף מאוחר או מסך טעינה מלאכותי, ואין הסתרת תוכן ממנועי חיפוש. המנגנון אחד,
   ‏`public-reading-deploy/room-opening.js`, והוא מצייר את החדרים האמיתיים בזמן הבנייה. כתובת ציבורית חדשה נרשמת בו או מקבלת סיבה כתובה, והשער הקיים בודק זאת.
9. **מה שכל חדר יורש** (ZURIEL, 27.12.2026, יומן `d594a324`, `11fd2ef3`, `d1138a4b`). סימן "מה זה?" אחד צמוד לשם החדר (`RoomTitle`, ושתי שורות ב־`RoomHelp.jsx`),
   ופס המתנה אחד לכל חלק שעוד מגיע (`WaitingLine`, הצורה הקצרה של `CanonicalProgress`). הבנייה מציירת כל חדר אמיתי ונעצרת אם אחד מהם חסר
   (`scripts/lib/room-standards.mjs`). חדר שעדיין מוחרג רשום שם עם סיבה, והרשימה רק מתקצרת. הצורה האמנותית של החדר חופשית כמו קודם.
10. **הוכחת אימוץ וקבלה חזותית** (ZURIEL, 28.12.2026, יומן `6fa2df43`, ‏`3d99741b`; נכנס לתוקף במיזוג באישורו המדויק). רכיב יסוד גמור רק כשהחדרים משתמשים בו.
   ‏`report-design-families-2029.mjs --adoption` קורא מהקוד, לכל רכיב ולכל חדר, מי משתמש בו, מי עדיין מצייר גרסה משלו, ומה מצבו: מתוכנן, בפריוויו, ממתין, מוזג, נפרס,
   או נראה באתר החי. רכיב בלי אף חדר נושא סיבה כתובה, וחדר אינו מאבד רכיב בלי סיבה והחלטה. מה שכבר קיים נרשם כפער ואינו חוסם שחרור.
   איכות נשפטת על תמונות ולא על בדיקה ירוקה: צבע, תאורה, ניגודיות, קריאות, חומריות והרמוניה מלכותית, בשלוש הערכות, בנייד ובמחשב, בשדה `look` של `DESIGN_2029`.
   מי שלא פתח את התמונות כותב "לא נשפט". אין חזרה לקופסאות כדי לפתור קריאות.

### 14.20 שפה אחת, חופש אמנותי מלא והובלה אמנותית · ריכוז החלטות העיצוב · Human Gate ZURIEL · 2.1.2027

**סטטוס.** הוראות בעל האתר בצ׳אט ישיר, 2.1.2027 (יומן `988f9f80`). ההוראה תקפה כהוראת בעלים; הנוסח נכנס ל־`main` במיזוג באישורו המדויק. הרחבה של §14.17–14.19, בלי חוזה, ספרייה, שער או תוכנית נוספים.

ZURIEL: «שפה משותפת אחת, אבל חופש אמנותי ושיקול דעת מקצועי מלא בהתאם לתוכן ולסיטואציה.» «עיצוב קודם הוא נקודת ייחוס ולא מגבלה על הצעת פתרון טוב יותר.» «Product Design ב־Work הוא המוביל האמנותי של הארמון.»

1. **מה משותף.** השפה המשותפת היא משמעות וחיבורים ולא מראה אחיד: Royal Foundation כספרייה אחת, תפקידי הצבע, אותה פעולה באותו שם ובאותה התנהגות, נגישות וארכיטקטורה אחת. בכל מרחב הצורה נקבעת לפי התוכן והסיטואציה.
2. **הכול פתוח לבחינה מחדש.** רקעים, תאורה, מבנים, רכיבים, סרגלים ואינטראקציות, בכל מרחבי האתר, כולל מה שאושר בעבר. עיצוב קודם נשמר, משווים אליו ואפשר לחזור אליו; הוא אינו מגבלה. בכל מקום בחוזה או במיומנות שבו עיצוב קודם מוגדר כקבוע או כמוגן, הוא נקרא כייחוס לפי סעיף זה.
3. **תפקידים.**
   - **Product Design ב־Work** מוביל את האמנות: מציע ומעצב. ZURIEL מאשר.
   - **מנהל השחרורים** מסדיר את Royal Foundation, גרסת הייחוס המשותפת, ההגדרות, החיבורים ושיטת המסירה, וקולט, מקבל ומשחרר. אינו יוצר אמנות.
   - **Codex** מממש את היצירה המאושרת בקוד המוצר, בלי לעצב אותה מחדש.
   - **Product Design** מבקר שוב את התוצאה הממומשת לפני הקבלה. הביקורת נוספת על הביקורת העצמאית של §12.1.2 ועל בדיקת שימור התפקוד, ואינה מחליפה אותן.
   - בעלות הכתיבה על קבצים ותחומים אינה משתנה: כותב אחד לכל תחום.
   - **מאושר פירושו מחייב** (ZURIEL, ‏2.1.2027, יומן `ac404029`). החופש האמנותי של סעיף 2 חל בזמן היצירה: Product Design רשאי להציע שיפור לכל דבר. מרגע אישור בעל האתר, היצירה המדויקת היא הייחוס החזותי והתפקודי המחייב למימוש, והמוצר הקיים הוא ייחוס טכנולוגי. Codex מחבר את המנועים ליצירה. פער מהותי מובא מראש, עם ראיה וחלופה, להכרעת בעל האתר. שיטת המימוש, סדר השימוש בקוד המקורי וההשוואה המוקדמת: §12.1.1. הקבלות שאחרי המימוש (ביקורת Product Design, ביקורת עצמאית §12.1.2 וקבלת ZURIEL) אינן משתנות.
4. **מה לא נפתח, כי אינו אמנות:** יכולות, פעולות, הרשאות ונעילות; מנועי אמת ונתונים; כתובות ו־SEO; מקורות ועיצובים קודמים (נשמרים ב־Git); פרטיות, זהות ציבורית ודבר המערכת; נגישות (§14.17 סעיף 6ד); מהירות (חוק המהירות); תוכן גלוי (§8.3), אינדוקס פתוח ושורה מלאה; מעטפת אחת ומנוע אחד.
5. **חלופה רק כשיש שיפור ממשי.** כל חלופה אומרת מה היא משפרת (הבנה, ניווט, קריאות, נגישות, מהירות, אמנות) ומוצגת ליד הייחוס ב־390 וב־1440. כשאין שיפור, רושמים ״הייחוס נשאר״ עם הסיבה.
6. **אין שינוי אוטומטי.** האתר החי נשאר כפי שהוא עד קבלה. המסלול: פריוויו פרטי, אישור ZURIEL ליצירה, מימוש Codex, השוואה מוקדמת (§12.1.1), קליטה ובדיקות, ביקורת חזותית של Product Design, ביקורת עצמאית (§12.1.2), קבלת ZURIEL, ואז מיזוג ופריסה באישורים נפרדים (`CLAUDE.md` §0.4). שיטת המסירה: [Royal Design §0א](docs/agent-workflows/royal-design.md).
7. **סדר ותלויות.** מבחן מעשי: הצופן, ההיכל ורזיאל, ואחריו הרחבה בהדרגה לפי [תוכנית האב](docs/2029-implementation-dependency-plan-v1.md). סדר התלויות אינו משתנה, ובכלל זה: שלב א׳ והחזרה לעולם ולצופן לפני שלב ב׳ של המעטפת (יומן `30666de1`, `3d99741b`).
8. **ריכוז ההחלטות מהשבועות האחרונים.** ״תקף״ מחייב. ״ייחוס״ הוא נקודת השוואה שאפשר להציע טוב ממנה לפי סעיפים 2, 5 ו־6.

| נושא | מקור | מעמד מ־2.1.2027 |
|---|---|---|
| מרחב פתוח; קופסה רק עם תפקיד; מדליון, שער וחוט זהב; קריאות מעל כל רקע | §14.17 (21.12, 29.12) | תקף |
| ברירת מחדל מלכותית בקוד, שער אחד, רציפות מהפריים הראשון, אימוץ וקבלה חזותית | §14.19 (26–28.12) | תקף, מלבד סעיף 1 |
| ביקורת עצמאית; שפה, רכיבים וגרסת ייחוס משותפים | §12.1.2–12.1.3 (30.12, `a601d13d`) | תקף |
| אמנות מ־Product Design ומ־Creative Production, לא ממחוללים עצמאיים; נקודת החלפה אחת לנכסים | `a99a5132` (26.12), §14.19 סעיף 7 | תקף |
| חוויה עשירה אבל רגועה, בלי תנועה מתמדת | `a99a5132` | תקף |
| ארכיטקטורת מקדש וארמון רק בשער הבית; בשאר מרחבים פתוחים בלי עמודים וקשתות קבועים | `a99a5132` | ייחוס |
| ספיר להיכל, בורדו לצופן ולגילויים מיוחדים, סגול לרזיאל, טורקיז לידע | `a99a5132` | ייחוס; תפקידי הצבע נשארים |
| ״מה שאושר אינו משתנה״: מעטפת, רקעי הבית והכניסה להיכל, מבנה החדרים | `e0926fe2` (26.12) | ייחוס; היכולות נשמרות |
| שפת Royal Essence ונכסיה | `cff63044` (26.12) | ייחוס |
| ערכת לילה ספיר, סרגל תחתון אחד, זהב לפעולה הראשית | §14.18 (23–24.12) | המשמעות וההתנהגות תקפות; המראה ייחוס |
| מעטפת Royal 2029 | §14.16 (17.12) | היכולות תקפות; המראה ייחוס |
| פוסטים: יחידות חיות, צבע לפי תוכן, יישור לפי שורות | §14.14 | ההתנהגות תקפה; המראה ייחוס |
| אבני חן גדולות נשמרות בצד ואינן מוצגות | `36d875b0` (23.12) | תקף כרגע |
| חלון הסטורי של אור הגאולה מקבל עיצוב מלכותי חדש | `5e9f8f7a` (23.12) | בקשה פתוחה |
| פוטר עם ״כלים״ | `ebfb1fd5` (28.12) | אושר למימוש בפריוויו; ממתין לקבלה |
| מימד חמש: העיצוב וחמשת החדרים | `f744bc3e` (29.12) | תקף; המראה ייחוס |
| צופן: כניסה מלכותית אחת ומעבר לכלים מקצועיים; חמש שיטות ליד ״גלה לי״; אוצר הגילויים בהיכל; היקף הפרסום הראשון | `e92ec519`, `937c4249` (29.12) | תקף כהחלטות מוצר; הצורה בידי Product Design |
| אין שטחים ריקים בנייד | `937c4249` | תקף |
| קו הצופן המלכותי וארבעת מרחבי הגילוי | `a11b3357`, `3721c91a` | ייחוס אמנותי |
| הארמון המאוחד, החזרת מנגנוני ההצלחה, תשתית גילוי אחת | `553c0504`, `d7eebee8`, `a5575b9c` (30.12) | תקף, בתוכנית האב |
| פשטות בכניסה ועומק לפי דרישה | `cb6cf20a` (31.12) | תקן מועמד בלבד |
| שלב ב׳ של המעטפת החכמה | `30666de1`, `3d99741b` (28.12) | נדחה לפי הסדר |
| יצירה מאושרת מחייבת את המימוש; שימוש חוזר בקוד המקורי; השוואה מוקדמת | `ac404029` (2.1.2027), §12.1.1, סעיף 3 | תקף |

## Naming / product language law — carried from V1 · 11.11.2026

Carried from `SOD1820_DESIGN_CONTRACT_V1.md` (§ Naming / product language law) so that public naming is owned by the active 2029 contract (Owner Index: «visual language / typography / public naming» → V2). V1 keeps its copy as history; where they differ, this section governs. The bullets are V1's wording; one factual correction is marked inline.

- Public name: `היכל`, not `היכל הגילוי`.
- `דף המספר` remains the public Number/Phrase product name and `/number` remains its entry family.
- `עולם המספרים` and `עולם המספרים והגימטריה` are **not** formal future product/navigation names. They may appear only as ordinary descriptive prose when they are clearly not styled or routed as a named product/surface.
- Active navigation/build-map labels for the numeric family should use neutral descriptive wording such as `מספרים` / `מספרים וגימטריה` unless Human Gate explicitly renames the product later.
- Historical/archived references are preserved as provenance; they never override the current public product vocabulary. Before adding or restoring a public label, search the current Roadmap + this section for superseded names instead of copying text from older maps/contracts.
- The site-wide construction message describes the whole site, not only the Heichal.
- Never hard-code a lens label. The canonical labels are kingdom = `כי לה׳ המלוכה`, reality = `קוד המציאות`. *(Correction 11.11.2026: V1 said «Read it from `STREAMS`»; that constant no longer exists in the 2029 code, and several 2029 components currently repeat the literal labels — one shared source is an open follow-up for the Design/Experience owner.)*
- Before broad UI/copy changes, read `SOD1820_MASTER_ROADMAP.md` and current canonical sources.
- **Name and identity preservation (Human Gate ZURIEL, 8.12.2026; journal `d518209c`, «יופי אז תוסיף את זה»).** שיפור עיצוב, מהירות, אנליטיקס או SEO אינו מעניק לסוכן סמכות לשנות שמות של דפים, רכיבים, תפריטים או מותגים שנקבעו בידי בעל האתר. שינוי זהות מחייב החלטת בעלים מפורשת. לפני בנייה מחדש יש להשוות את היכולות והשמות הקיימים לתוצר החדש.
  - Acceptance (recommended, same extension): compare, before and after, the interface names, H1, menus, SEO titles and share cards of the surfaces in scope. SEO adaptation is allowed inside an approved identity; renaming or removing an established brand needs ZURIEL's decision. Keep the difference between preserving a canonical decision and restoring an old unapproved alias. Record any exception and its decision source in the journal.
  - Test cases already decided: the community chat's name versus the live-chat / «קוד המציאות בזמן אמת» caption (`d3135bf3`, `001e6590`; the caption was removed from the share card on 8.12.2026); «סוד 1820» in the Home title (`89f175dc`, `e7222bcd`; merged in #1689); preserving the number page's capabilities (`8313e1a9`, `13f230f8`).
  - The capability comparison itself is the existing [capability check](docs/system-map-gate.md#capability-check); no new law, gate or CI mechanism is added by this rule.

> CHANGE-RECORD: 09.12.2026 · #337 · Human Gate ZURIEL (8.12.2026, journal `d518209c`) · adds the "Name and identity preservation" bullet to this section in the owner's approved wording; no other rule of this contract changes. Branch `claude/analytics-completion-20261209`.

### נוכחות תוכן שאושר · Human Gate ZURIEL · 22.11.2026

הטקסט, קישורי ההמשך ורכיבי הנתונים שאושרו חייבים להיות נגישים גם בנייד וגם במחשב. שיפור ביצועים נעשה בטעינה מדורגת, בייבוא לפי דרישה ובמטמון מתאים. שינוי עיצובי שמסיר רכיב מאושר מחייב הצגה מפורשת של ההסרה והחלטת בעלים. הקבלה כוללת בדיקות נוכחות לצד בדיקות נגישות ותקציבי JS,‏ LCP,‏ INP ו־CLS.

> CHANGE-RECORD: 02.12.2026 · #337 · the Home stays royal brown (the opt-in `data-r29-surface="front"` blue role exists and is unused); the Home opening has no tagline line and its search chooses where to look ("פוסטים" · "מספר או גימטריה"). Branch `claude/wonderful-gauss-v0276m`.

> CHANGE-RECORD: 09.12.2026 · #337 · Human Gate ZURIEL (owner decision, 9.12.2026): adds §14.14 item 4a, the single alignment rule by rendered line count for every Post including the reality-map units, with the unit-level artistic choice preserved and no character threshold; the first document and the page share one function. No other rule of this contract changes. Branch `claude/post-display-candidate-20261209`, PR #1702.

> CHANGE-RECORD: 16.12.2026 · Human Gate ZURIEL · #1746 · Speed Law · הפרדה בין קבלה טכנית לחזותית ושימור כל התוכן וההתנהגויות. נוסח מאושר ברשומה 87a82b07-0978-459e-bd2d-631ec985d6fc.

> CHANGE-RECORD: 21.12.2026 · #337 · Human Gate ZURIEL (כיוון הארמון המלכותי הפתוח, 21.12.2026) · records §14.16 items 1–11 on `main` as approved on 17.12.2026 (from `claude/royal-integration-337-20261217` @19629bbe2, with its §11.8, §14.5, §14.12 and §14.13 markers) to resolve references from the active rules; replaces the unapplied §14.16 items 12–13 with §14.17; adds §14.17 and the [§14.17] markers in §8.1, §14.1, §14.12 item 2 and table D. Takes force with the merge and the DB application of `canonical_ui_components_law` v15 as one package on ZURIEL's exact approval. No other rule changes.

> CHANGE-RECORD: 27.12.2026 · #337 · Human Gate ZURIEL (26.12.2026, journal `0e0fc977`) · adds §14.19 item 8, the first frame of every room is the room itself, and records that §14.19 took effect with the merge of #1857. No other rule of this contract changes. In effect from the merge. Branch `claude/palace-first-frame-all-rooms-337-179831645923198`.

> CHANGE-RECORD: 28.12.2026 · #337 · Human Gate ZURIEL (28.12.2026, journal `6fa2df43`, `3d99741b`) · adds §14.19 item 10, proof of adoption and visual acceptance; it takes force only when merged on ZURIEL's exact approval. No other rule of this contract changes.

> CHANGE-RECORD: 29.12.2026 · #337 · Human Gate ZURIEL (29.12.2026, journal `68543bf7`, `49f990d3`) · extends §14.15 item 2 with the place and the content of the reality-map unit on the Home, the one form of the latest unit, and settles there the repetition between the updates and the map. No other rule of this contract changes; in force only when merged on ZURIEL's exact approval.

> CHANGE-RECORD: 28.12.2026 · #337 · records decisions ZURIEL already made (§14.18 item 6 of 24.12.2026; §14.16 of 17.12.2026; journal `be58f8ad`, 23.12.2026) at the older lines that contradicted them: §3, §4, §6.1, §11.8 and the shared icon item 3. Markers only, no new rule; in force only when merged on ZURIEL's exact approval.

> CHANGE-RECORD: 29.12.2026 · #337 · Human Gate ZURIEL (29.12.2026, journal `88fc9ddd`) · extends §14.15 item 7 with what the top ticker line holds, and the public research findings rule of §8.3 with the order inside every researcher's treasury. No other rule of this contract changes; in force only when merged on ZURIEL's exact approval.

> CHANGE-RECORD: 27.12.2026 · #337 · Human Gate ZURIEL (27.12.2026, journal `d1138a4b`, `61d6d0df`) · adds §14.19 item 9, what every room inherits: the one help mark beside its name and the one waiting line, checked on the real rooms at build time. No other rule of this contract changes. In effect from the merge. Branch `claude/rooms-inherit-337-179836882931795`.

> CHANGE-RECORD: 30.12.2026 · #337 · Human Gate ZURIEL (30.12.2026, direct message, journal `a601d13d`) · adds §12.1.2 (an independent review of the experience after the design work and before a room is accepted) and §12.1.3 (one language, one set of components, one frame and one reference version for every Product Design session). It extends the two acceptances of §12.1.1 and adds no gate, no tool and no new order of work. Takes force only when merged on ZURIEL's exact approval.

> CHANGE-RECORD: 02.01.2027 · #337 · Human Gate ZURIEL (2.1.2027, direct message, journal `988f9f80`) · adds §14.20 (one shared language with full artistic freedom, Product Design in Work as artistic lead, the hand-off to Codex and back, and the consolidation of recent design decisions) and the [§14.20] markers in §14.17 items 2 and 6(ח) and §14.19 item 1. No capability, gate, budget or release rule changes. Takes force in `main` only when merged on ZURIEL's exact approval.

> CHANGE-RECORD: 02.01.2027 · #337 · Human Gate ZURIEL (journal `ac404029`) · extends §12.1.1 and §14.20 (item 3): an approved creation binds its implementation. Notes on §14.19 item 7. No contract, library, gate or plan is added. Takes force on `main` only on ZURIEL's exact merge approval.
