# טיוטות הרחבה — מסעות מלכותיים 2029 (A–F) · טיוטה סופית לאישור

**מצב: טיוטה, גרסה 2 אחרונה · PLANNING_PRESERVED · PARKED_PENDING_ROYAL_THEME (19.12.2026). לא הורצה. אין כתיבה ל־`public.nodes` לפני אישור ZURIEL לכל בלוק.** לפני ההצגה לאישור מיישרים את הבלוקים לרכיבי ערכת הנושא המלכותית ([README §16](README.md#16-סגירת-שלב-התכנון--נקודת-המשך)). כל בלוק הוא תוספת (additive): הנוסח הפעיל נשמר כולו, והבלוק מצורף בסופו כגרסה חדשה של אותו `rule_id`. החלה, אחרי אישור: טרנזקציה אחת לכל חוק, `supersedes_version`, ‏`is_active` לגרסה החדשה בלבד, וקריאה חוזרת לאימות. מקור: [README.md](README.md).

**גרסה 2 של הטיוטה (19.12.2026)** משלבת את החלטות הבעלים:
- `62c3b5f9`: מסעות מרחביים בהיכל, ארבע שכבות בלתי תלויות, אין enum סגור.
- `7893e4e1`: אוצר המבנים (LATER).
- `0e5c853e`: הדנ״א המרחבי של התורה (LATER).
- הכרעות הכיוון מ־19.12: כתובות עצמאיות, כלל חי אחד, פרסום משתמשים בעתיד דרך שער, 878 ↔ אסתר וישר, מגבלות ניתנות להגדרה, בלי תמחור.

גרסאות פעילות שנקראו ב־19.12.2026:

| חוק | גרסה | node id |
|---|---|---|
| `research_workspace_law` | v5 | `90444d8f-00bb-4699-9462-6552b7c9869c` |
| `reality_graph_law` | v8 | `77ad8c15-a6cb-4349-9e16-e724d3daacbd` |
| `content_translation_law` | v4 | `82edad08-6506-4dee-9718-5bde779c4df3` |
| `experience_governance_foundation_v1_law` | v11 | `4ee475af-7509-f4af-449b-093ce9c18318` |
| `platform_tiers_law` | v6 | `de6803c7-e892-f754-b41b-dc123a3289d7` |
| `person_foundation_contract_law` | v6 | `8b957f76-437d-4645-ae20-e111a61118ff` |

---

## A. `research_workspace_law` v6 — Journey 2029: Composition, Stations, Library, Modes, Addressability

```
[UPDATE v6 · Human-Gate ZURIEL · <date> — ROYAL JOURNEYS 2029 · EXTEND_EXISTING]
Continues: 27.9.2026 UNIFIED JOURNEY 2029. Work-log lineage: e72dee0b, ea286885, c3276896, 55ac9850,
36ec3eae, 8e31244c, 18f9e0e2, a61e6c07, 85b91771, d0dd3372, 3cc47701, ee1080cd, 98a5274a, 62c3b5f9,
7893e4e1, 0e5c853e, 2e800416, 1614e770.

1. ONE SUBSTRATE. research_paths (identity) + research_path_revisions (revision lineage) remain the only
   Journey store for every journey of every composition and mode. No Journey, library, collection,
   station, live-feed, spatial-journey or per-language journey store may be created. hint_sets /
   hint_set_members are not a Journey or Library substrate.

2. COMPOSITION, NOT A CLOSED KIND LIST. A journey is composed from four independent facets:
   (a) topic / research family, (b) research method(s) from the canonical method registry,
   (c) display space(s), (d) experience mode. There is no closed enum of journey kinds. The 27.9.2026
   journey_kind values (discovery, number_expression, person_life, name, els, source_book, topic_event,
   general_research) are preserved as known descriptive values and telemetry dimensions; new
   combinations need no new implementation and no new kind approval. Examples (illustrative, not
   findings): crossing, convergence, geometry, languages, time, book, comparison, riddle;
   משיח 358 → מילוי 878 → עולם הפוך ראיתי.

3. JOURNEY MODES (one identity family):
   - signed: an edited revision with start, stations and end; published_at set, access_scope='public',
     governance_status approved|canonical. A published revision is immutable; an editorial change is a
     new revision through the publication gate.
   - live: a published revision carrying exactly ONE approved live-reader rule (governed source, filter,
     order, cap) in addition to fixed stations. At read time it may add only material ALREADY approved
     and public under its own Truth/Publication gates. Approving the rule is one Human-Gate act; items
     entering through it need no per-item approval. Candidate, private, unapproved-translation, hidden or
     rejected material never enters; withdrawn material leaves immediately. A live update creates no
     revision; snapshots are optional and explicit.
   - free / personal: a private fork of any revision the user may read, including a published public
     revision. Exact return to the branch point is mandatory.
   - user-published (FUTURE): a user-made journey becomes public only through the regulated publication
     gate (Human Gate, or an authorized creator role resolved by the identity/person owners). Until that
     gate exists, user journeys stay private.
   - group (LATER): a facilitator position pointer over the same revision, under existing group/privacy
     owners. No group journey store.

4. STATION IDENTITY. A station is a step that REFERENCES a canonical entity or research space (post/unit,
   image, number, expression, finding, ELS run/coordinates, book locator, source, Heichal research space)
   with its transition type and reason. Content is stored once in its owner; a station never copies it.
   Each step of a published revision carries a stable station_key minted at publish time and preserved
   across revisions; step_index is ordering only, never an address.

5. HEICHAL SPATIAL STATIONS. Any ELIGIBLE Heichal research space may be an interactive station:
   crossings, letter anatomy, miluy family, slices, prisms, branches, matrices, structures and other
   registered spaces. A space is eligible only when its method is registered and active for that use,
   a canonical Method Trace exists with parity, and the requested selection is defined for that
   structure; an undefined slice or missing trace is never shown as active (98a5274a). The station state
   records, through Research Context only: exact expression, anchor and value; method key and version;
   trace or canonical trace reference; source/finding/locator; selection (letter, word/occurrence,
   slice, layer, row/column/cell, branch/sub-branch, head/tail, interior/envelope, edge/vertex as the
   structure defines); crossing partner and crossing context; structure id; lens; returnTo. Method
   switching inside a station is a reversible state change that keeps the anchor (d0dd3372); opening
   another number home is an explicit transition. Renderers consume SpatialMethodStage2029 / Method
   Trace / GematriaOpeningProjection and the existing Heichal; no second renderer, engine, trace or
   cache. Artistic form is labelled separately from calculation; no invented truth relation.
   Heichal v14 remains PARKED_PRESERVED; this clause opens nothing.

6. TRANSITION TYPES ARE TRUTH-DISTINCT. Every transition is labelled as one of: source (same witness /
   co-occurrence), conceptual (author or owner interpretation, attributed), computed equality, derived
   (e.g. final-zero rule), convergence (per cross_vs_convergence_criteria), structural (same structure,
   different selection), temporal, graph relation. A source or conceptual link is never presented as a
   convergence. No universal truth score.

7. LIBRARY. The Journey Library is a read projection over published public revisions, filterable by any
   typed relation and facet (content series, number series, topic/research family, method, display
   space, experience mode, entity, language). It is not a folder tree and imposes no mandatory parent.
   Entity homes may show a bounded reverse list "journeys passing here".

8. LENSES AND MODES. discovery / research / depth are Research Context lens values over the same journey;
   switching never forks the journey or bypasses access. Experience modes (regular, cinema, lab, Raziel
   companion, fullscreen) are projections over the same Context and preserve path, revision,
   station_key, selection, lens, locale and returnTo, with exact return on exit. Depth is not a truth or
   quality rank.

9. ADDRESSABILITY (PAGE DUALITY; indexing per the active SEO/Open Index rules and the route SEO
   decision gate).
   - /journey/<slug>: public signed or live journey; self-canonical; indexable.
   - /journey/<slug>/<station_key>: independent public station address with its own title, transition
     explanation and share card; self-canonical and indexable when it carries station-specific content;
     it links to the entity's canonical home and never replaces it.
   - /<lang>/journey/<slug>[/<station_key>]: an approved, published language representation;
     self-canonical with reciprocal hreflang; Hebrew is unprefixed x-default.
   - ?v=<revision_no>: pinned earlier signed revision; not indexed; canonical = latest signed revision.
   - ?lens= / ?mode=: never change canonical.
   - personal, free and unpublished user journeys live under the personal area and are never indexed.
   Slugs and station keys are minted at publish time and are immutable; renames go through the existing
   redirect owner. Indexability is derived server-side from the same condition that lets a guest read
   the revision (privacy before indexing). Sitemap: a journeys partition in the existing partitioned
   sitemap, public published revisions and approved language representations only.

10. STUDIO AND DRAFTS. A journey draft (owner-made, or proposed by Raziel / System Suggestions from
    existing journey_seeds and verified discoveries) is a private candidate revision, selected by the
    owner. No automatic publish, no automatic expensive scan, no AI on page load.

11. PERSONAL PASSPORT. The personal discovery tree / journey passport is a projection of the user's own
    paths, saved findings and open branches over WorkspaceProjection2029 / ResearchProvider. It is not a
    second graph; consent, privacy, export and erasure follow the existing erasure path.

12. LIMITS ARE CONFIGURATION. Station count, live-rule cap and similar limits are configurable values
    enforced server-side by the existing configuration/flag owner, never constants in this law. A public
    journey with forks is retired, not deleted (410 at its address); erasure keeps the existing
    private-redact / governed-detach behaviour.

13. FUTURE EXTENSION POINTS (anchored, NOT implemented; 7893e4e1, 0e5c853e):
    - structures treasury: external structure studies -> source intake with link/credit/rights ->
      claim extraction -> de-duplication (check existing sources first, e.g. post 5084) -> canonical
      engine/version verification -> spatial template with trace -> private candidate -> approval gate
      -> publication; through research_intake_foundation_contract_law, canonical_methods_registry_law and
      engine governance;
    - geometric research / spatial DNA of the Torah: five layers (anatomy, arithmetic, symmetry, sources,
      inner meaning / interpretation); symbolic meaning is a hypothesis or an attributed tradition, never
      a fact derived from a shape; corpus tests only with pre-registered rules, control groups, base
      rates, multiple-comparison control and reproducibility, budget and permissions, through
      research_strategy_layer_law and cross_vs_convergence_criteria;
    - journeys generated from findings: a verified finding may propose a draft journey (clause 10).
    No expensive or automatic scan is authorized by this law.

CURRENT STATE <date>: research_paths=4, research_path_revisions=5, all private/candidate (2 fixtures);
supersedes the "=0" statement of 27.9.2026. World Golden Journey 878 still uses ResearchProvider.addJourney
(legacy user-research journey state) and must migrate adapter-first. No public read, publish or
public-fork path exists yet; these are implementation gaps, not permission for a parallel system.

OWNER CHECK: EXTEND_EXISTING research_workspace_law + Research Context. Consumes reality_graph_law,
truth_axes, cross_vs_convergence_criteria, canonical_methods_registry_law, content_translation_law,
platform_tiers_law, person_foundation_contract_law. No new store, engine, renderer, graph, route
registry or rank.
```

---

## B. `reality_graph_law` v9 — Distinct Concepts and Many-to-Many Relations

```
[UPDATE v9 · Human-Gate ZURIEL · <date> — SERIES / JOURNEY / FACET SEPARATION · EXTEND_EXISTING]

1. DISTINCT CONCEPTS, NEVER MERGED:
   - content series: editorial grouping of Posts (publishing_conventions; CONTENT_SERIES_2029 projection);
   - number series: a numeric pattern family as research content (numeric rule family owner;
     number_series);
   - journey: an ordered navigable path of stations (research_workspace_law; research_paths);
   and four independent journey facets:
   - topic / research family: what the research is about (e.g. time, kingship, inversion, Torah,
     sprout); a typed classification node in this graph; its sensory identity is owned by Design;
   - research method: a canonical method from canonical_methods_registry_law (never a graph-local copy);
   - display space: where the research is shown (Heichal research space, matrix, structure, timeline,
     map, text); owned by Experience/Heichal, referenced here only as a relation target where needed;
   - experience mode: how it is experienced (regular, cinema, lab, Raziel companion; depth lens);
     a Research Context value, not a graph node.

2. MANY-TO-MANY, NO MANDATORY HIERARCHY. Typed relations connect: journey -> station entity (ordered via
   the revision; referenced here for reverse lookup); journey <-> content series; journey <-> number
   series; journey/entity <-> topic/research family; entity <-> structure. Any entity may belong to any
   number of journeys, series and families; none is a required parent of another. Membership is a
   relation with provenance and access, never a copied field.

3. STRUCTURES. A spatial structure (triangle, square, circle, Star of David, cube, spiral and other
   families) used by a station is identified by its canonical method/trace, not by a picture. A
   structure's symbolic reading is an attributed interpretation relation, never a fact.

4. REVERSE LOOKUP IS A PROJECTION. "journeys passing here" and Library filters read these relations;
   they never create a duplicate index store.

5. VOCABULARY REUSE. Existing research-family vocabulary already used in authored units (for example
   "סוד הזמן", "סוד הצמח", "סוד ההיפוך", "סוד האחד") must be resolved to its current owner before
   becoming family nodes; no parallel taxonomy.

OWNER CHECK: EXTEND_EXISTING reality_graph_law. No new graph, taxonomy registry, structure store or
series store.
```

---

## C. `content_translation_law` v5 — Journey Language Representations

```
[UPDATE v5 · Human-Gate ZURIEL · <date> — JOURNEY LANGUAGE / NARRATION / MATRIX GLOSS · EXTEND_EXISTING]

1. AUTHORITY SPLIT. This law owns translation and source-language integrity of content. Experience owns
   language presentation (direction, UI copy, switching). Neither creates a second engine.

2. JOURNEY TEXT IS CONTENT. Journey title, description, station explanations, transition reasons and
   narration scripts are source text with a source language, stored once, and represented per
   (entity, lang) through the canonical engine only. Representations are pinned to the revision they
   translate; a new revision marks them "needs update" and never deletes them.

3. NARRATION AND SUBTITLES are representations of the station script, timed to the existing media
   anchors (startSec/endSec). Synthetic or recorded voice remains under rights, cost and entitlement gates.

4. TRANSLITERATION is a separate representation, not a translation, and never inherits a numeric value.

5. MATRIX / CIPHER / GEMATRIA / STRUCTURE GLOSS. The source witness is displayed unchanged: matrix
   letters, ELS coordinates, exact expression, structure letters, method and Trace remain in original
   script. A reader-language gloss (meaning, transliteration, method or structure explanation) is an
   overlay. A value in another language is shown only if calculated by a canonical method for that
   language and labelled as such.

6. PUBLICATION AND INDEXING. Only approved, published language representations receive a language
   address, hreflang alternates and sitemap entries. Unapproved machine output is never indexed.

7. POINTER FIX. The reference to src/components/VideoTranscript.jsx is historical (file absent on main);
   the language-switcher pattern is resolved by Experience (draft D).

OWNER CHECK: EXTEND_EXISTING content_translation_law. Engine unchanged: video_translate /
video-transcribe. No per-language store, no journey translation engine.
```

---

## D. `experience_governance_foundation_v1_law` v12 — Language Experience, Display Spaces and Experience Modes

```
[UPDATE v12 · Human-Gate ZURIEL · <date> — LANGUAGE EXPERIENCE + DISPLAY SPACES + EXPERIENCE MODES ·
EXTEND_EXISTING]

1. LANGUAGE EXPERIENCE. Experience owns document direction (dir derived from locale), embedded source
   direction (a Hebrew witness keeps dir="rtl" inside LTR pages), the language switcher and UI copy.
   UI copy consumes semantic state from canonical resolvers and is never local truth. Hebrew remains
   unprefixed x-default; the locale prefix scheme is sitewide.

2. DISPLAY SPACE AND EXPERIENCE MODE ARE SEPARATE AXES. A display space (Heichal research space, matrix,
   structure, timeline, map, text) is where content is shown; an experience mode (regular, cinema, lab,
   Raziel companion, fullscreen; depth lens) is how it is experienced. Any eligible space may be shown in
   any permitted mode. Modes are projections over one Research Context; they preserve journey, revision,
   station_key, selection, lens, locale and returnTo and return exactly on exit; load lazily (Speed Law);
   honour reduced motion; have keyboard and mobile equivalents.

3. SENSORY IDENTITY per topic/research family is a composable display profile inside the canonical brand
   language (Design V2 + Royal Foundation library); it never forks content, engine or route.

OWNER CHECK: EXTEND_EXISTING experience_governance_foundation_v1_law + Design V2. No UI registry or
per-language product state.
```

---

## E. `platform_tiers_law` v7 — Journey Capabilities in the Preserved Tree

```
[UPDATE v7 · Human-Gate ZURIEL · <date> — JOURNEY CAPABILITY PRESERVATION · EXTEND_EXISTING]

1. Journey capabilities preserved in the capability tree (planning state only; availability =
   site_flags_lock_law; entitlement keys = TBD; no plan, price or quota is set):
   NOW:   journey_signed_read, journey_free_fork, journey_lens_switch, journey_station_address,
          journey_trace_illustration, journey_exact_return.
   NEXT:  journey_live_rule, journey_library, journey_discovery_gate, journey_context_compass,
          journey_heichal_spatial_station, journey_method_switch_in_station, journey_cinema_mode,
          journey_lab_mode, journey_raziel_companion, journey_passport, journey_raziel_drafts,
          journey_sensory_identity, journey_narration_subtitles.
   LATER: journey_user_publication (via the regulated publication gate), journey_group_live,
          journey_beit_midrash, journey_studio_full, journey_live_rooms, journey_from_findings,
          structures_treasury_intake, spatial_dna_analysis, journey_spatial_media_voice_xr.
   G6:    journey_language_representations (8 canonical languages, English first).

2. FLEXIBLE ENTITLEMENT. Each key resolves on the server-authoritative path (fn_user_entitlement +
   unified_credit_system). This version decides no paid/free split. A locked hook may explain the
   capability but must not perform AI, deep retrieval, scanning or other expensive I/O behind the lock.

3. Removal of any listed capability requires an explicit ZURIEL decision (v4 §3).

OWNER CHECK: EXTEND_EXISTING platform_tiers_law. No new entitlement engine, pricing system or store.
```

---

## F. `person_foundation_contract_law` v7 — Standing Axes, R0–R7 and Journey Achievements

```
[UPDATE v7 · Human-Gate ZURIEL · <date> — PEOPLE 2029 STANDING IN THE ACTIVE NODE + JOURNEYS · EXTEND_EXISTING]

1. ACTIVE NODE CARRIES THE NORTH STAR. project_codex 24 §§11.7–11.15 (seven separate axes; R0–R7;
   lifetime vs momentum; anti-gaming; three projections; credits/XP != standing) are binding through this
   node, not only through the codex.

2. ONE STANDING AUTHORITY. This owner is the only standing/rank authority. Journeys, achievements and
   specializations are inputs/projections; they never compute a separate rank.

3. JOURNEY MAPPING. Activity/Momentum: journey start/steps/completion (saturated). Community Impact:
   others' engagement with my public journey (saturated, not truth). Contribution: accepted public
   journey, accepted station proposal, approved translation, accepted structure intake. Research
   Standing: only verified findings or sources produced during a journey that passed the Truth gate;
   journey completion alone is not research evidence. Publication: a signed journey published under my
   name. Human Curation: Gold/signature on a journey.

4. ACHIEVEMENTS AND SPECIALIZATIONS are explainable projections over axis events; specializations derive
   from the topic/research-family and method distribution of verified contributions, subject to privacy
   and consent.

5. LEGACY PRESERVED. Existing XP/tenure/history are preserved and never auto-converted to an R-level.
   research_level_of and my_research_level must be reconciled (separate audit) before any new consumer.
   The removed public display of the legacy writer rank is not restored without contract and display
   review. Payment, subscription, credits or VIP never raise standing. Top tiers require Human Gate.
   Thresholds and final labels remain open decisions.

OWNER CHECK: EXTEND_EXISTING person_foundation_contract_law. No ranking store, badge engine or second
people model.
```
