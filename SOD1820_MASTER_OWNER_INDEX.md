# SOD1820 — מפת הבעלים

## איך מוצאים את בעל ההחלטה

מזהים את הפעולה המבוקשת, בוחרים משפחה בטבלה וקוראים את הבעלים הישיר, התלויות ההכרחיות ומסירת `work_log_current` לאותו היקף. Default read budget: **L1**. מרחיבים קריאה לפי הצורך בעבודה בין תחומים, כתיבה, אבטחה, אדריכלות או שחרור. הוראות הכניסה והבעלות על הכתיבה נמצאות ב־[AGENTS.md](AGENTS.md) וב־[CLAUDE.md](CLAUDE.md). לקבלת ממשק משתמשים ב־[check-site](docs/site-check-2029.md).

בוחרים לפי `nodes.type='rule' AND nodes.is_active=true` והגרסה הפעילה העדכנית במשפחה. `rules_active` selects the latest version without filtering `is_active`. לפני כתיבה למסד נדרשים אימות הסכימה החיה, הבעלות וההרשאה המתאימה.

הכרעת הבעלות מתחילה ב־`EXTEND_EXISTING`. החלפה ב־`SUPERSEDE_EXISTING` מחייבת שושלת שמורה. `GENUINELY_NEW_DOMAIN` מחייב הוכחה שהבעלים הקיימים אינם יכולים לשאת באחריות בלי סתירה. כללי התיאום והאישור מופיעים ב־`inter_agent_coordination_law` וב־`deploy_on_request`.

## משפחות וסמכויות

### A. FOUNDATION / GOVERNANCE / RELEASE

| Responsibility | Canonical owner |
|---|---|
| Foundation gate sequence / bottom-up closure / maintenance acceptance / compaction | `foundation_closure_protocol_law` |
| Live-state sync | `live_state_sync_law` |
| Live-state conflict resolution | `live_state_resolution_law` under Live State |
| Release authorization | `deploy_on_request` |
| Work-log current/history semantics | `work_log_authority_law` |
| Capability availability | `site_flags_lock_law` |

### B. AGENT COORDINATION

| Responsibility | Canonical owner |
|---|---|
| task routing / owner creation / one-writer / handoff / fresh-agent entry / event-driven dispatch / visual-lane vs domain-lane writers | `inter_agent_coordination_law` |

### C. RESEARCH OS / CONTEXT / JOURNEY

| Responsibility | Canonical owner |
|---|---|
| Research OS / Research Context / Journey substrate | `docs/research-studio-v1-contract.md` baseline lineage |
| Workspace / one Research OS / projection consolidation | `research_workspace_law` |
| adaptive semantic zones/layout | `workspace_layout_standard` |
| Research Strategy / Plan / Capability Fabric / bounded Context Compiler / temporal evidence reasoning | `research_strategy_layer_law` |
| source-native research-object identity invariant | `research_object_identity_invariant_law` |

### D. RESEARCH INTAKE / SOURCE / REPRESENTATION

| Responsibility | Canonical owner |
|---|---|
| universal research intake / source orchestration / Contextual Source Gap | `research_intake_foundation_contract_law` |
| corpus admission | `corpus_admission_foundation_v1` |
| exact expression/source extraction | `shared_expression_extraction_contract_v1` under Intake |
| writer/contributor material source flow | `writer_material_home_law` under Intake |

### E. TRUTH / HUMAN GATE

| Responsibility | Canonical owner |
|---|---|
| epistemic / verification / governance / publication-access axes | `truth_axes_foundation_law` |
| Human curation Gold/Signature/Anchor family | `golden_entity_law` under Truth Axes |
| signal vs curation boundary | `signal_vs_curation` under Truth Axes |
| manual verification seal | `verify_seal_manual_only` under Truth Axes |
| display of record times in Home, Community and World | `relative_time_display_law` + הכרעת צוריאל לקהילה. אזור זמן לפי `israel_time_law` |

### F. REALITY / WORLD / TEMPORAL / RANKING

| Responsibility | Canonical owner |
|---|---|
| One Reality Graph / One Tree / relations | `reality_graph_law` |
| Cross / Method Convergence | `cross_vs_convergence_criteria` |
| World ranking / contextual prominence | `research_gold_hints_law` |
| Reality Stream semantic projection | `reality_stream_law` under Reality |

### G. GEMATRIA / NUMERIC / METHODS

| Responsibility | Canonical owner |
|---|---|
| deterministic Gematria execution/verification routing | `project_codex.gematria_engine` + active `gematria_engine_law` |
| Method identity / registry / aliases / conditional equivalence | `canonical_methods_registry_law` |
| Method lifecycle | `method_lifecycle` |
| execution/scanning authority | `engine_governance_registry_authority_law` |
| numeric/system rule-family routing | `project_codex.numeric_rule_family_index` |

Never use general-model arithmetic as canonical SOD1820 engine truth. המספר והשיטות המאושרות נקבעים במרשם הפעיל.

### H. ELS / TEXT CIPHER

Heichal finding → ELS matrix → Raziel → return עובר דרך בעלי ELS ורזיאל בסעיף I. היקף הקבלה מופיע במסירת `work_log_current`.

| Responsibility | Canonical owner |
|---|---|
| ELS research semantics/capability | `els_research_layer_law` |
| ONE canonical ELS engine invariant | `els_single_engine_law` under ELS owner |
| bounded seed continuation | `els_seed_expansion_law` under ELS owner |
| testimony / non-prophecy safety | `testimony_not_prophecy` under ELS owner |

### I. RAZIEL / RESEARCH INTELLIGENCE

