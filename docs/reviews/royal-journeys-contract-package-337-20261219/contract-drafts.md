# טיוטות הרחבה — מסעות מלכותיים 2029 (A–F)

**מצב: טיוטה. לא הורצה. אין כתיבה ל־`public.nodes` לפני אישור ZURIEL לכל בלוק.** כל בלוק הוא תוספת (additive): הנוסח הפעיל נשמר כולו, והבלוק מצורף בסופו כגרסה חדשה של אותו `rule_id`. עקרון ההחלה: בטרנזקציה אחת לכל חוק, עם `supersedes_version`, ‏`is_active` לגרסה החדשה בלבד, ואימות קריאה חוזרת. מקור: [README.md](README.md).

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

## A. `research_workspace_law` v6 — Journey 2029 Library, Modes and Addressability

```
[UPDATE v6 · Human-Gate ZURIEL · <date> — ROYAL JOURNEYS 2029 · EXTEND_EXISTING]
Continues: 27.9.2026 UNIFIED JOURNEY 2029. Work-log lineage: e72dee0b, ea286885, c3276896, 55ac9850,
36ec3eae, 8e31244c, 18f9e0e2, a61e6c07, 85b91771, d0dd3372, 3cc47701, ee1080cd, 2e800416.

1. ONE SUBSTRATE. research_paths (identity) + research_path_revisions (revision lineage) remain the only
   Journey store for every journey kind and mode. No Journey table, library table, collection store,
   station store, live-feed store or per-language journey store may be created. hint_sets/hint_set_members
   are not a Journey or Library substrate.

2. JOURNEY MODES (journey_mode, one identity family):
   - signed: an edited revision with start, stations and end; published_at set, access_scope='public',
     governance_status approved|canonical. A published revision is immutable; any editorial change is a
     new revision through the publish gate.
   - live: a published revision that carries ONE declared live-reader rule (governed source, filter,
     order, cap) in addition to fixed stations. At read time it may add only findings that are ALREADY
     approved and public under their own Truth/Publication gates. Approving the rule is one Human-Gate
     act; items entering through the rule need no per-item approval. Candidate, private, unapproved
     translation, hidden or rejected material never enters; withdrawn material leaves immediately.
     A live update does not create a revision; snapshots are optional and explicit.
   - free / personal: a private fork (path with parent/branch point) of any revision the user may read,
     including a published public revision. Exact return to the branch point is mandatory.
   - group (LATER): a facilitator position pointer over the same revision, under existing group/privacy
     owners. No group journey store.
   guided/organic remains journey_mode semantics over these, not a separate system.

3. STATION IDENTITY. A station is a step that REFERENCES a canonical entity (post/unit, image, number,
   expression, finding, ELS run/coordinates, book locator, source) with its transition type and reason.
   Content is stored once in its owner; a station never copies it. Each step of a published revision
   carries a stable station_key minted at publish time and preserved across revisions; step_index is
   ordering only and never an address.

4. TRANSITION TYPES ARE TRUTH-DISTINCT. Every transition is labelled as one of: source (same witness/
   co-occurrence), conceptual (owner/author interpretation), computed equality, derived (e.g. final-zero
   rule), convergence (cross_vs_convergence_criteria), temporal, graph relation. A conceptual or source
   link is never presented as a convergence. No universal truth score.

5. LIBRARY. The Journey Library is a read projection over published public revisions, filterable by any
   typed relation (content series, number series, research family, entity, lens availability, language).
   It is not a folder tree and imposes no mandatory parent. Entity homes may show a bounded reverse list
   "journeys passing here" from graph relations.

6. LENSES AND MODES. discovery / research / depth are Research Context lens values over the same
   journey; switching never forks the journey or bypasses access. Presentation modes (regular, cinema,
   lab, Raziel companion, fullscreen) are projections over the same Context and must preserve path,
   revision, station_key, selection, lens, locale and returnTo, with exact return on exit. Depth is not a
   truth or quality rank.

7. ADDRESSABILITY (PAGE DUALITY applied to Journey).
   - /journey/<slug>: public signed/live journey; indexable; slug minted at publish, immutable, renames via
     the existing redirect owner.
   - /journey/<slug>/<station_key>: deep share address with its own share card; canonical = the journey
     page (duplicate address whose canonical is open).
   - ?v=<revision_no>: pinned earlier signed revision; not indexed; canonical = latest signed revision.
   - ?lens= / ?mode=: never change canonical.
   - personal/free journeys live under the personal area and are never indexed.
   Indexability is derived server-side from the same condition that lets a guest read the revision.
   Every new journey route carries an explicit decision in the existing route SEO decision gate.
   Sitemap: a journeys partition in the existing partitioned sitemap, public published revisions only.

8. STUDIO AND DRAFTS. A journey draft (owner-made or proposed by Raziel/System Suggestions from existing
   journey_seeds and verified discoveries) is a private candidate revision. Proposals are selected by the
   owner; no automatic publish, no automatic expensive scan, no AI on page load.

9. PERSONAL PASSPORT. The personal discovery tree / journey passport is a projection of the user's own
   paths, saved findings and open branches over WorkspaceProjection2029/ResearchProvider. It is not a
   second graph; it requires consent, privacy, export and erasure parity with the existing erasure path.

10. LIMITS. Published revisions declare a station ceiling (proposed 300). A public journey with forks is
    retired, not deleted (410 at its address); erasure keeps the existing private-redact /
    governed-detach behaviour.

CURRENT STATE <date>: research_paths=4, research_path_revisions=5, all private/candidate (2 fixtures);
supersedes the "=0" statement of 27.9.2026. World Golden Journey 878 still uses ResearchProvider.addJourney
(legacy user-research journey state) and must migrate adapter-first. No public read, publish or
public-fork path exists yet; these are implementation gaps, not permission for a parallel system.

OWNER CHECK: EXTEND_EXISTING research_workspace_law + Research Context. Consumes reality_graph_law
(relations), truth_axes (labels), content_translation_law (language), platform_tiers_law (entitlement),
person_foundation_contract_law (standing). No new store, engine, graph, route registry or rank.
```

