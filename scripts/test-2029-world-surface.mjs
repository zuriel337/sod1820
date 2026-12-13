import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildWorldContextualProminence,
  classifyWorldPresentationDensity,
  explainWorldRelation,
  filterWorldRelations,
  orderWorldRelations,
  worldDensityCounts,
  worldProjectionCounts,
  worldRelationCounterpart,
  worldRelationFacets,
} from "../src/lib/research/world2029Presentation.js";
import { numberAnchorToUniversalFinding } from "../src/lib/research/numberAnchorFinding.js";
import {
  WORLD_LEGACY_CURATED_CONTRIBUTOR_SLUGS,
  buildWorldContributorLens,
  buildWorldLandingContributorProjection,
  contributionTouchesWorldAnchor,
} from "../src/lib/research/worldContributorLens.js";
import {
  GOLDEN_WORLD_JOURNEY_878,
  projectGoldenJourney878,
} from "../src/lib/research/worldJourneyProjection.js";
import {
  WORLD_RESEARCH_ATTENTION,
  WORLD_RESEARCH_FILTER_DEFAULTS,
  buildWorldResearchControl,
  filterWorldResearchFindings,
  researchFindingAxes,
} from "../src/lib/research/worldResearchControl.js";
import { buildWorldDiscoveryStream, researchRowToWorldUpdate, topicRowToWorldUpdate } from "../src/lib/research/worldDiscoveryStream.js";
import {
  buildWorldAllResearchProjection,
  filterWorldAllResearchRows,
  normalizeWorldAllResearchRow,
} from "../src/lib/research/worldAllResearchProjection.js";
import { scopeWorldPreviewMaterial } from "../src/lib/research/worldPreviewMaterialScope.js";
import {
  buildWorldConvergenceLensProjection,
  buildZviCoverage,
  filterWorldConvergenceRows,
  orderWorldConvergenceRows,
} from "../src/lib/research/worldConvergenceLensProjection.js";
import { normalizeWorldNumber, resolveExplicitVerificationState } from "../src/lib/research/worldContextualProminence.js";
import { buildTopicListQuery } from "../src/lib/research/topicConvergence.js";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const world = read("src/pages/World2029Page.jsx");
const number2029Page = read("src/pages/Number2029Page.jsx");
const home2029Page = read("src/pages/Home2029Page.jsx");
const post2029Page = read("src/pages/Post2029Page.jsx");
const researcher2029Page = read("src/pages/Researcher2029Page.jsx");
const systemFrame2029 = read("src/components/experience2029/SystemFrame2029.jsx");
const numberLivingWorld = read("src/components/number2029/NumberLivingWorld2029.jsx");
const app = read("src/App2029.jsx");
const sitemapSource = read("api/sitemap.js");
const vercelConfig = JSON.parse(read("vercel.json"));
const experienceContext = read("src/lib/experienceContext.js");
const graphAdapter = read("src/lib/research/entityGraphFinding.js");
const adminMigration = read("supabase/migrations/20260917191500_world_admin_graph_read_v1.sql");
const prominenceHelper = read("src/lib/research/worldContextualProminence.js");
const prominenceInputs = read("src/lib/research/worldProminenceInputs.js");
const entityHubProjection = read("src/lib/research/entityHubProjection.js");
const worldCss = read("src/pages/world2029-human.css");
const contributorLensSource = read("src/lib/research/worldContributorLens.js");
const worldJourneySource = read("src/lib/research/worldJourneyProjection.js");
const worldAllResearchSource = read("src/lib/research/worldAllResearchProjection.js");
const worldAllResearchComponent = read("src/components/research/WorldAllResearchTable.jsx");
const worldFindingReviewClient = read("src/lib/research/worldFindingReviewClient.js");
const worldFindingReviewApi = read("api/world-finding-review.js");
const worldConvergenceLensSource = read("src/lib/research/worldConvergenceLensProjection.js");
const worldConvergenceLensComponent = read("src/components/research/WorldConvergenceLens.jsx");
const worldConvergenceLensCss = read("src/components/research/world-convergence-lens.css");
const contributorFindingsComponent = read("src/components/research/ContributorFindingsLens.jsx");
const contributorFindingsSource = read("src/lib/research/contributorFindingsProjection.js");
const worldPeopleSourcesComponent = read("src/components/research/WorldPeopleSources2029.jsx");
const worldPeopleSourcesProjection = read("src/lib/research/worldPeopleSourcesProjection.js");
const attributionAttentionMigration = read("supabase/migrations/20261007163000_ariel_personal_research_attribution_attention_v1.sql");
const topicConvergenceContent = read("src/components/research/TopicConvergenceContent.jsx");
const worldAnchorMapSource = read("src/components/research/WorldAnchorMap.jsx");
const allResearchAdminPolicy = read("supabase/migrations/20260920055800_world_human_gate_research_contributions_admin_read.sql");

