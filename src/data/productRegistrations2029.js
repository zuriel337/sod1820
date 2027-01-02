// The products of SOD1820, registered once in the Surface Registration / Launch Contract (systemSelfModel2029.js).
// A place that speaks about a product (menu, news, catalogue, guide, share link, home) reads it from here through productLifecycle2029.js.
// What may be written here: names, one plain sentence, the flag that owns open / closed, the registered link, counted work and the journal
// records of the owner's decisions. What may not: a percentage, a guess, a private draft, or a second open / closed state.
// A new book needs no line here: bookRegistrations2029.js registers it from its reader manifest and its counted preparation.
// This file is data only: the menu of every page reads it. The contract itself is checked on each of these registrations by
// test/product-lifecycle-2029.test.mjs and by scripts/check-product-lifecycle-2029.mjs, before anything is built.

// The contracts that own a place, by the names that systemSelfModel2029.js gives them (the same test compares the two lists).
export const OWNER = Object.freeze({
  EXPERIENCE: "experience_governance_foundation_v1_law", REALITY_GRAPH: "reality_graph_law", RESEARCH_CONTEXT: "research_workspace_law", AVAILABILITY: "site_flags_lock_law", ACCESS: "platform_tiers_law",
  RAZIEL: "raziel_companion_layer_law", PERSONAL_REALITY: "person_foundation_contract_law", ATTENTION: "system_suggestions_law", PUBLISHING: "project_codex.publishing_conventions", PRESENTATION: "SOD1820_DESIGN_CONTRACT_V2 + System Frame",
});

// Journal records (public.work_log) of the owner's decisions that are used below.
export const DECISION = Object.freeze({
  siteOpen: { on: "2026-11-22", decision: "8e3259f5-112f-4d3b-b8b4-bc3fc0b3af52" },
  livingProduct: { on: "2026-12-24", decision: "f51402a1-044d-4083-a965-5597f9eaa8bb" },
  hallOpen: { on: "2026-12-22", decision: "3123626b-bc3f-45a8-a9aa-647992244f52" },
  codeInMenu: { on: "2026-12-23", decision: "0927f244-532e-4588-ad50-44be260407ce" },
  numberReading: { on: "2026-12-24", decision: "ca241eb6-54ea-4e01-9fc9-c68a62e2fec5" },
});

export const surface = ({ id, routes, subjects, owner, flag, within, state = "OPEN", fixtures, index = "index", actions = ["open", "share", "exact_return"], product }) => Object.freeze({
  surfaceId: id, routeFamily: routes, canonicalSubjectTypes: subjects, semanticOwner: owner, presentationOwner: OWNER.PRESENTATION,
  availability: { state, owner: OWNER.AVAILABILITY, flag, ...(within ? { within } : {}) }, exposure: "public", localeBehavior: "hebrew_first", accessClass: "public",
  seo: { indexability: index, canonicalOwner: OWNER.PUBLISHING, sitemapEligibility: index === "index" ? "eligible" : "conditional", shareOwner: "canonical_ui_components_law", crawlerBehavior: index === "index" ? "read_only" : "conditional" },
  actions: { meaningful: actions, expensive: [] },
  participation: { realityGraph: "read", researchContext: "read_write_context", raziel: "read", personalReality: "none" },
  observability: { telemetry: "required", traceCost: "not_applicable", releaseSha: "required", beforeAfter: "required" },
  privacyClass: "public", attentionOwner: OWNER.ATTENTION, acceptanceFixtures: fixtures,
  evidenceRefs: [...new Set([product.shown, product.approval, product.opened, ...(product.renewed || [])].filter(Boolean).map(item => `work_log:${item.decision}`))],
  product,
});

const hall = (id, title, line, visual, rest) => ({ title, line, tier: "hall", linkId: id, visual, shown: DECISION.siteOpen, progress: null, ...rest });