---

## B. `reality_graph_law` v9 — Five Distinct Concepts, Many-to-Many Relations

```
[UPDATE v9 · Human-Gate ZURIEL · <date> — JOURNEY / SERIES / FAMILY / LENS SEPARATION · EXTEND_EXISTING]

1. FIVE DISTINCT CONCEPTS, NEVER MERGED:
   - content series: editorial grouping of Posts (publishing_conventions; CONTENT_SERIES_2029 projection);
   - number series: a numeric pattern family as research content (numeric rule family owner; number_series);
   - journey: an ordered navigable path of stations (research_workspace_law; research_paths);
   - research family: a typed classification of research domain/method (e.g. time, kingship, inversion,
     Torah, sprout); a classification node in this graph, presentation identity owned by Design;
   - display lens: a Research Context value (discovery/research/depth), not a graph node.

2. MANY-TO-MANY, NO MANDATORY HIERARCHY. Typed relations connect: journey -> station entity (ordered via
   the revision, referenced here for reverse lookup); journey <-> content series; journey <-> number series;
   journey/entity <-> research family. Any entity may belong to any number of journeys, series and
   families; none of these is a required parent of another. Membership is a relation with provenance and
   access, never a copied field.

3. REVERSE LOOKUP IS A PROJECTION. "journeys passing here" and Library filters read these relations; they
   never create a duplicate index store.

4. VOCABULARY REUSE. Existing research-family vocabulary already used in authored units (for example
   "סוד הזמן", "סוד הצמח", "סוד ההיפוך", "סוד האחד") must be resolved to its current owner before
   becoming family nodes; no parallel taxonomy.

OWNER CHECK: EXTEND_EXISTING reality_graph_law. No new graph, taxonomy registry or series store.
```

---

## C. `content_translation_law` v5 — Journey Language Representations

```
[UPDATE v5 · Human-Gate ZURIEL · <date> — JOURNEY LANGUAGE / NARRATION / MATRIX GLOSS · EXTEND_EXISTING]

1. AUTHORITY SPLIT. This law owns translation and source-language integrity of content. Experience owns
   language presentation (direction, UI copy, switching). Neither creates a second engine.

2. JOURNEY TEXT IS CONTENT. Journey title, description, station explanations and narration scripts are
   source text with a source language, stored once, and represented per (entity, lang) through the
   canonical engine only. Representations are pinned to the revision they translate; a new revision marks
   them "needs update" and never deletes them.

3. NARRATION AND SUBTITLES are representations of the station script, timed to the existing media anchors
   (startSec/endSec). Synthetic or recorded voice remains under rights, cost and entitlement gates.

4. TRANSLITERATION is a separate representation, not a translation, and never inherits a numeric value.

5. MATRIX / CIPHER / GEMATRIA GLOSS. The source witness is displayed unchanged: matrix letters, ELS
   coordinates, exact expression, method and Trace remain in original script. A reader-language gloss
   (meaning, transliteration, method explanation) is an overlay. A value in another language is shown
   only if calculated by a canonical method for that language and labelled as such.

6. PUBLICATION AND INDEXING. Only approved, published language representations receive a language
   address, hreflang alternates and sitemap entries. Unapproved machine output is never indexed.

7. POINTER FIX. The canonical UI pattern reference to src/components/VideoTranscript.jsx is historical
   (file absent on main); the language switcher pattern is resolved by Experience (v12 of its owner).

OWNER CHECK: EXTEND_EXISTING content_translation_law. Engine unchanged: video_translate /
video-transcribe. No translation store per language, no journey translation engine.
```