// Human-Gate correction: Beit Midrash stays open during the notice-only transition.
assert.match(sitemapSource, /loc:\s*'\/world'/, "World remains addressable independently");
// Sitemap admission of the Beit Midrash is no longer silent: ZURIEL opened it to search on 20.11.2026 ("the whole site is open to Google").
// It is listed once, for the production reading artifact only, by its one canonical address.
assert.equal(sitemapSource.split("loc: '/beit-midrash'").length - 1, 1, "Beit Midrash is admitted to the sitemap once, by an explicit owner decision");
assert.match(sitemapSource, /if \(productionReading\) urls\.push\(\{ loc: '\/beit-midrash'/, "admitted for the production reading artifact only");
assert.match(sitemapSource, /\/topic\//, "canonical Topic/Convergence URLs must remain in sitemap");
const legacyRedirects = Array.isArray(vercelConfig.redirects) ? vercelConfig.redirects : [];
assert.equal(legacyRedirects.some((r) => r.source === "/beit-midrash" || r.source === "/beit-midrash/(.*)"), false, "Beit Midrash must not redirect into World yet");
assert.equal(world.includes('TransitionAnnouncement context="beit"'), false, "World must not show the Beit handoff before public opening");

// World is content inside the one shared Frame, not its own shell/control system.
assert.match(world, /FrameState/);
assert.match(world, /use2029Shell/);
// World/Tzvi release (337): the shared command is passed as the handler (onClick={shell.openCommand}) or called inline.
assert.match(world, /shell\.openCommand(?:\(\)|\})/);
assert.equal(world.includes("shell.openAttention()"), false, "the retired control landing does not keep its local Now button");
assert.equal(world.includes("shell.openRaziel()"), false);
assert.equal(world.includes('to="/heichal"'), false);
assert.equal(world.includes("shareOrCopy"), false);
assert.equal(world.includes("NumberDrawer"), false);
assert.equal(world.includes("AskRaziel"), false);
assert.equal(world.includes("UserCenter"), false);
assert.equal(world.includes('status="LIVE"'), false);
assert.match(world, /status="עולם · גילוי"/);

// The composed public World is the only landing. The legacy control/admin landing is retired;
// an authenticated owner gets one bounded findings-review section inside that same World.
assert.match(world, /<WorldFlightStory2029 research=\{research\} shell=\{shell\}(?: renderPublicationDate=\{renderFlightPublicationDate\})? \/>/);
assert.match(world, /<WorldPublicUpdates2029/);
assert.equal(world.includes("<SourceArrivalList2029"), false, "World uses the neutral public activity projection instead of personal seen-state copy");
assert.match(world, /<WorldSourceStory research=\{research\} shell=\{shell\} compact \/>/);
assert.match(world, /<WorldDiscoveryDoors \/>/);
assert.match(world, /<WorldPeopleSources2029/);
// World/Tzvi release (337, 1.12.2026): aligned to the approved World copy and orbit; the capability checked here is kept.
assert.match(worldPeopleSourcesComponent, /<h2>חוקרים וכותבים<\/h2>/);
assert.match(worldPeopleSourcesComponent, /הדפים הציבוריים מוצגים לפי מועד העדכון, מהחדש לישן/);
assert.equal(world.includes("world-auth-identity-bridge"), false, "the public World must not be hidden behind an account/admin bridge");
assert.equal(world.includes("התחברות / מנהל"), false, "the public World must not present the retired admin entrance");
assert.equal(world.includes("world-admin-tools"), false, "the retired separate admin-tools wrapper must stay removed");
assert.match(world, /activeView !== WORLD_LANDING_VIEW\.FINDING[\s\S]*fetchWorldPublicFindingById\(focusedPublicFindingId\)/,
  "the public finding route loads only its exact public/RLS World DTO");
assert.equal(world.includes("fetchWorldFindingReviewProjection"), false, "World must not download the full private corpus in the browser");
assert.equal(world.includes("fetchWorldFindingReviewPage"), false, "the public World page must not invoke the admin findings-review API");
assert.match(world, /isAdmin \? <React\.Suspense/, "private findings review must render only after AuthContext proves admin identity");
assert.match(world, /React\.lazy\(\(\) => import\("\.\.\/components\/research\/WorldAllResearchTable\.jsx"\)\)/,
  "the heavy review component must stay out of the ordinary public World bundle");
assert.match(worldPeopleSourcesComponent, /if \(!selected\)/,
  "the lightweight World entrance must not open a contributor corpus before the visitor chooses one");
assert.match(worldPeopleSourcesProjection, /fetchContributorFindingsProjection/, "World must load the same contributor projection as the researcher page");
assert.match(worldPeopleSourcesProjection, /fetchContributorSourceCatalogProjection/, "World must reuse the canonical source catalog projection");
assert.match(worldPeopleSourcesProjection, /fetchContributorPublicationCatalog/, "World must reuse the canonical publication catalog");
// Public site-writer sources are distinct from private personal research and admin tools.
assert.match(worldPeopleSourcesComponent, /\{selected \? <section/, "selected writer sources are available to every viewer");
assert.equal(worldPeopleSourcesComponent.includes("selected && isAdmin"), false, "public writer sources are not admin-only");
assert.match(worldPeopleSourcesProjection, /mode: PROJECTOR_MODE\.PUBLIC_VIEW/, "World always uses the anonymous public contributor reader");
assert.equal(worldPeopleSourcesProjection.includes("PROJECTOR_MODE.ADMIN_ALL"), false, "World never requests an admin/private contributor payload");
assert.doesNotMatch(contributorFindingsSource, /owner_slug|personal_scope/, "site contributor lens must not import personal research by owner");
assert.match(contributorFindingsSource, /mode === PROJECTOR_MODE\.ADMIN_ALL \? sessionClient : publicClient\(\)/, "public reads use anonymous client even for signed-in admins");
assert.match(attributionAttentionMigration, /attribution_gap/, "Admin Attention must surface person-owner attribution gaps");
assert.match(attributionAttentionMigration, /פער ייחוס למחקר אישי/, "Attribution gap must be visible in Hebrew");
assert.match(world, /מסע 878/);
// World/Tzvi release (337, 1.12.2026): aligned to the approved World copy and orbit; the capability checked here is kept.
assert.match(world, /מה נפגש כאן/);
assert.equal(world.includes("מפגש"), false, "2029 World public convergence vocabulary must not fall back to meeting labels");
assert.match(worldPeopleSourcesComponent, /אנשים ציבוריים/);
assert.match(worldPeopleSourcesComponent, /aria-label=\{`החומר הציבורי של \$\{selected\.displayName\}`\}/);
assert.equal(world.includes('className="sod29-orbit-map"'), false, "World landing must not keep the old decorative-only orbit map");
assert.match(world, /<h2>נושאים ותוצרים<\/h2>/);
assert.match(world, /className="sod29-section sod29-world-main-nav sod29-world-reading-target" id="world-orbit"/);
assert.match(worldPeopleSourcesComponent, /sod29-world-source-homes/);
assert.equal(world.includes("sod29-world-spatial-gateway"), false, "the retired legacy control landing is removed");
assert.match(world, /sod29-world-all-convergences/);
assert.match(world, /<h2>נושאים ותוצרים<\/h2>/);
assert.match(world, /WORLD_LANDING_VIEW\.CONNECTIONS/,
  "the full convergence catalog must remain behind the explicit connections view");
assert.match(world, /ALL_CONVERGENCES_PAGE_SIZE = 24/);
assert.match(world, /fetchTopicCreatorOptions/);
assert.match(world, /includeTotal: true/);
assert.match(world, /loadMoreConvergences/);
assert.match(world, /to=\{card\.href\}/);
assert.match(worldCss, /sod29-world-catalog-grid/);
assert.match(worldCss, /sod29-world-catalog-card/);
const creatorQuery = buildTopicListQuery({ creator: "צבי (OPOC)", q: "1820", limit: 24, offset: 24 });
assert.equal(creatorQuery.creator, "צבי (OPOC)");
assert.equal(creatorQuery.search, "1820");
assert.equal(creatorQuery.rangeStart, 24);


const discoveryFixture = buildWorldDiscoveryStream({
  topics: [
    { id: "a", slug: "a", title: "חדש א", created_by: "AI", approved_at: "2026-09-19T12:00:00Z", numbers: [888] },
    { id: "b", slug: "b", title: "חדש ב", created_by: "צבי", approved_at: "2026-09-19T13:00:00Z", numbers: [1020] },
    { id: "c", slug: "c", title: "חדש ג", created_by: "מנוע · זהב אחר", approved_at: "2026-09-18T13:00:00Z", numbers: [358] },
    { id: "d", slug: "d", title: "חדש ד", created_by: "שם לא מאושר", approved_at: "2026-09-17T13:00:00Z", numbers: [777] },
  ],
  research: [
    { id: "r-new", created_at: "2026-09-20T08:00:00Z", kind: "relation", statement: "ממצא חי של צבי", value: 170, contributor: "צבי (OPOC)", status: "approved", source_ref: "channel_updates:1" },
    { id: "r-candidate", created_at: "2026-09-21T08:00:00Z", kind: "relation", statement: "לא מאושר", value: 999, contributor: "צבי (OPOC)", status: "candidate" },
  ],
}, {
  limit: 10,
  publicPeople: [{ slug: "tzvi-opoc", displayName: "צבי (OPOC)", aliases: ["צבי"] }],
});
assert.deepEqual(discoveryFixture.items.map((item) => item.label), ["ממצא חי של צבי", "חדש ב", "חדש א", "חדש ג", "חדש ד"]);
assert.deepEqual(discoveryFixture.creators, ["AI", "צבי (OPOC)", "מנוע · זהב אחר", "מקור ציבורי"]);
assert.equal(discoveryFixture.sourceCounts.findings, 1);
assert.equal(discoveryFixture.sourceCounts.convergences, 4);
assert.equal(topicRowToWorldUpdate({ id: "x", title: "X", created_by: "AI" }).creator, "AI");
assert.equal(topicRowToWorldUpdate({ id: "y", title: "Y", created_by: "שם לא מאושר" }).creator, "מקור ציבורי");
const researchUpdate = researchRowToWorldUpdate(
  { id: "r", created_at: "2026-09-20T08:00:00Z", kind: "fact", statement: "מחקר", contributor: "צבי (OPOC)", status: "approved", value: 170 },
  { publicPeople: [{ slug: "tzvi-opoc", displayName: "צבי (OPOC)", aliases: ["צבי"] }] },
);
assert.equal(researchUpdate.kind, "finding");
assert.equal(researchUpdate.creatorSlug, "tzvi-opoc");
assert.equal(researchUpdate.value, 170);
assert.equal(researchRowToWorldUpdate({ id: "candidate", status: "candidate" }), null);
assert.equal(discoveryFixture.note.includes("truth rank"), true);
assert.match(world, /includeResearch: true/);
assert.match(world, /item\.kind === "finding"/);
assert.match(world, /world-discovery-finding/);

// World Research Control Plane extends existing Truth/Research axes instead of inventing a store or status vocabulary.
assert.match(world, /בקרת מחקר בעולם/);
assert.match(world, /תיבת מחקר/);
assert.match(world, /מצב מחקר/);
assert.match(world, /מצב ממשל/);
assert.match(world, /מצב עיבוד עדיין לא מחובר/);
assert.match(world, /מצב פרסום עדיין לא מחובר/);
assert.match(world, /מועמד לציבור אינו פרסום/);
assert.match(world, /WORLD_RESEARCH_ATTENTION/);
assert.match(world, /filterWorldResearchFindings/);
assert.match(worldCss, /sod29-world-research-control/);
assert.match(worldCss, /sod29-world-research-filters/);
assert.match(world, /שיטת גימטריה/);
assert.match(world, /סוג פעולה/);
assert.match(world, /מכפיל/);
assert.match(world, /תלת־ממד/);
assert.match(world, /סט מחקרי/);
assert.match(world, /דברי המקור/);
assert.match(world, /חילוץ המחקר/);
assert.match(world, /fetchResearchSourceOccurrences/);
assert.match(world, /שיטות שנאמרו במקור בלבד/);
assert.match(worldCss, /sod29-world-source-wording/);

const controlFindings = [
  {
    id: "private-candidate",
    status: "candidate",
    access: { tier: "private" },
    verification: { verification_state: "not_tested" },
    projection: { dimensions: {
      researchObjectKind: "observation",
      researchFacets: {
        methods: [{ token: "ragil", namespace: "db_column_or_alias", registryResolutionRequired: true }],
        canonicalMethods: [{ methodKey: "רגיל", dbColumn: "ragil", displayLabel: "רגיל", registryResolved: true }],
        sourceMethods: [{
          token: "מילוי",
          methodKey: "מילוי",
          displayLabel: "מילוי",
          state: "registry_supported_unlinked",
          sourceAttested: true,
          appliesToFinding: false,
        }],
        operation: { operators: ["multiply"], factors: [4], kind: "quantity-product" },
        family: { key: "zvi:spatial:408:zot", cluster: "408 זאת · קוביית חיים", role: "STRUCTURAL_3D" },
        spatial: { is3d: true, role: "STRUCTURAL_3D", mediaClass: "SPATIAL_3D" },
      },
    } },
    source: { sourceRef: "chat:1" },
  },
  {
    id: "public-approved",
    status: "approved",
    access: { tier: "public_candidate" },
    verification: { verification_state: "match" },
    projection: { dimensions: { researchObjectKind: "relation" } },
  },
  {
    id: "canonical-private",
    status: "canonical",
    access: { tier: "private" },
    verification: { verification_state: null },
    projection: { dimensions: { researchObjectKind: "fact" } },
  },
];
assert.deepEqual(researchFindingAxes(controlFindings[0]), {
  kind: "observation", access: "private", governance: "candidate", verification: "not_tested",
});
const control = buildWorldResearchControl(controlFindings);
assert.equal(control.total, 3);
assert.equal(control.byAccess.private, 2);
assert.equal(control.byGovernance.approved, 1);
assert.equal(control.attention.needs_verification, 2);
assert.equal(control.attention.public_candidate, 1);
assert.equal(control.facets.byMethod["רגיל"], 1);
assert.equal(control.facets.byMethod["מילוי"], undefined, "source-only milui must not become verified method filter");
assert.equal(control.facets.bySourceMethod["מילוי"], 1);
assert.equal(control.facets.hasSourceMethodMentions, true);
assert.equal(control.facets.byOperation.multiply, 1);
assert.equal(control.facets.byFactor["4"], 1);
assert.equal(control.facets.spatial3d, 1);
assert.equal(control.facets.byFamily["zvi:spatial:408:zot"].count, 1);
assert.equal(filterWorldResearchFindings(controlFindings, { ...WORLD_RESEARCH_FILTER_DEFAULTS, method: "רגיל" }).length, 1);
assert.equal(filterWorldResearchFindings(controlFindings, { ...WORLD_RESEARCH_FILTER_DEFAULTS, operation: "multiply" }).length, 1);
assert.equal(filterWorldResearchFindings(controlFindings, { ...WORLD_RESEARCH_FILTER_DEFAULTS, factor: "4" }).length, 1);
assert.equal(filterWorldResearchFindings(controlFindings, { ...WORLD_RESEARCH_FILTER_DEFAULTS, spatial: "3d" }).length, 1);
assert.equal(filterWorldResearchFindings(controlFindings, { ...WORLD_RESEARCH_FILTER_DEFAULTS, family: "zvi:spatial:408:zot" }).length, 1);
assert.equal(control.capabilities.processingState, false, "World must not invent raw→processed without Research Intake projection");
assert.equal(control.capabilities.publicationState, false, "public_candidate is not Published");
assert.equal(control.capabilities.rawSource, true);
assert.equal(filterWorldResearchFindings(controlFindings, { ...WORLD_RESEARCH_FILTER_DEFAULTS, attention: "approved" }).length, 1);
assert.equal(filterWorldResearchFindings(controlFindings, { ...WORLD_RESEARCH_FILTER_DEFAULTS, access: "private" }).length, 2);
assert.equal(WORLD_RESEARCH_ATTENTION.public_candidate.label, "מועמד לציבור");

const allMaterialFixture = buildWorldAllResearchProjection({
  researchObjects: [{
    id: "ro1", created_at: "2026-09-20T01:00:00Z", kind: "observation",
    statement: "ממצא פרטי שחייב להיות גלוי ל-Human Gate", status: "candidate",
    privacy_scope: "private", contributor: "צבי (OPOC)", engine_verified: false,
  }],
  sourceMessages: [{
    id: "cu1", created_at: "2026-09-19T01:00:00Z", text: "מקור WhatsApp שעוד לא נותח",
    status: "live", credit: "צבי (OPOC)", channel: "torat-haremez",
  }],
  contributions: [{
    id: "rc1", created_at: "2026-09-18T01:00:00Z", title: "תרומת מחקר",
    body: "גוף התרומה", status: "candidate", author_name: "חוקר",
  }],
  topics: [{
    id: "tc1", created_at: "2026-09-17T01:00:00Z", slug: "topic-1",
    title: "Topic legacy", status: "merged", created_by: "AI",
  }],
}, {
  researchObjects: 1, sourceMessages: 1, contributions: 1, topics: 1,
});
assert.equal(allMaterialFixture.total, 4);
assert.equal(allMaterialFixture.rows.length, 4);
assert.equal(allMaterialFixture.byFamily.research_object, 1);
assert.equal(allMaterialFixture.byFamily.source_message, 1);
assert.equal(allMaterialFixture.byFamily.contribution, 1);
assert.equal(allMaterialFixture.byFamily.topic, 1);
assert.equal(allMaterialFixture.byAccess.private, 1, "private remains an access label, not a Human-Gate visibility filter");
assert.equal(filterWorldAllResearchRows(allMaterialFixture.rows, { access: "all" }).length, 4);
assert.equal(filterWorldAllResearchRows(allMaterialFixture.rows, { query: "עוד לא נותח" }).length, 1);
assert.equal(filterWorldAllResearchRows(allMaterialFixture.rows, { family: "research_object" }).length, 1);

const publicPreviewScopeFixture = scopeWorldPreviewMaterial({
  researchObjects: [{
    id: "ordinary-private-workflow", source: "channel_updates", source_ref: "channel_updates:public-1",
    contributor: "צבי (OPOC)", privacy_scope: "private",
  }, {
    id: "old-chat-derived", source: "openweb_legacy", source_ref: "openweb_message:legacy-1",
  }, {
    id: "or-geula-derived", source: "channel_updates", source_ref: "channel_updates:or-geula-1#finding",
    contributor: "אור הגאולה",
  }],
  contributions: [{ id: "legacy-chat", origin: "openweb" }, { id: "site-contribution", origin: "whatsapp_group" }],
  sourceMessages: [{ id: "or-geula-1", channel: "or-geula" }, { id: "public-1", channel: "torat-haremez" }],
  excludedChannelSourceRefs: ["channel_updates:or-geula-1"],
});
assert.deepEqual(publicPreviewScopeFixture.researchObjects.map((row) => row.id), ["ordinary-private-workflow"], "legacy private workflow labels do not hide site material");
assert.deepEqual(publicPreviewScopeFixture.contributions.map((row) => row.id), ["site-contribution"], "the old openweb chat archive is outside the special Preview");
assert.deepEqual(publicPreviewScopeFixture.sourceMessages.map((row) => row.id), ["public-1"], "Or Geula stays outside the special Preview");
assert.deepEqual(publicPreviewScopeFixture.excluded, { old_chat: 2, or_geula: 2 });

const personOnlyWorldFixture = buildWorldAllResearchProjection({
  researchObjects: [{
    id: "ordinary-private", created_at: "2026-10-07T10:00:00Z", kind: "observation",
    statement: "מחקר פרטי רגיל", privacy_scope: "private", status: "candidate", meta: {},
  }, {
    id: "ariel-person-only", created_at: "2026-10-07T10:01:00Z", kind: "relation",
    statement: "ממצא אישי של אריאל", privacy_scope: "private", status: "candidate",
    meta: { ext: { personal_scope: { scope: "person_only", owner_slug: "ariel-ben-moshe" } } },
  }],
}, { researchObjects: 2, sourceMessages: 0, contributions: 0, topics: 0 });
assert.deepEqual(personOnlyWorldFixture.rows.map((row) => row.sourceId), ["ordinary-private"], "ordinary private research stays visible to admin World");
assert.equal(personOnlyWorldFixture.excludedPersonOnlyResearch, 1, "only explicit person_only research is removed from the general World tree");

// PhaseA repair — shared World numeric normalizer: null/undefined/empty/whitespace/boolean/array/object
// must never leak in as 0; a genuinely finite 0 must stay 0. Single normalizer, reused everywhere.
assert.equal(normalizeWorldNumber(null), null, "null vs 0");
assert.equal(normalizeWorldNumber(0), 0, "null vs 0");
assert.equal(normalizeWorldNumber(undefined), null);
assert.equal(normalizeWorldNumber(""), null);
assert.equal(normalizeWorldNumber("   "), null);
assert.equal(normalizeWorldNumber(true), null);
assert.equal(normalizeWorldNumber(false), null);
assert.equal(normalizeWorldNumber([]), null);
assert.equal(normalizeWorldNumber([5]), null);
assert.equal(normalizeWorldNumber({}), null);
assert.equal(normalizeWorldNumber("417"), 417);

// PhaseA repair — Truth Axes v3: explicit engine_detail.verification_state always outranks the
// legacy engine_verified boolean; absent an explicit state, a true boolean is only a legacy signal
// and must never be promoted to "match".
const trueMismatch = normalizeWorldAllResearchRow({
  id: "v1", value: 417, engine_verified: true, engine_detail: { verification_state: "mismatch" },
});
assert.equal(trueMismatch.verification, "mismatch", "true+mismatch: explicit state outranks the boolean");

const truePartial = normalizeWorldAllResearchRow({
  id: "v2", value: 417, engine_verified: true, engine_detail: { verification_state: "partial" },
});
assert.equal(truePartial.verification, "partial", "true+partial: explicit state outranks the boolean");

const trueNotTested = normalizeWorldAllResearchRow({
  id: "v3", value: 417, engine_verified: true, engine_detail: { verification_state: "not_tested" },
});
assert.equal(trueNotTested.verification, "not_tested", "true+not_tested: explicit state outranks the boolean");

const trueNoExplicit = normalizeWorldAllResearchRow({ id: "v4", value: 417, engine_verified: true });
assert.equal(trueNoExplicit.verification, "legacy_signal", "absent explicit state, a true boolean stays a legacy signal, never match");

const falseNoExplicit = normalizeWorldAllResearchRow({ id: "v5", value: 417, engine_verified: false });
assert.equal(falseNoExplicit.verification, "not_tested");

const explicitUnknown = normalizeWorldAllResearchRow({ id: "v6", value: 417, engine_detail: { verification_state: "unknown" } });
assert.equal(explicitUnknown.verification, "unknown", "explicit unknown");
assert.equal(resolveExplicitVerificationState({ engine_detail: { verification_state: "unknown" } }), "unknown");

// The verification badge predicate (WorldAllResearchTable) must check mismatch before the legacy
// boolean/match branches, so an explicit mismatch never renders as a verified checkmark.
const worldAllResearchTableSource = read("src/components/research/WorldAllResearchTable.jsx");
assert.equal(
  /row\.engineVerified\s*\|\|\s*row\.verification\s*===\s*"match"/.test(worldAllResearchTableSource),
  false,
  "legacy engineVerified boolean must not be OR'd ahead of the explicit verification state",
);
const mismatchCheckIndex = worldAllResearchTableSource.indexOf('row.verification === "mismatch"');
const matchCheckIndex = worldAllResearchTableSource.indexOf('row.verification === "match"');
assert.ok(mismatchCheckIndex > -1 && matchCheckIndex > -1 && mismatchCheckIndex < matchCheckIndex, "mismatch badge predicate must be checked before the match/verified badge");

// Numeric normalizer and verification-state resolution are shared, not re-forked per file.
const worldAllResearchProjectionSource = read("src/lib/research/worldAllResearchProjection.js");
const worldConvergenceLensProjectionSource = read("src/lib/research/worldConvergenceLensProjection.js");
assert.match(worldAllResearchProjectionSource, /normalizeWorldNumber/);
assert.match(worldAllResearchProjectionSource, /resolveExplicitVerificationState/);
assert.match(worldConvergenceLensProjectionSource, /normalizeWorldNumber/);

// Human-Gate Convergence 2029: one explainable projection over existing Topic + Research Relation.
const Z1 = "11111111-1111-4111-8111-111111111111";
const Z2 = "22222222-2222-4222-8222-222222222222";
const Z3 = "33333333-3333-4333-8333-333333333333";
const Z4 = "44444444-4444-4444-8444-444444444444";
const Z5 = "55555555-5555-4555-8555-555555555555";
const Z6 = "66666666-6666-4666-8666-666666666666";
const convergenceMaterialFixture = buildWorldAllResearchProjection({
  researchObjects: [{
    id: "rel-mismatch", created_at: "2026-09-20T03:00:00Z", kind: "relation",
    statement: "משפחת 417 עם אי־התאמה", value: 417, status: "candidate",
    privacy_scope: "private", contributor: "צבי (OPOC)", engine_verified: false,
    engine_detail: { verification_state: "partial_match_with_mismatches" },
    source_ref: "channel_updates:" + Z1 + "#batch003:mixed",
    meta: { batch_key: "G3_ZVI_RESEARCH_BATCH_003", source_refs: ["channel_updates:" + Z1] },
  }, {
    id: "rel-verified", created_at: "2026-09-19T03:00:00Z", kind: "relation",
    statement: "רחל מבכה = כפרה = ארחמנו = 305", value: 305, status: "candidate",
    privacy_scope: "private", contributor: "צבי (OPOC)", engine_verified: true,
    engine_detail: { verification_state: "match" },
    source_ref: "channel_updates:" + Z2 + "#batch003:305",
    meta: { batch_key: "G3_ZVI_RESEARCH_BATCH_003", source_refs: ["channel_updates:" + Z2, "channel_updates:" + Z3] },
  }, {
    id: "obs-held", created_at: "2026-09-18T03:00:00Z", kind: "observation",
    statement: "Observation is not itself a convergence", value: 98, status: "candidate",
    privacy_scope: "private", contributor: "צבי (OPOC)", source_ref: "channel_updates:" + Z3,
  }],
  sourceMessages: [
    { id: Z1, created_at: "2026-09-20T01:00:00Z", text: "417 מקור", status: "live", credit: "צבי (OPOC)", channel: "torat-haremez" },
    { id: Z2, created_at: "2026-09-19T01:00:00Z", text: "305 מקור", status: "live", credit: "צבי (OPOC)", channel: "torat-haremez" },
    { id: Z3, created_at: "2026-09-18T01:00:00Z", text: "305 מקור נוסף", status: "live", credit: "צבי (OPOC)", channel: "torat-haremez" },
    { id: Z4, created_at: "2026-09-17T01:00:00Z", text: "📷 עדכון", image_url: "https://example.com/a.jpg", status: "live", credit: "צבי (OPOC)", channel: "torat-haremez" },
    { id: Z5, created_at: "2026-09-16T01:00:00Z", text: "📷 עדכון", image_url: "https://example.com/b.jpg", status: "live", credit: "צבי (OPOC)", channel: "torat-haremez" },
    { id: Z6, created_at: "2026-09-15T01:00:00Z", text: "📷 עדכון", image_url: "https://example.com/b.jpg", status: "live", credit: "צבי (OPOC)", channel: "torat-haremez" },
  ],
  topics: [{
    id: "tc-approved", created_at: "2026-09-17T01:00:00Z", approved_at: "2026-09-18T01:00:00Z",
    slug: "topic-approved", title: "305 — רחל מבכה = כפרה", status: "approved",
    created_by: "ZURIEL", quality: 9, meter_score: 90, highlight_numbers: [305],
  }],
  convergenceCandidates: [{
    id: "cand-approved-mismatch",
    subject_ref: "417",
    recommendation: "needs_check",
    conf: 1,
    node_id: null,
    created_at: "2026-09-20T04:00:00Z",
    why: {
      reason: "approved_legacy_topic_contains_engine_mismatch",
      topic_slug: "tzvi-conv-417",
      topic_title: "417 — זית",
      topic_status: "approved",
      mismatches: [{ phrase: "האר פניך ונושעה", expected: 417, actual: 803 }],
    },
  }],
}, { researchObjects: 3, sourceMessages: 6, topics: 1, contributions: 0 });

const convergenceLensFixture = buildWorldConvergenceLensProjection(convergenceMaterialFixture);
assert.equal(convergenceLensFixture.total, 4, "Topic compositions + Research Relations + pending Research Candidates enter the meaningful convergence lens");
assert.equal(convergenceLensFixture.approvedTopics, 1);
assert.equal(convergenceLensFixture.researchRelations, 2);
assert.equal(convergenceLensFixture.pendingCandidates, 1);
assert.equal(convergenceLensFixture.verifiedRelations, 1);
assert.equal(convergenceLensFixture.rows[0].id, "research:rel-verified", "research_strength (default) must rank the explicit match before the needs_check mismatch");
assert.equal(filterWorldConvergenceRows(convergenceLensFixture.rows, { attention: "needs_decision" }).length, 2, "partial_match_with_mismatches must remain decision-changing");
const convergenceLensAttentionOrdered = orderWorldConvergenceRows(convergenceLensFixture.rows, "attention");
assert.equal(convergenceLensAttentionOrdered[0].id, "candidate:cand-approved-mismatch", "attention ordering may surface a needs_check mismatch affecting an approved Topic first");
assert.equal(convergenceLensAttentionOrdered[0].confidence, 1);
assert.equal(Object.hasOwn(convergenceLensAttentionOrdered[0], "score"), false, "candidate confidence must not become a universal truth score");
assert.equal(Object.hasOwn(convergenceLensAttentionOrdered[0], "score"), false, "Convergence 2029 must not emit a universal numeric truth score");
assert.equal(filterWorldConvergenceRows(convergenceLensFixture.rows, { layer: "research_relation" }).length, 2);
assert.equal(filterWorldConvergenceRows(convergenceLensFixture.rows, { layer: "research_candidate" }).length, 1);
assert.equal(filterWorldConvergenceRows(convergenceLensFixture.rows, { attention: "verified" }).length, 1);
assert.equal(orderWorldConvergenceRows(convergenceLensFixture.rows, "human_curated")[0].layer, "topic_history");
assert.equal(convergenceLensFixture.capabilities.rawLegacyDiscoveryIncluded, false);
assert.equal(convergenceLensFixture.capabilities.globalCrossMethodFeed, false);

// PhaseA repair — a legacy engine_verified=true relation with no explicit verification_state must
// never rank/read as an engine match, and dependency grouping (parent_id chain, exact identity only)
// must not certify an unverified sibling just because a matched member shares its dependency root.
const D1 = "77777777-7777-4777-8777-777777777777";
const legacyVsMatchMaterial = buildWorldAllResearchProjection({
  researchObjects: [{
    id: "dep-parent-match", created_at: "2026-09-20T04:00:00Z", kind: "relation",
    statement: "הורה מאומת", value: 501, status: "candidate", privacy_scope: "private",
    engine_verified: true, engine_detail: { verification_state: "match" },
    source_ref: "channel_updates:" + D1,
  }, {
    id: "dep-child-legacy", created_at: "2026-09-20T04:05:00Z", kind: "relation", parent_id: "dep-parent-match",
    statement: "צאצא עם סימון ישן בלבד", value: 501, status: "candidate", privacy_scope: "private",
    engine_verified: true,
  }],
}, { researchObjects: 2 });
const legacyVsMatchLens = buildWorldConvergenceLensProjection(legacyVsMatchMaterial);
const depParentRow = legacyVsMatchLens.rows.find((row) => row.id === "research:dep-parent-match");
const depChildRow = legacyVsMatchLens.rows.find((row) => row.id === "research:dep-child-legacy");
assert.equal(depParentRow.verification, "match");
// Ranked-row density fix: the dependency family contributes exactly ONE top-level ranked
// row — the stronger member (explicit match outranks an unconfirmed legacy signal via
// compareResearchStrength), never one row per member. The weaker member is never a second
// top-level row, but stays fully inspectable under the representative's dependency.members,
// with its own legacy signal never promoted to match by grouping with a matched parent.
assert.equal(depChildRow, undefined, "the weaker member is never a second top-level ranked row");
assert.equal(depParentRow.dependency.memberCount, 2, "explicit parent_id chain groups the pair before rank");
const depMemberById = Object.fromEntries(depParentRow.dependency.members.map((m) => [m.id, m]));
assert.equal(depMemberById["research:dep-child-legacy"].verification, "legacy_signal", "child's own legacy boolean must not be promoted to match by grouping with a matched parent");
assert.equal(
  filterWorldConvergenceRows(legacyVsMatchLens.rows, { query: "צאצא עם סימון ישן" }).length, 1,
  "free-text search must still reach the non-representative member's own content",
);

const zviCoverageFixture = buildZviCoverage(convergenceMaterialFixture);
assert.equal(zviCoverageFixture.totalSources, 6);
assert.equal(zviCoverageFixture.linkedSources, 3);
assert.equal(zviCoverageFixture.unlinkedSources, 3);
assert.equal(zviCoverageFixture.uniqueUnlinked, 2, "same placeholder text with different media must remain distinct compound sources");
assert.equal(zviCoverageFixture.exactDuplicateOccurrences, 1, "only same text + same media is an exact compound repeat");
assert.equal(zviCoverageFixture.buckets.MEDIA_LINEAGE_BACKLOG, 2, "two distinct media artifacts remain two attention items");

assert.equal(world.includes("WorldConvergenceLens"), false, "the retired convergence admin lens is not mounted in World");
assert.match(world, /WorldAllResearchTable/, "the existing findings table is reused inside the owner-only World review section");
assert.match(worldAllResearchComponent, /הממצאים המובילים/, "the owner review explains the ranking in reader language");
assert.match(worldAllResearchComponent, /ConvergenceRatings2029/, "the existing quality\/convergence meter is reused for findings");
assert.match(worldAllResearchComponent, /const \[tree, setTree\] = useState\("all"\)/,
  "all authorized findings must be visible by default so the owner can decide what belongs in the tree");
assert.match(worldAllResearchComponent, /fetchWorldFindingReviewPage/, "the owner review must request bounded server-ranked pages");
assert.match(worldFindingReviewClient, /Authorization: `Bearer \$\{data\.session\.access_token\}`/,
  "the bounded reader must forward the current session rather than use a privileged browser credential");
assert.match(worldFindingReviewApi, /const REVIEW_PAGE = 40/);
assert.match(worldFindingReviewApi, /profile.*role|role.*admin/s, "the server reader must independently require the existing admin role");
assert.equal(worldFindingReviewApi.includes("service_role"), true, "the source must explicitly document that service_role is not used");
assert.equal(worldFindingReviewApi.includes("SERVICE_ROLE"), false, "no service-role credential may be wired into the review reader");
assert.equal(world.includes("adminToolsOpen"), false, "World has no admin-tools presentation state");
assert.match(world, /const explicitContext = (?:view !== WORLD_LANDING_VIEW\.REALITY_MAP && )?new URLSearchParams\(location\.search\)\.get\("focus"\) === "context"/,
  "plain World navigation must ignore stale cross-surface Research Context");
assert.match(world, /if \(!explicitContext \|\|/,
  "Anchored World must require an explicit open-in-World route intent");
assert.match(world, /navigate\("\/world\?focus=context", \{ replace: true \}\)/,
  "an explicit selection made inside World must retain anchored continuation");
assert.match(home2029Page, /navigate\("\/world\?focus=context"\)/,
  "Home search/temporal actions must declare their World context intent");
assert.match(number2029Page, /navigate\("\/world\?focus=context"\)/,
  "Number's explicit open-World action must declare its context intent");
assert.match(post2029Page, /"\/world\?focus=context"/,
  "Post's explicit open-World action must declare its context intent");
assert.match(researcher2029Page, /shell\.go\("\/world\?focus=context"/,
  "Researcher token actions must declare their World context intent");
assert.match(systemFrame2029, /\{ to: "\/world", label: "העולם"/,
  "global World navigation must remain a neutral destination without context intent");
assert.equal(world.includes("WORLD_CONTROL_MODE_ALWAYS_VISIBLE"), false, "build-phase always-visible admin mode must be removed");
assert.equal(world.includes("setAdminMode(Boolean(controlMode))"), false, "anchored World admin mode must not auto-open");
assert.match(world, /if \(!isAdmin\) setAdminMode\(false\)/);
assert.match(worldPeopleSourcesComponent, /החומר בעולם/);
assert.match(worldPeopleSourcesComponent, /material\.slug === selected\?\.slug/, "slug changes never render an old contributor payload");
assert.match(world, /<h2>נושאים ותוצרים<\/h2>/, "public World catalog must keep the reader-facing connections heading");
assert.equal(world.includes("CONVERGENCE INDEX · PUBLIC PROJECTION"), false, "public World must not expose internal projection vocabulary");
assert.equal(world.includes("CANONICAL CONVERGENCE INDEX"), false, "legacy Topic catalog must not claim canonical Convergence identity");
assert.match(worldPeopleSourcesComponent, /selected \? <section className="sod29-section sod29-world-selected-source"/);
assert.equal(world.includes("CONVERGENCES_LABEL} בולטות"), false, "landing must not render a second generic prominent-convergences surface");
assert.match(worldAnchorMapSource, /עוגנים נבחרים/);
assert.match(worldAnchorMapSource, /אינה רשימת כל העוגנים בעולם/);
assert.match(contributorFindingsComponent, /\$\{NUMBER_PAGE_BASE\}\/\$\{value\}/);
assert.equal(contributorFindingsComponent.includes("to={\`/number/"), false, "Contributor Findings must not jump back to Legacy Number");
assert.match(worldAllResearchSource, /NUMBER_PAGE_BASE \+ "\/" \+ value/);
assert.match(worldConvergenceLensSource, /NUMBER_PAGE_BASE \+ "\/" \+ value/);
assert.match(topicConvergenceContent, /\$\{NUMBER_PAGE_BASE\}\/\$\{c\.value\}/);
assert.match(topicConvergenceContent, /\$\{NUMBER_PAGE_BASE\}\/\$\{r\.value\}/);
assert.match(worldAllResearchComponent, /הממצאים המובילים/);
assert.match(worldAllResearchComponent, /aria-label="מדדי ממצא נפרדים"/,
  "the adopted World review separates finding strength and evidence quality");
assert.match(worldAllResearchComponent, /מד הנושא אינו מד הממצא או ציון אמת/,
  "a target Topic rating must not be presented as finding verification or a truth score");
assert.match(worldAllResearchComponent, /quality=\{rating\?\.quality \?\? null\}/);
assert.match(worldAllResearchComponent, /meterScore=\{rating\?\.meterScore \?\? null\}/);
assert.match(worldAllResearchComponent, /הכול · בלי הסתרה/);
assert.match(worldAllResearchComponent, /פרטי · גלוי לך/);
assert.match(worldAllResearchComponent, /נמצא ב־\{occurrences\.length\} הופעות/);
assert.match(worldAllResearchComponent, /הנוסח המלא ביותר מוצג למעלה/);
assert.match(worldAllResearchComponent, /<DuplicateOccurrences row=\{row\}/);
assert.match(worldCss, /\.sod29-world-all-research-duplicates/);
for (const table of ["research_objects", "channel_updates", "research_contributions", "topic_cards"]) {
  assert.equal(
    worldAllResearchSource.includes('fetchAllRows(\n      "' + table + '"'),
    true,
    "Human Gate all-material reader must consume " + table,
  );
}
assert.match(worldAllResearchSource, /\.eq\("privacy_scope", "public"\)/, "public reader must narrow transport to public research rows");
assert.match(worldAllResearchSource, /\.in\("status", PUBLIC_RESEARCH_STATUSES\)/, "public reader must narrow transport to approved or canonical research rows");
assert.equal(/SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY/.test(worldAllResearchSource), false, "Human Gate reader must rely on current-session admin RLS, not service role");
assert.equal(/\.insert\(|\.update\(|\.delete\(|\.upsert\(/.test(worldAllResearchSource), false, "all-material projection must remain read-only");
assert.match(allResearchAdminPolicy, /create policy research_contributions_admin_read/i);
assert.match(allResearchAdminPolicy, /for select/i);
assert.match(allResearchAdminPolicy, /to authenticated/i);
assert.match(allResearchAdminPolicy, /public\.rd_is_admin\(\)/);
assert.equal(/for\s+(insert|update|delete|all)/i.test(allResearchAdminPolicy), false, "Human Gate policy must grant SELECT only");
assert.equal(/to\s+anon|to\s+public/i.test(allResearchAdminPolicy), false, "Human Gate policy must not widen public access");

assert.match(worldConvergenceLensComponent, /כל ההתכנסויות · Ranked Lens/);
assert.match(worldConvergenceLensComponent, /Rank ≠ Truth/);
assert.match(worldConvergenceLensComponent, /למה הוא כאן\?/);
assert.match(worldConvergenceLensComponent, /ZVI · FULL CORPUS COVERAGE/);
assert.match(worldConvergenceLensSource, /Never collapse to one opaque/);
assert.match(worldConvergenceLensSource, /rawLegacyDiscoveryIncluded: false/);
assert.match(worldConvergenceLensSource, /globalCrossMethodFeed: false/);
assert.equal(/\.from\(["']convergences["']/.test(worldConvergenceLensSource), false, "raw legacy equality buckets must stay outside the meaningful convergence lens");
assert.equal(/\.from\(["']cross_method_strength["']/.test(worldConvergenceLensSource), false, "global convergence lens must not trigger the expensive cross-method corpus view");
assert.equal(/\.insert\(|\.update\(|\.delete\(|\.upsert\(/.test(worldConvergenceLensSource + worldConvergenceLensComponent), false, "Convergence Lens must remain read-only");
assert.equal(/SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY/.test(worldConvergenceLensSource + worldConvergenceLensComponent), false);
assert.equal(worldAllResearchSource.includes('supabase.rpc("admin_convergence_candidates"'), false, "public projection must never invoke an admin RPC");
assert.equal(/\.from\(["']research_candidates["']/.test(worldAllResearchSource), false, "pending candidates must use the existing secured admin RPC, not a direct table grant");
assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(worldConvergenceLensCss), false, "scoped Convergence UI must use canonical theme tokens, not local hex colors");

// PhaseB — Source/Member Inspector: exact base-identity source lookup, full dependency
// family members, raw engine/scoped verification states, and candidate shared_sources /
// warnings / generatedBy all inspectable — never a second network/DB read, never fuzzy text.
assert.match(worldConvergenceLensSource, /No fuzzy text matching/);
assert.match(worldConvergenceLensSource, /function baseSourceIdentity/);
assert.match(worldConvergenceLensSource, /function buildSourceIndex/);
assert.match(worldConvergenceLensSource, /resolvedSources/);
assert.match(worldConvergenceLensSource, /engineVerificationStateRaw/);
assert.match(worldConvergenceLensSource, /scopeVerificationStates/);
assert.equal(/\.from\(["'](channel_updates|research_contributions|research_objects|topic_cards)["']/.test(worldConvergenceLensSource), false, "Source Inspector must reuse the already-authorized allResearchProjection payload, never issue its own read");
assert.match(worldConvergenceLensComponent, /Source\/Member Inspector/);
assert.match(worldConvergenceLensComponent, /קישור מדיה מקורית/);
assert.equal(/<img[\s>]/.test(worldConvergenceLensComponent), false, "original source media must open via an explicit link, never an auto-loaded <img>");
assert.match(worldConvergenceLensComponent, /Source Occurrences/);
assert.match(worldConvergenceLensComponent, /לא ספירת Findings/);
assert.equal(
  worldConvergenceLensComponent.includes("{Object.entries(VERIFICATION_LABELS).map"),
  false,
  "verification filter must offer live/dynamic states from byVerification, not a hardcoded enumeration",
);
assert.match(worldConvergenceLensComponent, /optionsFrom\(projection\.byVerification\)/);

const F1 = "bbbbbbbb-0001-4bbb-8bbb-bbbbbbbbbbb1";
const phaseBSourceFixture = buildWorldAllResearchProjection({
  researchObjects: [{
    id: "pb-rel-frag", created_at: "2026-09-20T05:00:00Z", kind: "relation", value: 1820,
    contributor: "חוקר א", engine_detail: { verification_state: "match" },
    source_ref: "channel_updates:" + F1 + "#semantic/batch",
  }],
  sourceMessages: [
    { id: F1, created_at: "2026-09-20T01:00:00Z", text: "ניסוח מלא של הודעת מקור", status: "live", credit: "צבי (OPOC)", channel: "torat-haremez" },
  ],
}, { researchObjects: 1, sourceMessages: 1 });
const phaseBSourceLens = buildWorldConvergenceLensProjection(phaseBSourceFixture);
const phaseBRelationRow = phaseBSourceLens.rows.find((row) => row.id === "research:pb-rel-frag");
assert.equal(phaseBRelationRow.resolvedSources[0].baseRef, "channel_updates:" + F1, "a #fragment sourceRef must resolve by exact base identity only");
assert.equal(phaseBRelationRow.resolvedSources[0].statement, "ניסוח מלא של הודעת מקור");

// PhaseB2 — media clickability gate: only an explicit http(s) media ref renders as a
// clickable link; storage-object:<uuid>/other protected refs stay non-clickable, never
// resolved/bypassed client-side. Contribution body (statement=title, secondary=body) must
// render in full via the Source Inspector, no truncation.
const CM1 = "88888888-1111-4888-8888-888888888801";
const CB1 = "contrib-body-1";
const mediaClickabilityMaterial = buildWorldAllResearchProjection({
  researchObjects: [{
    id: "rel-media-clickability", created_at: "2026-09-20T06:00:00Z", kind: "relation",
    statement: "בדיקת קישוריות מדיה", value: 601, status: "candidate", privacy_scope: "private",
    engine_verified: true, engine_detail: { verification_state: "match" },
    source_ref: "channel_updates:" + CM1,
    meta: { source_refs: ["research_contributions:" + CB1] },
  }],
  sourceMessages: [
    { id: CM1, created_at: "2026-09-20T01:00:00Z", text: "מקור עם הפניית מדיה מוגנת", image_url: "storage-object:99999999-2222-4999-8999-999999999902", status: "live", credit: "חוקר מדיה" },
  ],
  contributions: [
    { id: CB1, created_at: "2026-09-20T02:00:00Z", title: "כותרת תרומה", body: "גוף התרומה המלא עם פירוט נרחב שממשיך הרבה מעבר לכותרת עצמה.", image_url: "https://example.com/media/clickable.jpg", author_name: "תורם א" },
  ],
}, { researchObjects: 1, sourceMessages: 1, contributions: 1 });
const mediaClickabilityLens = buildWorldConvergenceLensProjection(mediaClickabilityMaterial);
const mediaClickabilityRow = mediaClickabilityLens.rows.find((row) => row.id === "research:rel-media-clickability");
const resolvedByBase = Object.fromEntries(mediaClickabilityRow.resolvedSources.map((item) => [item.baseRef, item]));
const protectedSource = resolvedByBase["channel_updates:" + CM1];
const contributionSource = resolvedByBase["research_contributions:" + CB1];
assert.equal(protectedSource.mediaUrl, null, "a non-http media ref must never render as a clickable external link");
assert.equal(protectedSource.mediaRef, "storage-object:99999999-2222-4999-8999-999999999902", "a protected/internal ref stays inspectable as a non-clickable provenance ref");
assert.equal(contributionSource.mediaUrl, "https://example.com/media/clickable.jpg", "an explicit http(s) media ref is clickable");
assert.equal(contributionSource.mediaRef, null);
assert.equal(contributionSource.statement, "כותרת תרומה", "contribution statement is the title");
assert.equal(contributionSource.body, "גוף התרומה המלא עם פירוט נרחב שממשיך הרבה מעבר לכותרת עצמה.", "contribution body/secondary must render in full, no truncation");

// PhaseB2 — shared_sources may be structured { base_source, members } (live-observed shape),
// not just legacy plain ref strings. A structured entry must never coerce to
// "[object Object]", and raw member ids never expand into sourceRefs as if independently
// evidential. why.paths[] source_ref/base_source are exact source-owned provenance and
// belong in sourceRefs too.
const SS1 = "88888888-3333-4888-8888-888888888803";
const SS2 = "88888888-4444-4888-8888-888888888804";
const MEMBER_A = "11111111-aaaa-4111-8111-111111111102";
const MEMBER_B = "11111111-aaaa-4111-8111-111111111103";
const structuredSharedSourcesMaterial = buildWorldAllResearchProjection({
  convergenceCandidates: [{
    id: "cand-structured-shared",
    subject_ref: "602",
    recommendation: "needs_check",
    conf: null,
    created_at: "2026-09-20T07:00:00Z",
    why: {
      reason: "בדיקת shared_sources מובנה",
      shared_sources: [{ base_source: "channel_updates:" + SS1, members: [MEMBER_A, MEMBER_B] }],
      paths: [{ source_ref: "channel_updates:" + SS2, contributor: "חוקר ב" }],
    },
  }],
});
const structuredSharedSourcesLens = buildWorldConvergenceLensProjection(structuredSharedSourcesMaterial);
const structuredSharedSourcesRow = structuredSharedSourcesLens.rows.find((row) => row.id === "candidate:cand-structured-shared");
assert.deepEqual(
  structuredSharedSourcesRow.sharedSources,
  [{ baseSource: "channel_updates:" + SS1, members: [MEMBER_A, MEMBER_B] }],
  "structured why.shared_sources {base_source,members} must survive intact, never clean(object)->'[object Object]'",
);
assert.ok(structuredSharedSourcesRow.sourceRefs.includes("channel_updates:" + SS1), "shared_sources[].base_source is an exact provenance ref");
assert.ok(structuredSharedSourcesRow.sourceRefs.includes("channel_updates:" + SS2), "why.paths[].source_ref is an exact provenance ref");
assert.equal(structuredSharedSourcesRow.sourceRefs.includes(MEMBER_A), false, "raw shared_sources members are not independently-evidential source refs");
assert.equal(structuredSharedSourcesRow.sourceRefs.includes(MEMBER_B), false);

// PhaseC — Zvi coverage: compound identity is derived across ALL Zvi occurrences (linked +
// unlinked) before linkage is checked, so a mixed-linkage identity (an unlinked recurrence
// of an already-linked compound identity) is told apart from a truly uncovered identity.
const ZM_LINKED = "99999999-1111-4999-8999-999999999911";
const ZM_MIXED_UNLINKED = "99999999-2222-4999-8999-999999999922";
const ZM_UNCOVERED_A = "99999999-3333-4999-8999-999999999933";
const ZM_UNCOVERED_B = "99999999-4444-4999-8999-999999999944";
const zviMixedLinkageMaterial = buildWorldAllResearchProjection({
  researchObjects: [{
    id: "rel-zvi-linked", created_at: "2026-09-20T08:00:00Z", kind: "relation",
    statement: "קשר מקושר", value: 701, status: "candidate", privacy_scope: "private",
    source_ref: "channel_updates:" + ZM_LINKED,
  }],
  sourceMessages: [
    { id: ZM_LINKED, created_at: "2026-09-20T01:00:00Z", text: "טקסט זהה", image_url: "https://example.com/same.jpg", status: "live", credit: "zvi-fixture" },
    { id: ZM_MIXED_UNLINKED, created_at: "2026-09-19T01:00:00Z", text: "טקסט זהה", image_url: "https://example.com/same.jpg", status: "live", credit: "zvi-fixture" },
    { id: ZM_UNCOVERED_A, created_at: "2026-09-18T01:00:00Z", text: "טקסט אחר", image_url: "https://example.com/other.jpg", status: "live", credit: "zvi-fixture" },
    { id: ZM_UNCOVERED_B, created_at: "2026-09-17T01:00:00Z", text: "טקסט אחר", image_url: "https://example.com/other.jpg", status: "live", credit: "zvi-fixture" },
  ],
}, { researchObjects: 1, sourceMessages: 4 });
const zviMixedLinkageCoverage = buildZviCoverage(zviMixedLinkageMaterial);
assert.equal(zviMixedLinkageCoverage.totalOccurrences, 4);
assert.equal(zviMixedLinkageCoverage.linkedOccurrences, 1);
assert.equal(zviMixedLinkageCoverage.unlinkedOccurrences, 3);
assert.equal(zviMixedLinkageCoverage.unlinkedCompoundIdentities, 2, "2 distinct compound identities among the 3 unlinked occurrences");
assert.equal(zviMixedLinkageCoverage.uncoveredCompoundIdentities, 1, "only the never-linked identity is truly uncovered");
assert.equal(zviMixedLinkageCoverage.unlinkedOccurrencesAlreadyCoveredBySameCompoundIdentity, 1, "the unlinked recurrence of the already-linked identity is mixed linkage, not uncovered");
assert.equal(zviMixedLinkageCoverage.exactDuplicateOccurrencesWithinUnlinked, 1, "the two truly-uncovered occurrences with identical text+media are one exact duplicate");

// PhaseC — Research Strength no longer reasons about governance/meterScore/quality/
// confidence/recency. Independence (independent_group_count) may break a verification tie;
// unknown independence is never coerced to zero.
const independenceTieMaterial = buildWorldAllResearchProjection({
  convergenceCandidates: [
    {
      id: "cand-independent-4", subject_ref: "801", recommendation: "needs_check", conf: null, created_at: "2026-09-10T00:00:00Z",
      why: { reason: "needs_check", independent_group_count: 4 },
    },
    {
      id: "cand-independence-unknown", subject_ref: "802", recommendation: "needs_check", conf: null, created_at: "2026-09-20T00:00:00Z",
      why: { reason: "needs_check" },
    },
  ],
});
const independenceTieLens = buildWorldConvergenceLensProjection(independenceTieMaterial);
assert.equal(independenceTieLens.rows[0].id, "candidate:cand-independent-4", "an explicit positive independent_group_count outranks unknown independence at the same verification class");
const independentRow = independenceTieLens.rows.find((row) => row.id === "candidate:cand-independent-4");
const unknownIndependenceRow = independenceTieLens.rows.find((row) => row.id === "candidate:cand-independence-unknown");
assert.equal(independentRow.independentGroupCount, 4);
assert.equal(unknownIndependenceRow.independentGroupCount, null, "unknown independence must stay null, never coerced to zero");

// Explicit independent_group_count=0 is not evidence of independence either — it must tie
// with unknown/null independence, never outrank it. Both fall through to the evidence/
// stable-id tie, same as two nulls would.
const independenceZeroVsNullMaterial = buildWorldAllResearchProjection({
  convergenceCandidates: [
    {
      id: "cand-independence-zero", subject_ref: "803", recommendation: "needs_check", conf: null, created_at: "2026-09-20T00:00:00Z",
      why: { reason: "needs_check", independent_group_count: 0 },
    },
    {
      id: "cand-independence-null", subject_ref: "804", recommendation: "needs_check", conf: null, created_at: "2026-09-10T00:00:00Z",
      why: { reason: "needs_check" },
    },
  ],
});
const independenceZeroVsNullLens = buildWorldConvergenceLensProjection(independenceZeroVsNullMaterial);
assert.equal(
  independenceZeroVsNullLens.rows[0].id, "candidate:cand-independence-null",
  "explicit independent_group_count=0 must tie with unknown/null independence, never outrank it — final tie falls to stable id",
);
const zeroIndependenceRow = independenceZeroVsNullLens.rows.find((row) => row.id === "candidate:cand-independence-zero");
assert.equal(zeroIndependenceRow.independentGroupCount, 0, "explicit zero must be preserved as 0, not coerced to null");

// Read-model coverage must never become Research Strength. Both candidates have the same
// verification and unknown independence; one source family is resolvable in the current
// Inspector payload (channel_updates) while the other is a real external posts: ref that
// this payload does not load. The stable id decides — not UI source-family coverage.
const UE1 = "88888888-5555-4888-8888-888888888805";
const sourceFamilyNeutralMaterial = buildWorldAllResearchProjection({
  sourceMessages: [
    { id: UE1, created_at: "2026-09-20T01:00:00Z", text: "מקור קיים לעדות", status: "live", credit: "חוקר ג" },
  ],
  convergenceCandidates: [
    {
      id: "cand-aaa-post-source", subject_ref: "901", recommendation: "needs_check", conf: null, created_at: "2026-09-20T00:00:00Z",
      evidence_refs: ["posts:123"], why: { reason: "needs_check" },
    },
    {
      id: "cand-zzz-channel-source", subject_ref: "902", recommendation: "needs_check", conf: null, created_at: "2026-09-01T00:00:00Z",
      why: { reason: "needs_check", shared_sources: [{ base_source: "channel_updates:" + UE1, members: [] }] },
    },
  ],
}, { sourceMessages: 1 });
const sourceFamilyNeutralLens = buildWorldConvergenceLensProjection(sourceFamilyNeutralMaterial);
const sourceFamilyById = new Map(sourceFamilyNeutralLens.rows.map((row) => [row.id, row]));
assert.equal(
  sourceFamilyById.get("candidate:cand-aaa-post-source").resolvedSources.some((item) => item.resolved),
  false,
  "posts: source is honestly unresolved by this bounded Inspector payload",
);
assert.equal(
  sourceFamilyById.get("candidate:cand-zzz-channel-source").resolvedSources.some((item) => item.resolved),
  true,
  "channel_updates source resolves in the current Inspector payload",
);
assert.equal(
  sourceFamilyNeutralLens.rows[0].id, "candidate:cand-aaa-post-source",
  "read-model source-family resolvability must not change Research Strength; stable id decides the tie",
);

// Same verification class, no independence, no evidence either side: final tie is the
// stable id, never createdAt/recency.
const idTieMaterial = buildWorldAllResearchProjection({
  convergenceCandidates: [
    { id: "cand-zzz-newer", subject_ref: "903", recommendation: "needs_check", conf: null, created_at: "2026-09-20T00:00:00Z", why: { reason: "needs_check" } },
    { id: "cand-aaa-older", subject_ref: "904", recommendation: "needs_check", conf: null, created_at: "2026-01-01T00:00:00Z", why: { reason: "needs_check" } },
  ],
});
const idTieLens = buildWorldConvergenceLensProjection(idTieMaterial);
assert.equal(idTieLens.rows[0].id, "candidate:cand-aaa-older", "final Research Strength tie is the stable id (alphabetical), not recency");

// Provenance sort is explicitly "more source refs" and must never fall back into Research
// Strength for its tie-break (which would have preferred the explicit-independence row).
const provenanceTieMaterial = buildWorldAllResearchProjection({
  convergenceCandidates: [
    { id: "cand-prov-z-independent", subject_ref: "905", recommendation: "needs_check", conf: null, created_at: "2026-01-01T00:00:00Z", why: { reason: "needs_check", independent_group_count: 4 } },
    { id: "cand-prov-a-plain", subject_ref: "906", recommendation: "needs_check", conf: null, created_at: "2026-09-20T00:00:00Z", why: { reason: "needs_check" } },
  ],
});
const provenanceTieLens = buildWorldConvergenceLensProjection(provenanceTieMaterial);
const provenanceOrdered = orderWorldConvergenceRows(provenanceTieLens.rows, "provenance");
assert.equal(provenanceOrdered[0].provenanceCount, provenanceOrdered[1].provenanceCount, "fixture rows share the same provenanceCount so the tie-break is exercised");
assert.equal(
  provenanceOrdered[0].id, "candidate:cand-prov-a-plain",
  "provenance tie-break is the stable id, never Research Strength",
);

// human_curated vs research_strength divergence: Research Strength must not prefer an
// approved Topic merely for being governed/approved; human_curated may still prefer it.
const humanCuratedDivergenceMaterial = buildWorldAllResearchProjection({
  topics: [{
    id: "topic-approved-hc", created_at: "2026-09-01T00:00:00Z", approved_at: "2026-09-02T00:00:00Z",
    slug: "topic-approved-hc", title: "Topic מאושר", status: "approved", created_by: "ZURIEL",
  }],
  convergenceCandidates: [{
    id: "cand-independent-hc", subject_ref: "907", recommendation: "needs_check", conf: null, created_at: "2026-09-20T00:00:00Z",
    why: { reason: "needs_check", independent_group_count: 4 },
  }],
});
const humanCuratedDivergenceLens = buildWorldConvergenceLensProjection(humanCuratedDivergenceMaterial);
assert.equal(
  humanCuratedDivergenceLens.rows[0].id, "candidate:cand-independent-hc",
  "Research Strength must not prefer the approved Topic merely for governance",
);
assert.equal(
  orderWorldConvergenceRows(humanCuratedDivergenceLens.rows, "human_curated")[0].id, "topic:topic-approved-hc",
  "human_curated may still prioritize an approved Topic ahead of Research Strength",
);

// 2029 World owns orientation, not the legacy Number UI. Number remains a separate product home.
assert.match(world, /WORLD_LANES/);
// World/Tzvi release (337, 1.12.2026): aligned to the approved World copy and orbit; the capability checked here is kept.
assert.match(world, /aria-label=\{`עיון סביב \$\{subject\.label \|\| subject\.id\}`\}/);
assert.match(world, /items=\{WORLD_LANES\.slice\(1\)\.map/);
assert.match(world, /פרופיל עוגן · אוצרות מחקרית מתפתחת/);
assert.match(world, /דף המספר נשאר הבית הייעודי לחישוב ולביטוי/);
assert.match(world, /לדף המספר ←/);
assert.equal(world.includes("getNumberAnchor"), false, "World must not revive the legacy Number-page anchor reader");
assert.equal(world.includes("NumberHubOpening2029"), false, "World must not import/copy the Number-page UI");
assert.equal(world.includes("מרכז העולם"), false, "anchored World must not repeat the same identity in a second center section");
assert.equal(world.includes("sod29-world-stage"), false, "legacy-looking duplicate anchor stage must stay removed from the 2029 hierarchy");
assert.equal(world.includes("sod29-anchor-core"), false, "anchor identity must not be rendered twice before the profile");
assert.equal(world.includes("sod29-orbit-metrics"), false, "availability counts belong to orientation lanes, not a competing metrics block");
assert.match(world, /החומר סביב העוגן מסודר לפי שכבות/);
for (const lane of ["overview", "media", "calculations", "sources", "relations", "research", "timeline"]) {
  assert.match(world, new RegExp(`activeLane === ["']${lane}["']|key: ["']${lane}["']`), `World orientation lane missing: ${lane}`);
}

// Anchor Profile is consumed through the 2029 Entity projection + existing Universal Finding adapter.
assert.match(entityHubProjection, /numberAnchorToUniversalFinding/);
assert.match(entityHubProjection, /from\("number_anchors"\)/);
assert.match(entityHubProjection, /anchorProfile/);
const anchorFinding = numberAnchorToUniversalFinding({
  value: 1820,
  category: "יסודות",
  fact: "1820 = עוגן",
  hint: "הקשר מחקרי",
  created_at: "2026-09-01T00:00:00Z",
});
assert.equal(anchorFinding.source.sourceRef, "number_anchors:1820");
assert.equal(anchorFinding.projection.dimensions.legacyNumberAnchor.semanticBoundary, "curated-context-not-verified-fact");
assert.equal(anchorFinding.projection.dimensions.legacyNumberAnchor.fact, "1820 = עוגן");

// Media projection consumes existing graph adjacency + published gallery representation.
// It must not revive legacy Gallery/Museum presentation authority.
assert.match(entityHubProjection, /fetchWorldMediaProjection/);
assert.match(entityHubProjection, /from\("gallery_images"\)/);
assert.match(entityHubProjection, /eq\("published", 1\)/);
assert.match(entityHubProjection, /curator_hidden\.is\.null,curator_hidden\.eq\.false/);
const galleryMediaEnvelopeSource = fs.readFileSync("src/lib/research/galleryMediaEnvelope.js", "utf8");
assert.match(galleryMediaEnvelopeSource, /`source_metadata:\$\{relationType\}`/);
assert.match(galleryMediaEnvelopeSource, /`public_catalog:\$\{relationType\}`/);
assert.match(galleryMediaEnvelopeSource, /`reality_graph:\$\{relationType\}`/);
assert.match(entityHubProjection, /buildMediaEnvelope/);
assert.match(entityHubProjection, /row\.published !== 1 \|\| row\.min_tier !== 0 \|\| row\.curator_hidden === true/, "media builder must fail closed on unpublished/tiered/hidden rows");
assert.equal(/\.select\(WORLD_MEDIA_FIELDS\)\s*\.in\(/.test(entityHubProjection), false, "World media reads must also select and gate min_tier");
assert.match(entityHubProjection, /eq\("published", 1\)\s*\.eq\("min_tier", 0\)/);
assert.equal(/WORLD_MEDIA_FIELDS\s*=\s*"[^"]*importance/.test(entityHubProjection), false, "legacy gallery importance must not enter the 2029 media payload");
assert.equal(/\b[ab]\.importance\b/.test(entityHubProjection), false, "legacy gallery importance must not affect 2029 World media order");
assert.match(entityHubProjection, /Legacy gallery importance is intentionally NOT a[\s\S]*World ranking signal/);
assert.match(world, /key: "media", label: "תמונות"/);
assert.match(world, /sod29-world-media-grid/);
assert.match(world, /<CanonicalMediaFigure2029 item=\{item\} thumbnail/);
assert.match(world, /התמונה עצמה אינה הוכחה או דירוג אמת/);
assert.equal(world.includes("MuseumGallery"), false);
assert.equal(world.includes("MuseumGate"), false);
assert.equal(world.includes("getGalleriesOverview"), false);

// World consumes the released shared Experience Context.
assert.match(world, /EXPERIENCE_SURFACE/);
assert.match(world, /resolveExperienceContext/);
assert.match(world, /surface:\s*EXPERIENCE_SURFACE\.WORLD/);
assert.match(world, /WORLD_EXPERIENCE\.experience\.question/);
assert.match(world, /WORLD_EXPERIENCE\.brand\.identity/);
assert.match(world, /WORLD_EXPERIENCE\.brand\.canonicalLatinIdentity/);
assert.match(experienceContext, /\[EXPERIENCE_SURFACE\.WORLD\]/);
assert.match(experienceContext, /question:\s*"מה מתחבר\?"/);
assert.match(experienceContext, /semanticsSurviveDowngrade:\s*true/);

// Brand is consumed semantically. World must not invent or substitute protected artwork locally.
assert.equal(world.includes("/logo.png"), false);
assert.equal(world.includes("master_crown_transparent"), false);
assert.equal(world.includes("WorldBrand"), false);

// Cross-cutting capabilities stay in shared owners; no World-specific variants.
// Match WorldContext as an identifier/token, not as the prefix of the canonical
// buildWorldContextualProminence() presentation helper.
assert.equal(/\bWorldContext\b/.test(world), false, "WorldContext must not be created inside World");
// PENDING ZURIEL DECISION (World/Tzvi release 337, 1.12.2026): the approved World's in-page section index
// (WorldNavigationInventory2029: links and counts to World sections, inside the shared Frame) is World content, not a
// World navigation system. Only that one exact component is admitted; every other forbidden name keeps failing.
const worldWithoutApprovedIndex = world.replaceAll("WorldNavigationInventory2029", "");
for (const forbidden of [
  "WorldFrame", "WorldNavigation", "WorldRaziel", "WorldSearch",
  "WorldCommand", "WorldWorkspace", "WorldShare", "WorldTrace", "WorldEntitlement",
]) assert.equal(worldWithoutApprovedIndex.includes(forbidden), false, `${forbidden} must not be created inside World`);
assert.equal(world.includes("site_flags"), false);
assert.equal(world.includes("platform_tiers"), false);
assert.equal(world.includes("operationalTraceContract"), false);

// No manual arrangement path. World organization stays rule-driven and automatic.
for (const forbidden of ["draggable", "onDragStart", "onDrop", "manualOrder", "WorldRanking"]) {
  assert.equal(world.includes(forbidden), false, `manual/parallel organization leaked: ${forbidden}`);
}
assert.match(world, /filterWorldRelations/);
assert.match(world, /orderWorldRelations/);
assert.match(world, /explainWorldRelation/);
assert.match(world, /פרטי הקשר/);
assert.match(world, /worldActionLabel\(target\)/);
assert.match(world, /<AnchorEvidence item=\{item\}/);
assert.doesNotMatch(world, />\s*(?:בדוק|למה כאן\?)\s*<\/button>/);
assert.match(world, /סינון קשרים/);
assert.match(world, /מיון קשרים/);

// The old World admin entrance is retired; its dormant internals do not gain a public trigger.
assert.match(world, /useAuth/);
assert.match(world, /const \{ isAdmin \} = useAuth\(\)/);
assert.equal(world.includes("מצב מנהל"), false);
assert.equal(world.includes("setAdminMode((value) => !value)"), false);
assert.match(world, /מצב הניהול של העולם נפתח רק כשמנהל בוחר בו/);
assert.match(world, /אינו עוקף הרשאות נתונים/);
assert.match(world, /גישה ·/);
assert.match(world, /ממשל ·/);
assert.match(world, /אימות ·/);
assert.equal(/canonicalize|publishFinding|setGovernance|updateAccess/.test(world), false, "World admin view must not become a truth/publication writer");

// Contributor admission extends the old curated set with live trusted identities.
assert.deepEqual(WORLD_LEGACY_CURATED_CONTRIBUTOR_SLUGS, ["tzvi-opoc", "shimon-haimov", "yaniv-levi", "shachar-kandro"]);
assert.match(contributorLensSource, /live trusted contributors are added from the canonical contributors table/);
assert.match(contributorLensSource, /\.eq\("trusted", true\)/);
assert.match(contributorLensSource, /WORLD_LEGACY_CURATED_CONTRIBUTOR_SLUGS/);
assert.match(world, /fetchWorldContributorLens/);
assert.match(world, /חוקר \/ כותב/);
assert.equal(world.includes("כרגע מאושרים ב־World רק צבי, שמעון חיימוב, יניב לוי ויצחק שחר קנדרו"), false, "World must not publish a stale frozen contributor admission list");
assert.match(contributorLensSource, /admin_all_contributions/);
assert.match(contributorLensSource, /convergences_for_author/);
assert.equal(contributorLensSource.includes(".insert("), false);
assert.equal(contributorLensSource.includes(".update("), false);
assert.equal(contributorLensSource.includes(".upsert("), false);

const contributorFixture = buildWorldContributorLens({
  contributors: [
    { id: "tzvi-id", slug: "tzvi-opoc", display_name: "צבי (OPOC)", wa_names: ["צבי"] },
    { id: "shimon-id", slug: "shimon-haimov", display_name: "שמעון חיימוב", wa_names: [] },
    { id: "yaniv-id", slug: "yaniv-levi", display_name: "יניב לוי", wa_names: [] },
    { id: "shachar-id", slug: "shachar-kandro", display_name: "יצחק שחר קנדרו", wa_names: ["שחר יצחק קנדרו"] },
    { id: "zion-id", slug: "zion-siboni", display_name: "ציון סיבוני", wa_names: [], trusted: true, active: true },
    { id: "fifth-id", slug: "not-approved", display_name: "לא מאושר", wa_names: [] },
  ],
  contributions: [
    { id: "c1", author_contributor_id: "tzvi-id", target_type: "number", target_id: "1020", convergence_slug: "tzvi-1020", gematria_claim: { value: 1020 } },
    { id: "c2", author_contributor_id: "yaniv-id", target_type: "number", target_id: "1820", gematria_claim: { value: 1820 } },
    { id: "c3", author_contributor_id: "fifth-id", target_type: "number", target_id: "1820", gematria_claim: { value: 1820 } },
  ],
  authorConvergences: [
    { id: "v1", author: "יניב לוי", value: 1820, phrases: ["א"], author_phrases: ["ב"] },
    { id: "v2", author: "לא מאושר", value: 1820, phrases: ["ג"] },
  ],
  researchRows: [
    { id: "r1", contributor: "צבי (OPOC)", meta: { contributor_id: "tzvi-id" } },
  ],
  topicRows: [{ slug: "tzvi-1020" }],
  anchor: { type: "number", label: "1820" },
});
assert.equal(contributorFixture.contributors.length, 5);
assert.ok(contributorFixture.bySlug["zion-siboni"], "live trusted contributor must join the World without hard-coded admission");
assert.equal(contributorFixture.bySlug["yaniv-levi"].convergences.length, 1);
assert.equal(contributorFixture.bySlug["yaniv-levi"].relevantContributions.length, 1);
assert.equal(contributorFixture.bySlug["tzvi-opoc"].researchObjectIds.includes("r1"), true);
assert.equal(contributorFixture.bySlug["not-approved"], undefined);
assert.equal(contributionTouchesWorldAnchor({ target_type: "number", target_id: "1820" }, { type: "number", label: "1820" }), true);

const publicLandingFixture = buildWorldLandingContributorProjection({
  contributors: [
    { id: "tzvi-id", slug: "tzvi-opoc", display_name: "צבי (OPOC)", wa_names: ["צבי"] },
    { id: "shimon-id", slug: "shimon-haimov", display_name: "שמעון חיימוב", wa_names: [] },
    { id: "yaniv-id", slug: "yaniv-levi", display_name: "יניב לוי", wa_names: [] },
    { id: "shachar-id", slug: "shachar-kandro", display_name: "יצחק שחר קנדרו", wa_names: [] },
    { id: "zion-id", slug: "zion-siboni", display_name: "ציון סיבוני", wa_names: [], trusted: true, active: true },
    { id: "fifth-id", slug: "not-approved", display_name: "לא מאושר", wa_names: [] },
  ],
  publicContributions: [
    { id: "p1", author_contributor_id: "yaniv-id", title: "מפגש יניב", target_type: "number", target_id: "1820", convergence_slug: "yaniv-1820", gematria_claim: { value: 1820 } },
    { id: "p2", author_contributor_id: "fifth-id", title: "לא אמור להיכנס", target_type: "number", target_id: "999", convergence_slug: "fifth-999", gematria_claim: { value: 999 } },
  ],
});
assert.equal(publicLandingFixture.people.length, 5);
assert.ok(publicLandingFixture.bySlug["zion-siboni"], "trusted contributor must appear in the public World landing projection");
assert.equal(publicLandingFixture.bySlug["yaniv-levi"].meetings.length, 1);
assert.equal(publicLandingFixture.bySlug["not-approved"], undefined);
const publicLandingFetcherSlice = contributorLensSource.slice(
  contributorLensSource.indexOf("export async function fetchWorldLandingContributorProjection"),
  contributorLensSource.indexOf("export async function fetchWorldContributorLens"),
);
assert.equal(publicLandingFetcherSlice.includes("convergences_for_author"), false, "public landing must not consume the legacy unfiltered author convergence RPC");
assert.match(publicLandingFetcherSlice, /research_contributions/);
assert.match(publicLandingFetcherSlice, /\.eq\("status", "approved"\)/);

const golden878 = projectGoldenJourney878({
  topicRows: [
    { slug: "charvot-barzel-1202", title: "מפגש 1202", numbers: [1202, 878], highlight_numbers: [1202], meter_score: 92 },
    { slug: "atzirut-hageula", title: "מפגש 776", numbers: [776, 878], highlight_numbers: [776], meter_score: 90 },
    { slug: "meeting-1010", title: "מפגש 1010", numbers: [878, 588, 1010], highlight_numbers: [1010], meter_score: 82 },
    { slug: "duplicate-1010", title: "עוד 1010", numbers: [878, 1010], highlight_numbers: [1010], meter_score: 70 },
  ],
});
assert.equal(golden878.id, GOLDEN_WORLD_JOURNEY_878.id);
assert.equal(golden878.rootValue, 878);
assert.deepEqual(golden878.paths.map((path) => path.targetValue), [1202, 776, 1010]);
assert.match(worldJourneySource, /fetchTopicCardList/);
assert.equal(/\.rpc\(\s*["']fn_number_journey["']/.test(worldJourneySource), false, "public Golden Journey must not call the privileged Number/Journey projection");
assert.match(worldJourneySource, /number:\s*GOLDEN_WORLD_JOURNEY_878\.rootValue/);
assert.match(worldJourneySource, /rankByMeterScore:\s*true/);
assert.equal(worldJourneySource.includes("journey_classic_seed"), false);
assert.equal(worldJourneySource.includes("journey_seeds"), false);
assert.match(world, /sod29-world-journey-rail/);
assert.match(world, /journeyVisitedValues/);
assert.match(world, /context\?\.dimensions\?\.journeySemanticId/);
assert.match(world, /journeySemanticId:\s*GOLDEN_WORLD_JOURNEY_878\.id/);
assert.match(world, /context\?\.journey\?\.kind === GOLDEN_WORLD_JOURNEY_878\.kind/);
assert.equal(world.includes('shell.go("/journey'), false, "Golden Journey must remain inside World/Research Context in 2029");

// Full Gematria visibility consumes Numeric Research's existing bounded/source-exhaustive contract.
// World no longer hard-caps the rendered reverse lookup at 10 and owns no parallel order.
assert.match(entityHubProjection, /lookupWindow: \{ limit: 500 \}/);
assert.equal(world.includes("out.length >= 10"), false, "World must not hide canonical lookup rows behind the old 10-row display cap");
assert.match(world, /כל רשימת הגימטריות של/);
assert.match(world, /סינון גימטריה לפי שיטה/);
assert.match(world, /סינון גימטריה לפי סוג/);
assert.match(world, /מקור קנוני מלא לפי סדר fn_number_lookup/);

// Admin graph visibility extends the canonical root-of-trust authorization only.
assert.match(adminMigration, /CREATE POLICY nodes_admin_read/i);
assert.match(adminMigration, /CREATE POLICY edges_admin_read/i);
assert.match(adminMigration, /FOR SELECT/i);
assert.match(adminMigration, /TO authenticated/i);
assert.match(adminMigration, /public\.rd_is_admin\(\)/);
assert.equal(/FOR (INSERT|UPDATE|DELETE)/i.test(adminMigration), false, "admin visibility migration must be read-only");
assert.equal(adminMigration.includes("nodes_public_read"), false, "public graph policy must not be weakened");
assert.equal(adminMigration.includes("edges_public_read"), false, "public graph policy must not be weakened");

// Public World copy speaks discovery/product language, not implementation/debug language.
for (const oldCopy of [
  "קורא רק דרך ה־2029 read models הפעילים", "אין fallback שקט ל־Legacy", "World הוא projection",
  "מגיעים מאותו System Frame", "אין projection זמין לעוגן הזה", "המציאות המחקרית פתוחה", "מפת המחקר של המציאות",
]) assert.equal(world.includes(oldCopy), false, `debug/research-default copy leaked: ${oldCopy}`);
assert.match(world, /id="world-orbit" tabIndex=\{-1\} aria-label="עיון בעולם"/);
assert.equal(world.includes("DISCOVERY WORLD"), false, "public World must not expose the old internal English surface label");
assert.match(world, /עולם · גילוי/, "public World keeps the clean reader-facing status");

// No silent substitute: explicit native states exist for loading/error/empty/unavailable.
for (const kind of ["loading", "error", "empty", "unavailable"]) assert.match(world, new RegExp(`kind="${kind}"`));
assert.match(world, /חלק מהנושאים לא נטענו כרגע\. מה שכבר נפתח נשאר זמין/);
assert.match(app, /path="\/world"/);

// Every World -> Books transition goes through the shared Frame so return_exact is snapshotted.
assert.equal(world.includes('to="/books"'), false);
assert.match(world, /import \{ Link \} from "react-router-dom"/, "canonical Topic identities should be crawlable real links");
const shellBookTransitions = [...world.matchAll(/shell\.go\((?:`|")\/books/g)].length;
assert.equal(shellBookTransitions, 2);
// The exact route now owns the projection. A generic inspect panel cannot prove arrival.
assert.match(world, /fetchEntityHubProjection\(\{ nodeId, type: subject.type, key: subject.id/);
assert.match(world, /await resolveWorldItem\(item, data, \{ admin: isAdmin \}\)/);
assert.match(world, /navigate\(result.href, \{ state: worldReturnLinkState\(location.pathname \+ location.search \+ location.hash\)/);
assert.match(world, /id="world-inspected-record"/);
assert.match(world, /returnTo:\s*\{[\s\S]*href: "\/world"/);

// Graph adapter exposes only bounded relation-endpoint display context, never raw metadata.
assert.match(graphAdapter, /function projectedNodeContext/);
assert.match(graphAdapter, /curation:/);
assert.match(graphAdapter, /signal:/);
assert.match(graphAdapter, /from: projectedNodeContext\(from\)/);
assert.match(graphAdapter, /to: projectedNodeContext\(to\)/);

// Density gracefully covers rich / medium / sparse.
const sparse = { identity: { nodeId: "s", type: "number", label: "122" }, timeline: [{ id: "identity", at: "2026-01-01T00:00:00Z" }] };
const medium = { identity: { nodeId: "m", type: "number", label: "604" }, graph: { relations: Array.from({ length: 5 }, (_, i) => ({ id: `r${i}` })) }, timeline: Array.from({ length: 6 }, (_, i) => ({ id: `t${i}` })) };
const rich = { identity: { nodeId: "r", type: "number", label: "1820" }, graph: { relations: Array.from({ length: 30 }, (_, i) => ({ id: `r${i}` })) } };
const multiChannelRich = { identity: { nodeId: "r2", type: "number", label: "358" }, graph: { relations: [{ id: "a" }] }, research: { findings: [{ id: "b" }] }, sources: [{ ref: "c" }] };
assert.equal(classifyWorldPresentationDensity(null), "unavailable");
assert.equal(classifyWorldPresentationDensity(sparse), "sparse");
assert.equal(classifyWorldPresentationDensity(medium), "medium");
assert.equal(classifyWorldPresentationDensity(rich), "rich");
assert.equal(classifyWorldPresentationDensity(multiChannelRich), "rich");
assert.deepEqual(worldProjectionCounts(sparse), { relations: 0, findings: 0, sources: 0, worlds: 0, timeline: 1 });
assert.deepEqual(worldDensityCounts(sparse), { relations: 0, findings: 0, sources: 0, worlds: 0, timeline: 0 });

// Automatic relation projection: contextual curation visibility without an opaque truth score.
const relation = (id, label, type, tier = null, relationType = "related", createdAt = `2026-09-${id}T00:00:00Z`) => ({
  id,
  provenance: { createdAt },
  projection: { relations: [{
    id,
    fromNodeId: "1820-node",
    toNodeId: `${id}-node`,
    relationType,
    from: { id: "1820-node", type: "number", label: "1820", curation: { tier: null }, signal: {} },
    to: { id: `${id}-node`, type, label, space: "core", curation: { tier }, signal: {} },
  }] },
});
const relations = [
  relation("10", "360", "number", null, "equals"),
  relation("11", "חתימת זהב", "entity", "gold", "related"),
  relation("12", "1020", "number", null, "cross"),
];
assert.equal(worldRelationCounterpart(relations[0], "1820-node").label, "360");
assert.deepEqual(worldRelationFacets(relations, "1820-node"), [{ type: "number", count: 2 }, { type: "entity", count: 1 }]);
assert.deepEqual(filterWorldRelations(relations, { currentNodeId: "1820-node", filter: "number" }).map(x => x.id), ["10", "12"]);
assert.deepEqual(orderWorldRelations(relations, { currentNodeId: "1820-node", sort: "recommended" }).map(x => x.id), ["11", "10", "12"], "Compatibility relation list still preserves Gold visibility before neutral reader order");
assert.deepEqual(orderWorldRelations(relations, { currentNodeId: "1820-node", sort: "number_asc" }).map(x => x.id), ["10", "12", "11"]);
assert.deepEqual(orderWorldRelations(relations, { currentNodeId: "1820-node", sort: "number_desc" }).map(x => x.id), ["12", "10", "11"]);
const why = explainWorldRelation(relations[1], "1820-node");
assert.match(why.reasons.join(" "), /אוצרות אנושי: gold/);
assert.match(why.disclaimer, /אינו דירוג אמת/);

// ── G3 contextual prominence Golden calibration ──────────────────────────────
const graphRelation = ({ anchorNodeId, id, label, type = "entity", tier = null, role = null, relationType = "related", meter = null, importance = null }) => ({
  id,
  projection: { relations: [{
    id,
    fromNodeId: anchorNodeId,
    toNodeId: `${id}-node`,
    relationType,
    from: { id: anchorNodeId, type: "number", label: anchorNodeId.replace("-node", ""), curation: {}, signal: {} },
    to: { id: `${id}-node`, type, label, curation: { tier, role }, signal: { meter, importance } },
  }] },
  source: { sourceRef: `edge:${id}` },
  evidence: { refs: [`edge:${id}`] },
});

const golden1820 = {
  identity: { nodeId: "1820-node", type: "number", label: "1820" },
  graph: { relations: [
    graphRelation({ anchorNodeId: "1820-node", id: "site-signature", label: "סוד אלף שמונה מאות עשרים כי לה המלוכה", tier: "gold", role: "signature", relationType: "equals", importance: 5 }),
    graphRelation({ anchorNodeId: "1820-node", id: "research-signature", label: "מספר שמות יהוה בכל התורה", tier: "gold", role: "signature", relationType: "equals", importance: 5 }),
    graphRelation({ anchorNodeId: "1820-node", id: "1020", label: "1020 — השגחה פרטית ותורה", type: "convergence", relationType: "converges_on" }),
  ] },
  research: {
    rows: [{
      id: "time-axis", kind: "relation", statement: "ציר הזמן של 1820", value: 1820,
      terms: ["1820", "עת"], relates: ["358"], source_ref: "fn_all_methods", privacy_scope: "public_candidate",
      engine_verified: true, engine_detail: { verification_state: "match" },
      meta: { ext: { presentation: { variants: { he: { title: "1820 — עת, היום והמשיח בימינו" } } } } },
    }],
    findings: [],
  },
  topics: { rows: [{ id: "topic-tenth", slug: "tevet-asiri-hitgalut", title: "עשרה בטבת — יום התגלות המשיח", status: "approved", meter_score: 90 }], findings: [] },
  sources: [
    { type: "verse", ref: "דברים 27:18", label: "דברים 27:18 — ארור משגה עור בדרך" },
    { type: "verse", ref: "תהלים 96:12", label: "תהלים 96:12 — יעלז שדי וכל אשר בו" },
  ],
};
const p1820 = buildWorldContextualProminence(golden1820, {
  access: { boundary: "current_session_rls" },
  crossMethodStrength: {
    signal: "CORE_AXIS_CANDIDATE",
    phrase_count: 109,
    independent_phrase_count: 106,
    dependent_expression_phrase_count: 3,
    p1_hits: 5,
    independent_p1_method_count: 2,
    methods: ["רגיל", "קדמי"],
    dependent_methods: ["רגיל+משולש"],
    dependent_phrase_count: 39,
  },
}, { limit: 7 });
assert.ok(p1820.items.length >= 4 && p1820.items.length <= 7, "1820 bounded attention bundle stays within 4–7 when material exists");
assert.equal(p1820.items.filter((item) => item.explainWhy.humanCuration.tier === "gold").length, 2, "both relevant 1820 Gold signatures remain discoverable");
assert.ok(p1820.items.some((item) => item.familyKey === "verse-source"), "1820 must gain a source/verse family instead of seven near-duplicate gematria rows");
assert.equal(p1820.contextSignals.crossMethodStrength.signal, "CORE_AXIS_CANDIDATE");
assert.equal(p1820.contextSignals.crossMethodStrength.phraseCount, 109, "raw expression identity count remains backward-compatible");
assert.equal(p1820.contextSignals.crossMethodStrength.independentPhraseCount, 106, "Research Strength uses dependency-normalized expression evidence");
assert.equal(p1820.contextSignals.crossMethodStrength.dependentExpressionPhraseCount, 3, "dependent permutations are exposed rather than hidden");
assert.equal(p1820.contextSignals.crossMethodStrength.p1Hits, 5, "raw P1 rows remain inspectable");
assert.equal(p1820.contextSignals.crossMethodStrength.independentP1MethodCount, 2, "CROSS_METHOD strength uses independent P1 methods");
assert.equal(p1820.contextSignals.accessBoundary, "governed_readers_current_session_rls_before_composition");
assert.equal(Object.hasOwn(p1820, "score"), false, "no universal score may be emitted");

const golden358 = {
  identity: { nodeId: "358-node", type: "number", label: "358" },
  graph: { relations: [
    graphRelation({ anchorNodeId: "358-node", id: "mashiach", label: "משיח", tier: "silver", relationType: "equals" }),
    graphRelation({ anchorNodeId: "358-node", id: "nachash", label: "נחש", relationType: "equals" }),
  ] },
  research: {
    rows: [{
      id: "verse-358-held", kind: "observation", statement: "פסוק 358 — procedure held", value: 358,
      terms: ["358"], source_ref: "posts:976", privacy_scope: "public_candidate", engine_verified: false,
      engine_detail: { status: "NOT_REPRODUCED_UNDER_CURRENT_CONVENTION" },
    }, {
      id: "time-bridge", kind: "relation", statement: "בימינו = 358", terms: ["358", "בימינו"],
      source_ref: "verified gematria_words", privacy_scope: "public_candidate", engine_verified: true,
    }],
    findings: [],
  },
  topics: { rows: [{ id: "bereshit", slug: "bereshit", title: "בראשית — החללית לירח", status: "approved", occurred_at: "2019-02-21" }], findings: [] },
  sources: [],
};
const p358 = buildWorldContextualProminence(golden358, {}, { limit: 6 });
assert.equal(p358.items[0].id, "research:verse-358-held", "decision-changing negative/control may outrank positive-looking Silver material");
assert.ok(p358.items.some((item) => item.label === "משיח" && item.explainWhy.humanCuration.tier === "silver"), "Silver stays discoverable but is not treated as truth or forced #1");
assert.equal(p358.items[0].explainWhy.uncertainty.state, "negative_or_open");

const golden321 = {
  identity: { nodeId: "321-node", type: "number", label: "321" },
  graph: { relations: [
    graphRelation({ anchorNodeId: "321-node", id: "elohim", label: "אלהים", type: "word", relationType: "is_kadmi_of" }),
    graphRelation({ anchorNodeId: "321-node", id: "inner-knowing", label: "ידיעה מבפנים", type: "word", relationType: "equals_word" }),
    graphRelation({ anchorNodeId: "321-node", id: "123", label: "123", type: "number", relationType: "reverse_of" }),
    graphRelation({ anchorNodeId: "321-node", id: "3210", label: "3210", type: "number", relationType: "scale_x10" }),
  ] },
  research: {
    rows: [{ id: "321-dossier", kind: "relation", statement: "321 dossier", value: 321, terms: ["321"], privacy_scope: "public_candidate", status: "approved" }],
    findings: [],
  },
  topics: { rows: [], findings: [] },
  sources: [],
};
const p321 = buildWorldContextualProminence(golden321, {}, { limit: 7 });
assert.equal(p321.items.length, 5, "attention budget is not a quota: 321 must not receive filler merely to reach seven");
assert.equal(p321.items.some((item) => item.explainWhy.humanCuration.tier), false, "321 works without Gold/Silver dependency");
assert.equal(buildWorldContextualProminence(golden321, {}, { limit: 2 }).items.length, 4, "bounded attention target stays at least four when enough real material exists");

// Verification truth boundary: legacy engine_verified is inspectable but may not outrank an explicit match.
const verificationBoundary = {
  identity: { nodeId: "v", type: "number", label: "1820" },
  graph: { relations: [] }, topics: { rows: [], findings: [] }, sources: [],
  research: { rows: [
    { id: "a-legacy", statement: "legacy boolean only", value: 1820, privacy_scope: "public_candidate", engine_verified: true, engine_detail: {} },
    { id: "z-match", statement: "explicit match", value: 1820, privacy_scope: "public_candidate", engine_verified: false, engine_detail: { verification_state: "match" } },
  ], findings: [] },
};
const pVerification = buildWorldContextualProminence(verificationBoundary, {}, { limit: 4 });
assert.equal(pVerification.items[0].id, "research:z-match", "explicit verification state must outrank legacy engine_verified compatibility boolean");
assert.equal(pVerification.items.find((item) => item.id === "research:a-legacy").explainWhy.signalOnly.legacyEngineVerified, true);
assert.equal(pVerification.items.find((item) => item.id === "research:a-legacy").explainWhy.researchStrengthSignals.includes("engine_match"), false);

// Dependency grouping includes the root row itself, not only siblings that point at the same parent.
const dependencyData = {
  identity: { nodeId: "x", type: "number", label: "1820" }, graph: { relations: [] }, topics: { rows: [], findings: [] }, sources: [],
  research: { rows: [
    { id: "parent-1", statement: "Parent dossier", value: 1820, privacy_scope: "public_candidate", engine_detail: { verification_state: "not_tested" } },
    { id: "child-a", parent_id: "parent-1", statement: "A", value: 1820, privacy_scope: "public_candidate", engine_detail: { verification_state: "match" } },
    { id: "child-b", parent_id: "parent-1", statement: "B", value: 1820, privacy_scope: "public_candidate", engine_detail: { verification_state: "not_tested" } },
  ], findings: [] },
};
const dependencyProjection = buildWorldContextualProminence(dependencyData, {
  researchSupplements: [
    { id: "parent-1", parent_id: null },
    { id: "child-a", parent_id: "parent-1" },
    { id: "child-b", parent_id: "parent-1" },
  ],
}, { limit: 7 });
assert.equal(dependencyProjection.items.length, 3, "parent + descendants stay separately inspectable rows, never collapsed into one representative");
assert.equal(dependencyProjection.items[0].id, "research:child-a", "best-supported member (own explicit match) leads the dependency group");
const dependencyById = new Map(dependencyProjection.items.map((item) => [item.id, item]));
assert.ok(dependencyById.has("research:parent-1") && dependencyById.has("research:child-a") && dependencyById.has("research:child-b"), "every explicit dependency member id remains its own inspectable row");
for (const id of ["research:parent-1", "research:child-a", "research:child-b"]) {
  assert.equal(dependencyById.get(id).explainWhy.dependency.memberCount, 3, `${id} reports the full dependency group size, not just itself`);
  assert.ok(dependencyById.get(id).explainWhy.researchStrengthSignals.includes("dependency_grouped_before_rank"));
}
assert.ok(dependencyById.get("research:child-a").explainWhy.researchStrengthSignals.includes("engine_match"), "child-a keeps its own explicit match lineage");
assert.equal(dependencyById.get("research:child-b").explainWhy.researchStrengthSignals.includes("engine_match"), false, "child-b's own not_tested state is not borrowed from a sibling's match");
assert.equal(dependencyById.get("research:parent-1").explainWhy.researchStrengthSignals.includes("engine_match"), false, "parent's own not_tested state is not borrowed from a descendant's match");

// Same convergence projected through Graph + Topic is one artifact group; richer Topic signals merge into the direct graph representative.
const convergenceDedup = {
  identity: { nodeId: "1820-node", type: "number", label: "1820" },
  graph: { relations: [graphRelation({ anchorNodeId: "1820-node", id: "conv", label: "עטרת תפארתכם", type: "convergence", relationType: "contains" })] },
  research: { rows: [], findings: [] },
  topics: {
    rows: [{ id: "card-1", slug: "ateret", title: "עטרת תפארתכם", subtitle: "פרטי התכנסות", status: "approved", meter_score: 95, quality: 9 }],
    findings: [{ identity: { sourceIdentity: { owner: "topic_cards", id: "card-1" }, entityRef: "node:conv-node" }, source: { sourceRef: "topic_cards:card-1" }, evidence: { refs: ["topic_cards:card-1", "nodes:conv-node"] }, verification: { verification_state: null } }],
  },
  sources: [],
};
const pConvergenceDedup = buildWorldContextualProminence(convergenceDedup, {}, { limit: 7 });
assert.equal(pConvergenceDedup.items.length, 1, "same convergence identity must not inflate rank through graph+topic representations");
assert.equal(pConvergenceDedup.items[0].kind, "graph-relation", "direct typed relation remains the representative");
assert.equal(pConvergenceDedup.items[0].summary, "פרטי התכנסות", "richer topic presentation is merged without duplicating identity");
assert.equal(pConvergenceDedup.items[0].explainWhy.signalOnly.meter, 95, "source-native meter can survive as a late same-family signal without becoming Truth");

// Same-family source-native signals are late tie-breakers, not cross-family universal weights.
const topicSignalTie = {
  identity: { nodeId: "t", type: "number", label: "358" }, graph: { relations: [] }, research: { rows: [], findings: [] }, sources: [],
  topics: { rows: [
    { id: "low", title: "נמוך", status: "approved", meter_score: 50, quality: 5 },
    { id: "high", title: "גבוה", status: "approved", meter_score: 90, quality: 5 },
  ], findings: [] },
};
const pTopicSignals = buildWorldContextualProminence(topicSignalTie, {}, { limit: 4 });
assert.equal(pTopicSignals.items[0].label, "גבוה", "within the same convergence family an existing meter may break a presentation tie");

// Event access is resolved before composition by the current-session governed reader/RLS.
// A public reader simply does not return the private research row; the composer neither invents nor leaks it.
const eventData = {
  identity: { nodeId: "event-node", type: "event", label: "חיסול נסראללה" },
  graph: { relations: [{
    id: "post-edge",
    projection: { relations: [{
      fromNodeId: "event-node", toNodeId: "post-node", relationType: "documents",
      from: { id: "event-node", type: "event", label: "חיסול נסראללה", curation: {}, signal: {} },
      to: { id: "post-node", type: "post", label: "פוסט המקור", curation: {}, signal: {} },
    }] },
  }] },
  research: { rows: [], findings: [] }, topics: { rows: [], findings: [] }, sources: [],
};
const publicEventInputs = {
  access: { boundary: "current_session_rls", eventContext: true },
  eventContext: {
    nodeId: "event-node",
    occurredAt: "2024-09-29T06:29:04+00:00",
    post: { id: 92, wp_id: 34200, date: "2024-09-29T06:29:04+00:00" },
    researchRows: [],
  },
};
const eventPublic = buildWorldContextualProminence(eventData, publicEventInputs, { limit: 6, timeAware: true });
assert.equal(eventPublic.items.some((item) => item.kind === "research"), false);
assert.equal(eventPublic.items.some((item) => item.kind === "temporal-control"), false, "composer must not manufacture a conflict from evidence the authorized reader did not return");
assert.equal(eventPublic.items.length, 1, "public Event stays sparse rather than filling with inaccessible material");

const authorizedEventInputs = {
  access: { boundary: "current_session_rls", eventContext: true },
  eventContext: {
    ...publicEventInputs.eventContext,
    researchRows: [{
      id: "event-triple", kind: "relation", statement: "שם/יום/שעה", value: 1820,
      terms: ["358", "18:20"], source_ref: "posts:92#event:2024-09-27:חיסול-נסראללה",
      privacy_scope: "private", engine_verified: true,
    }],
  },
};
const eventAuthorized = buildWorldContextualProminence(eventData, authorizedEventInputs, { limit: 6, timeAware: true });
assert.ok(eventAuthorized.items.some((item) => item.id === "research:event-triple"), "authorized reader output may participate without copying or changing its access state");
assert.ok(eventAuthorized.items.some((item) => item.kind === "temporal-control"), "authorized Event projection keeps event time vs research provenance date explicit rather than silently normalizing");

// The live-input adapter is bounded and read-only, consumes existing tables/views under current-session RLS,
// and never reconstructs privacy_scope policy or uses a privileged-key bypass.
// public.cross_method_strength is granted to service_role only (migration 20260919204530), so a browser
// query can only ever return 42501 (~1,100 failing requests/day in the Supabase edge logs, SBR-03). The
// adapter must therefore report the access-filtered state WITHOUT issuing that request; the result
// shape consumers already handle on denial stays identical.
assert.match(prominenceInputs, /cross_method_strength_access_filtered/, "the access-filtered reason consumers receive must stay");
assert.equal(/\.from\(\s*["'`]cross_method_strength["'`]/.test(prominenceInputs), false, "adapter must not query service_role-only cross_method_strength from the browser");
// The independence-normalised columns are still part of the contract: the composer that consumes a row
// (when a governed server-side projection supplies one) reads exactly these fields.
assert.match(prominenceHelper, /independent_phrase_count/);
assert.match(prominenceHelper, /dependent_expression_phrase_count/);
assert.match(prominenceHelper, /independent_p1_method_count/);
assert.match(prominenceInputs, /parent_id,evidence,owner_person_id,meta/);
assert.match(prominenceInputs, /post_wp_id/);
assert.match(prominenceInputs, /posts:\$\{post\.id\}/);
assert.match(prominenceInputs, /current_session_rls/);
assert.equal(/\.insert\(|\.update\(|\.delete\(|\.upsert\(/.test(prominenceInputs), false, "prominence input reader must remain read-only");
assert.equal(/create table|create view|create function/i.test(prominenceInputs), false, "no new ranking store/view/function may be created");
assert.equal(/SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY/.test(prominenceInputs), false, "reader must not carry a privileged service-role credential");
assert.equal(/\.eq\(["']privacy_scope["']/.test(prominenceInputs), false, "projection must not duplicate source-owned privacy policy");

// No browser module may query the service_role-only view, directly or through the REST path.
{
  const offenders = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(?:js|jsx|mjs|ts|tsx)$/.test(entry.name) && /\.from\(\s*["'`]cross_method_strength["'`]|rest\/v1\/cross_method_strength/.test(fs.readFileSync(full, "utf8"))) offenders.push(full);
    }
  };
  walk(path.join(root, "src"));
  assert.deepEqual(offenders, [], "no src/ module may request service_role-only cross_method_strength (permission denied for view)");
}

// Behavioural pin: for a number identity the adapter returns the same access-filtered result it used to
// return after the 42501 denial, but makes NO request to cross_method_strength (the recorder proves it
// sees requests: the supplements read is observed, the view is not).
{
  const { fetchWorldProminenceInputs } = await import("../src/lib/research/worldProminenceInputs.js");
  const { supabase } = await import("../src/lib/supabase.js");
  const realFrom = supabase.from;
  const requested = [];
  const builder = (table) => {
    const result = table === "research_objects"
      ? { data: [{ id: "r1", parent_id: null, evidence: null, owner_person_id: null, meta: {} }], error: null }
      : table === "cross_method_strength"
        ? { data: null, error: { code: "42501", message: "permission denied for view cross_method_strength" } }
        : { data: null, error: null };
    const chain = new Proxy({}, { get: (_target, prop) => (prop === "then" ? (resolve, reject) => Promise.resolve(result).then(resolve, reject) : () => chain) });
    return chain;
  };
  supabase.from = (table) => { requested.push(table); return builder(table); };
  try {
    const run = async (data) => { requested.length = 0; const out = await fetchWorldProminenceInputs(data); return { out, tables: [...requested] }; };
    const deniedShape = (out, supplements) => {
      assert.equal(out.crossMethodStrength, null);
      assert.deepEqual(out.access, { boundary: "current_session_rls", researchSupplements: true, crossMethodStrength: false, eventContext: true });
      assert.deepEqual(out.missing, ["cross_method_strength_access_filtered"]);
      assert.equal(out.eventContext, null);
      assert.equal(out.researchSupplements.length, supplements);
    };

    const withRows = await run({ identity: { type: "number", label: "1820" }, research: { rows: [{ id: "r1" }] } });
    assert.deepEqual(withRows.tables, ["research_objects"], "number identity reads supplements but never the service_role-only view");
    deniedShape(withRows.out, 1);

    const noRows = await run({ identity: { type: "number", label: "1820" } });
    assert.deepEqual(noRows.tables, [], "number identity without research rows issues no request at all");
    deniedShape(noRows.out, 0);

    // Unchanged branches: non-number identity, non-integer number label and missing identity never reported "filtered".
    for (const data of [{ identity: { type: "topic", label: "x" } }, { identity: { type: "number", label: "abc" } }]) {
      const other = await run(data);
      assert.equal(other.tables.includes("cross_method_strength"), false);
      assert.equal(other.out.crossMethodStrength, null);
      assert.equal(other.out.access.crossMethodStrength, true);
      assert.deepEqual(other.out.missing, []);
    }
    const none = await run({});
    assert.deepEqual(none.tables, []);
    assert.equal(none.out.access.crossMethodStrength, true);
    assert.equal("missing" in none.out, false);
  } finally {
    supabase.from = realFrom;
  }
}

const helper = read("src/lib/research/world2029Presentation.js");
assert.match(helper, /does NOT rank truth/i);
assert.equal(/confidence\s*=/.test(helper), false);
assert.equal(helper.includes("universalScore"), false);
assert.match(helper, /buildWorldContextualProminence/);
assert.equal(prominenceHelper.includes("universalScore"), false);
assert.equal(prominenceHelper.includes("Gold=100"), false);
assert.equal(/score\s*:/.test(prominenceHelper), false, "contextual prominence helper must not emit/maintain a numeric rank score");
assert.equal(prominenceHelper.includes("PUBLIC_RESEARCH_ACCESS"), false, "composer must consume authorized reader output rather than invent a second access vocabulary");
assert.match(prominenceHelper, /engine_detail\.verification_state is verification authority/);
assert.match(prominenceHelper, /identity-aware merge.*then[\s\S]*?exact-identity dedup/);



// Number 2029 Living World reconciliation.
// NumberCore remains the calculation/method-switching home. The lower renderer consumes the same
// contextual prominence and projects discovery/explanation without forking another calculator.
assert.match(number2029Page, /buildWorldContextualProminence/);
assert.match(number2029Page, /NumberLivingWorld2029/);
assert.match(numberLivingWorld, /חוזק מחקרי/);
assert.match(numberLivingWorld, /אוצרות אנושית/);
assert.match(numberLivingWorld, /פעילות/);
assert.match(numberLivingWorld, /העולמות החיים/);
assert.match(numberLivingWorld, /פתח את העולם המלא/);
assert.equal(numberLivingWorld.includes('id="number-methods"'), false, "Living Number must not duplicate the locked Core method switcher");
assert.equal(numberLivingWorld.includes("fetchNumberMethodProfile"), false, "Living Number must consume calculated context rather than create a second method calculator");
assert.equal(numberLivingWorld.includes("onMethodSelect"), false, "method selection remains owned by NumberCore");
assert.equal(number2029Page.includes("METHOD LENS"), false, "legacy lower Method Lens duplication must stay retired");
assert.equal(number2029Page.includes("LIVE EXPRESSIONS"), false, "legacy lower calculator-era expression duplication must stay retired");

// Preserve the exact canonical verse body through the same World projection that renders
// "העיקר סביב..." (836 is a real five-verse number-journey fixture).
const verse836 = [
  ["במדבר 33:11", "ויסעו מיםסוף ויחנו במדברסין"],
  ["ירמיהו 29:30", "ויהי דבר יהוה אל ירמיהו לאמר"],
  ["ירמיהו 32:26", "ויהי דבר יהוה אל ירמיהו לאמר"],
  ["ירמיהו 33:23", "ויהי דבר יהוה אל ירמיהו לאמר"],
  ["ירמיהו 35:12", "ויהי דבר יהוה אל ירמיהו לאמר"],
];
const verse836Projection = buildWorldContextualProminence({
  identity: { nodeId: "836", type: "number", label: "836" },
  graph: { relations: [] }, research: { rows: [], findings: [] }, topics: { rows: [], findings: [] },
  sources: verse836.map(([ref, text]) => ({ type: "verse", ref, text, label: `${ref} — ${text}`, value: 836 })),
}, {}, { limit: 7 });
assert.equal(verse836Projection.items.length, 5, "836 must retain all five canonical verse sources");
for (const [ref, text] of verse836) {
  const verseCard = verse836Projection.items.find((item) => item.sourceRef === ref);
  assert.equal(verseCard?.summary, text, `World must show the full verse body for ${ref}`);
}
const worldEvidence = read("src/components/research/WorldEvidence2029.jsx");
assert.match(worldEvidence, /<RegularEvidence text=\{v\.text\} recorded=\{v\.value\} verse=\{\{ ref:v\.ref \}\}/,
  "World must pass the full verse, stored value and precise reference to the reader");
assert.match(worldEvidence, /<CanonicalVerseCards2029 compact rows=\{\[\{ \.\.\.verse, text, value/,
  "World must display the preserved verse through the canonical cards");

console.log("2029 native World surface acceptance: PASS");


// Hebrew-first admin presentation gate: internal English identifiers may remain in values/code,
// but the visible research/admin copy must not regress to the old technical labels.
assert.doesNotMatch(worldAllResearchComponent, />private · גלוי לך</);
assert.doesNotMatch(worldAllResearchComponent, />Research Objects</);
assert.doesNotMatch(worldAllResearchComponent, /source_ref…/);
assert.doesNotMatch(world, />WORLD RESEARCH CONTROL</);
assert.doesNotMatch(world, />RESEARCH INBOX</);
assert.doesNotMatch(world, /Processing state עדיין לא מחובר/);
assert.doesNotMatch(world, /Publication state עדיין לא מחובר/);