export const PRODUCT_REGISTRATIONS = Object.freeze([
  surface({ id: "product:books", routes: ["/books"], subjects: ["book", "source"], owner: OWNER.REALITY_GRAPH, flag: "lock_books", fixtures: ["test/royal-library-2029.test.mjs", "test/books-preparation-2029.test.mjs"],
    product: hall("books", "ספריית הספרים המלכותית", "ספרי המקור על מדף אחד, עם הסבר לכל עמוד ומה שכבר נבדק מול הצילום.", "books", { shown: DECISION.livingProduct }) }),
  surface({ id: "product:books:tanakh", routes: ["internal:books-tanakh"], subjects: ["book", "source"], owner: OWNER.REALITY_GRAPH, flag: null, state: "BUILDING", index: "noindex", fixtures: ["test/royal-library-2029.test.mjs"],
    product: { title: "כ״ד ספרי התנ״ך", line: "כל ספר מכ״ד הספרים יקבל מקום משלו על המדף.", tier: "item", parent: "product:books", href: "/books#tanakh", visual: "scroll", shown: DECISION.livingProduct, progress: null } }),
  surface({ id: "product:world", routes: ["/world"], subjects: ["topic", "convergence", "number"], owner: OWNER.REALITY_GRAPH, flag: "lock_world", fixtures: ["test/site-link-registry.test.mjs"],
    product: hall("world", "העולם", "המפה החיה של הנושאים, המספרים והקשרים ביניהם.", "world") }),
  surface({ id: "product:heichal", routes: ["/heichal"], subjects: ["research"], owner: OWNER.RESEARCH_CONTEXT, flag: "lock_heichal", fixtures: ["test/site-link-registry.test.mjs"],
    product: hall("heichal", "ההיכל", "שערי המחקר של הארמון: בוחרים חדר ונכנסים.", "heichal", { opened: DECISION.hallOpen }) }),
  surface({ id: "product:number", routes: ["/number", "/number/:value"], subjects: ["number", "expression"], owner: "canonical_methods_registry_law", flag: "lock_number", fixtures: ["test/site-link-registry.test.mjs"],
    product: hall("number", "דף המספר", "כל מה שהאתר יודע על מספר או ביטוי אחד.", "number", { renewed: [{ ...DECISION.numberReading, text: "ניתוח המספר נפתח לכולם." }] }) }),
  surface({ id: "product:gematria", routes: ["/gematria"], subjects: ["expression", "number"], owner: "gematria_engine_law", flag: "lock_gematria", fixtures: ["test/site-link-registry.test.mjs"],
    product: hall("gematria", "מחשבון הגימטריה", "כותבים מילה או משפט ורואים את הערך בכל השיטות.", "calculator") }),
  surface({ id: "product:els", routes: ["/code"], subjects: ["cipher", "verse"], owner: "els_single_engine_law", flag: "lock_els", fixtures: ["test/site-link-registry.test.mjs"],
    product: hall("els", "הצופן התנ״כי", "חיפוש מילים בדילוגי אותיות בתנ״ך.", "els", { renewed: [{ ...DECISION.codeInMenu, text: "הצופן נכנס לתפריט הראשי." }] }) }),
  surface({ id: "product:beit-midrash", routes: ["/beit-midrash"], subjects: ["source", "lesson"], owner: OWNER.EXPERIENCE, flag: null, fixtures: ["test/beit-midrash-learning-projection-2029.test.mjs"],
    product: hall("beit-midrash", "בית המדרש", "לומדים את השיטות ואת המקורות צעד אחר צעד.", "study") }),
  surface({ id: "product:community", routes: ["/community", "/community/chat"], subjects: ["person", "post"], owner: OWNER.PERSONAL_REALITY, flag: null, fixtures: ["test/site-link-registry.test.mjs"],
    product: hall("community-chat", "הקהילה", "שיחה, כותבים ותגובות של מי שלומדים כאן.", "community") }),
  surface({ id: "product:raziel", routes: ["/raziel"], subjects: ["research"], owner: OWNER.RAZIEL, flag: "lock_raziel_site", state: "BUILDING", index: "noindex", fixtures: ["test/site-link-registry.test.mjs"],
    product: { title: "רזיאל", line: "מלווה מחקר שעונה מתוך המקורות של האתר.", tier: "hall", href: "/raziel", visual: "raziel", shown: DECISION.livingProduct, progress: null } }),
  surface({ id: "product:codes", routes: ["/codes", "/codes/:slug"], subjects: ["cipher"], owner: "els_research_layer_law", flag: null, fixtures: ["test/site-link-registry.test.mjs"],
    product: { title: "ספריית הצפנים", line: "הצפנים שפורסמו, עם המטריצה ומראה המקום.", tier: "item", parent: "product:els", linkId: "codes", visual: "els", shown: DECISION.siteOpen, progress: null } }),
  // Named on the site map as "still being built" since November; the names and the honest state move here from the page.
  surface({ id: "product:workspace", routes: ["internal:heichal-workspace"], subjects: ["research"], owner: OWNER.RESEARCH_CONTEXT, flag: "lock_research", state: "BUILDING", index: "noindex", fixtures: ["test/site-link-registry.test.mjs"],
    product: { title: "סביבת המחקר", line: "שולחן עבודה אישי למחקר, בתוך ההיכל.", tier: "item", parent: "product:heichal", linkId: "heichal-workspace", visual: "research", shown: DECISION.livingProduct, progress: null } }),
  surface({ id: "product:name", routes: ["/name"], subjects: ["expression"], owner: "gematria_engine_law", flag: null, state: "BUILDING", index: "noindex", fixtures: ["test/site-link-registry.test.mjs"],
    product: { title: "מחקר השם", line: "מה מספרים השם, האותיות והמספרים שלו.", tier: "item", parent: "product:gematria", href: "/name", visual: "letters", shown: DECISION.livingProduct, progress: null } }),
  surface({ id: "product:credits", routes: ["/credits"], subjects: ["person"], owner: OWNER.ACCESS, flag: null, state: "BUILDING", index: "noindex", fixtures: ["test/site-link-registry.test.mjs"],
    product: { title: "קרדיטים ותשלומים", line: "החשבון של כלי המחקר המתקדמים.", tier: "item", parent: "product:community", href: "/credits", visual: "personal", shown: DECISION.livingProduct, progress: null } }),
]);