---

## D. `experience_governance_foundation_v1_law` v12 — Language Experience and Presentation Modes

```
[UPDATE v12 · Human-Gate ZURIEL · <date> — LANGUAGE EXPERIENCE + JOURNEY PRESENTATION MODES · EXTEND_EXISTING]

1. LANGUAGE EXPERIENCE. Experience owns document direction (dir derived from locale), embedded source
   direction (Hebrew witness keeps dir="rtl" inside LTR pages), the language switcher, and UI copy.
   UI copy consumes semantic state from canonical resolvers and is never local truth. Locale address
   scheme is a sitewide decision; Hebrew remains unprefixed x-default.

2. PRESENTATION MODES are projections over one Research Context: regular, cinema (narrated timeline,
   fullscreen), lab (Heichal tools in place), Raziel companion (explicit invocation). Each preserves
   journey/revision/station_key/selection/lens/locale/returnTo and returns exactly on exit; loads lazily
   (Speed Law); honours reduced motion; has keyboard and mobile equivalents.

3. SENSORY IDENTITY per research family is a composable display profile inside the canonical brand
   language (Design V2 + Royal Foundation library); it never forks content, engine or route.

OWNER CHECK: EXTEND_EXISTING experience_governance_foundation_v1_law + Design V2. No UI registry or
per-language product state.
```

---

## E. `platform_tiers_law` v7 — Journey Capabilities in the Preserved Tree

```
[UPDATE v7 · Human-Gate ZURIEL · <date> — JOURNEY CAPABILITY PRESERVATION · EXTEND_EXISTING]

1. The following journey capabilities are preserved in the capability tree (planning state only;
   availability = site_flags_lock_law; entitlement keys = TBD; no plan, price or quota is set):
   NOW:   journey_signed_read, journey_free_fork, journey_lens_switch, journey_share_station,
          journey_trace_illustration, journey_exact_return.
   NEXT:  journey_live_rule, journey_library, journey_discovery_gate, journey_context_compass,
          journey_cinema_mode, journey_lab_mode, journey_raziel_companion, journey_passport,
          journey_raziel_drafts, journey_sensory_identity, journey_narration_subtitles.
   LATER: journey_group_live, journey_beit_midrash, journey_studio_full, journey_live_rooms,
          journey_spatial_media_voice_xr.
   G6:    journey_language_representations (8 canonical languages, English first).

2. FLEXIBLE ENTITLEMENT. Each key resolves on the server-authoritative path (fn_user_entitlement +
   unified_credit_system). Reading a public signed journey is not decided here. A locked hook may explain
   the capability but must not perform AI, deep retrieval or other expensive I/O behind the lock.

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
   journey, accepted station proposal, approved translation. Research Standing: only verified findings or
   sources produced during a journey that passed the Truth gate; journey completion alone is not research
   evidence. Publication: a signed journey published under my name. Human Curation: Gold/signature on a
   journey.

4. ACHIEVEMENTS AND SPECIALIZATIONS are explainable projections over axis events; specializations derive
   from the research-family distribution of verified contributions, subject to privacy and consent.

5. LEGACY PRESERVED. Existing XP/tenure/history are preserved and never auto-converted to an R-level.
   research_level_of and my_research_level must be reconciled before any new consumer. The removed public
   display of the legacy writer rank is not restored without contract and display review.
   Payment, subscription, credits or VIP never raise standing. Top tiers require Human Gate.
   Thresholds and final labels remain open decisions.

OWNER CHECK: EXTEND_EXISTING person_foundation_contract_law. No ranking store, badge engine or second
people model.
```