| Responsibility | Canonical owner |
|---|---|
| Raziel companion / 2029 Continuous Research Presence / cross-surface continuity | `raziel_companion_layer_law` |
| capability × intelligence × permission routing | `raziel_routing_law` |
| response envelope | `raziel_response_contract` |
| full answer / completion | `raziel_full_answer_and_route_law` |
| voice | `raziel_voice_law` |
| group/private channel boundary | `raziel_group_privacy_law` |
| System Operations / Metatron recommendations | `system_suggestions_law` |

### J. PERSON / PERSONAL / PRIVACY / ATTENTION

| Responsibility | Canonical owner |
|---|---|
| Person / group / personal-data processing / Personal Reality projection | `person_foundation_contract_law` |
| Follow / notification / subscription funnel | `subscription_funnel_law` |
| entitlement/access product seam | `platform_tiers_law` |
| one credit currency | `unified_credit_system` under Access |

### K. PUBLICATION / CONTENT / MEDIA / LOCALIZATION

| Responsibility | Canonical owner |
|---|---|
| publishing conventions / Post identity | `project_codex.publishing_conventions` |
| living authored source section / meaningful update revision, occurrence + provenance | `project_codex.publishing_conventions` (authored representation) + `research_intake_foundation_contract_law` / `research_object_identity_invariant_law` (source-native locus) + `reality_graph_law` (typed relations); Experience owns presentation only |
| post voice (plural system voice "אנחנו", no first person); applies to authored post text, not to interface strings | `post_system_voice_law` under publishing conventions |
| legacy WordPress/gallery maintenance adapter | active `legacy_content_protocol` **on demand only** |
| translation / source-language integrity | `content_translation_law` |
| video transcript identity / source transcript / video-specific transcript representation | `video_transcription_law`, child of `content_translation_law`; publishing conventions retains post/video identity and publication/release |
| contributor/source material | Research Intake + Research OS owners |
| share UI primitive family | `canonical_ui_components_law` under Experience |
| comments and discussion: one comment room for the whole palace (posts, numbers, journeys, books, ciphers, topics) | הכרעת צוריאל 24.12.2026 (אישור עקרוני), יומן `17d3b955` ו־`77149fce`. בעל התחום: קהילה, חבילה 18. הרחבת `communityDiscussion2029.js` שבענף הקהילה, שעוד אינו ב־main, ולא מערכת נוספת. תגובות, כותבים, תאריכים, לייקים ושרשורים היסטוריים נשמרים, והסתרת מקור נאכפת בשרת גם על התגובות שלו |

### L. EXPERIENCE / SYSTEM FRAME / DESIGN

| Responsibility | Canonical owner |
|---|---|
| Experience lifecycle / projection / zero legacy-UI inheritance | `experience_governance_foundation_v1_law` |
| global frame/navigation/orientation | `docs/sod1820-system-frame-contract-v1.md` + current addendum lineage |
| desktop left Companion Updates/Context + nested contextual Golden Projector + mobile Now + bottom Command Island/page-progress | System Frame V2 addendum §3.5.3 + `SOD1820_DESIGN_CONTRACT_V2.md` §§8.1 / 11.8. להכרעה על ההצגה הנוכחית ראה מפת הדרכים |
| visual language / typography / public naming | `SOD1820_DESIGN_CONTRACT_V2.md` — **2029 ACTIVE** · §12.1.1 interactive reference acceptance · Human Gate ZURIEL 15.12.2026 · 3abdf356-fbf5-4367-aec9-750cbf8a4476 · §14.17 open Royal Palace (artistic freedom, open space by default) · 21.12.2026 · §14.19 World and researcher pages: one tree, free inner design · **PROPOSAL, awaiting ZURIEL** · 25.12.2026 |
| protected brand identity, spelling and artwork | `sod1820_canonical_identity_law`, with `brand_spelling_law` or `logo_integrity_law` for the specific decision |
| world classification colors | `worlds_color_law` (mapping in `src/lib/worlds.js`); web controls and status use Design V2 semantic palette roles |
| canonical reusable UI primitives | `canonical_ui_components_law` |
| mobile acceptance | `mobile_acceptance_law` |
| semantic colors | `canonical_colors_law` under Design |

### M. TRAFFIC / SYSTEM OPERATIONS

| Responsibility | Canonical owner |
|---|---|
| traffic / analytics measurement truth | `traffic_intelligence_law` |
| sitewide activity (public research pulse, `/2029/control` site activity, Raziel demand) | היטל לפי `traffic_intelligence_law` מעל `events` |
| system diagnostics / recommendations / Incident Intelligence | `system_suggestions_law` |
| AI/tool completion/cost execution contract | `ai_analyze_contract` under System/Raziel routing |

## מתי חוזרים להיסטוריה

**One Decision → One Canonical Body.** חוק התחום מחזיק את ההחלטה, [מסמך המצב](SOD1820_MASTER_STATE.md) מחזיק את מצב הקבלה, ו[מפת הדרכים](SOD1820_MASTER_ROADMAP.md) קובעת את סדר העבודה. ממצאים וחישובים שמורים במערכת המחקר. החלטות, מסירות ושחרורים נעקבים ביומן. הארכיון משמש לבירור סטייה, מקור, החלפה, מיגרציה, התאוששות או בקשת תחזוקה היסטורית.

הערת המקור על עדכון הגרסאות של ממשל החוויה ורכיבי הממשק היא “version-pointer correction, not a new owner”. שמות הגרסאות והיקפי החלטות העיצוב והכתיבה מאותו מועד שמורים ב[מפה המתוארכת](docs/reviews/audit-remediation-20261106/branch-cleanup/README.md#master-history-337). בחירת בעלים היום נעשית לפי מזהי החוקים בטבלאות.
