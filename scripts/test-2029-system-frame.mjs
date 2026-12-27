import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildExactReturnPatch, researchReturnTargets, mergeResearchContext, normalizeResearchContext } from "../src/lib/research/researchContext.js";
import { resolveContextActions, resolveContextTools } from "../src/lib/research/contextualCapabilities.js";
import { isRazielNextAction } from "../src/lib/research/razielActionContract.js";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const compat = read("src/components/experience2029/Sod2029Shell.jsx");
const frame = read("src/components/experience2029/SystemFrame2029.jsx") + "\n" + read("src/components/experience2029/WorkspaceProjection2029.jsx") // the personal workspace panel moved to its own lazy module (shell budget, 16.11.2026)
  + "\n" + read("src/components/experience2029/ContextualPanels2029.jsx")
  + "\n" + read("src/components/experience2029/SurfaceContextRail2029.jsx")
  + "\n" + read("src/components/experience2029/RazielPanel2029.jsx")
  + "\n" + read("src/components/experience2029/InspectProjection2029.jsx"); // on-demand conversation and inspect projections retain the same assertions
const css = read("src/components/experience2029/systemFrame2029.css");
const baseCss = read("src/components/experience2029/sod2029.css");
const shellHtml = read("2029.html");
const tokens = read("src/lib/designTokens.js");
const app = read("src/App2029.jsx");
const home = read("src/pages/Home2029Page.jsx");
const homeFrame = read("src/components/experience2029/HomeFrame2029.jsx");
const feedHook = read("src/components/experience2029/useSystemFeed2029.js");

// One implementation owner: old import path is a compatibility export, not a second frame.
assert.match(compat, /single active 2029 frame implementation/i);
assert.match(compat, /SystemFrame2029\.jsx/);
assert.equal(compat.includes("useState("), false, "compatibility shell must not own frame state");
assert.equal(compat.includes("<aside"), false, "compatibility shell must not render a competing frame");

// G3-A isolation remains intact: prose may name retired prototypes, but the native
// frame may not import or render those presentation owners/assets.
// Match the Legacy component filename, not the native lib/userCenter/*2029
// adapter directory. Keep both extensionless and explicit component imports denied.
const legacyUserCenterImport = /from\s+["'][^"']*\/UserCenter[^/"']*["']/i;
assert.equal(legacyUserCenterImport.test('import UserCenter from "../UserCenter.jsx"'), true);
assert.equal(legacyUserCenterImport.test('import UserCenter from "../UserCenter"'), true);
assert.equal(legacyUserCenterImport.test('import { followTopics } from "../../lib/userCenter/followCenter2029.js"'), false);
const forbiddenImportPatterns = [
  /from\s+["\'][^"\']*\/NumberDrawer\.jsx["\']/i,
  /from\s+["\'][^"\']*\/numberDrawer\.js["\']/i,
  /from\s+["'][^"']*BottomBar/i,
  /from\s+["'][^"']*siteUpdates/i,
  /from\s+["'][^"']*AskRaziel/i,
  legacyUserCenterImport,
  /from\s+["'][^"']*SpaceBackground/i,
  /<AskRaziel\b/,
  /<UserCenter\b/,
  /<NumberDrawer\b/,
  /\/logo\.png/,
  /royal-bg\.jpg/,
];
for (const forbidden of forbiddenImportPatterns) {
  assert.equal(forbidden.test(frame), false, `native System Frame must not inherit legacy presentation: ${forbidden}`);
}

// Frame semantics: one transient coordinator, one Research Context, multiple projections.
assert.match(frame, /const \[transient, setTransient\] = useState\(null\)/);
assert.match(frame, /openCommand/);
assert.match(frame, /openAction/);
assert.match(frame, /openCapability/);
assert.match(frame, /openInspect/);
assert.match(frame, /openAttention/);
assert.match(frame, /openTools/);
assert.match(frame, /openRaziel/);
assert.match(frame, /openWorkspace/);
assert.match(frame, /closeTransient/);
assert.match(frame, /returnExact/);
assert.match(frame, /useResearch\(\)/);
assert.match(frame, /FrameState/);
assert.match(frame, /ThemePresetControl2029/);
assert.match(frame, /setThemePreset/);
assert.match(frame, /data-frame-theme-preset/);
assert.match(frame, /יום/);
assert.match(frame, /קלף/);
assert.match(frame, /לילה/);
assert.doesNotMatch(frame, /GematriaReveal2029/);
assert.match(frame, /surface !== "control"[\s\S]*Boolean\(activeTarget \|\| pageContext\?\.subject\)/, "current-document context should project the independent rail without reviving a previous document");
assert.match(frame, /surfaceContextForRoute2029\(context/);
assert.doesNotMatch(frame, /<CompanionPanel2029/);

// Experience Context is resolved once at the native System Frame seam and exposed
// through the same shell context to all native 2029 surfaces.
assert.match(frame, /resolveExperienceContext/);
assert.match(frame, /const experience = useMemo/);
assert.match(frame, /experience,/);
assert.match(frame, /data-experience-context=\{experience\.version\}/);
assert.match(frame, /data-frame-experience-surface=\{experience\.surface\}/);
assert.match(frame, /data-frame-experience-question=\{experience\.experience\.question\}/);
assert.match(frame, /data-frame-experience-spatial=\{experience\.spatial\.effectiveLevel\}/);
assert.match(frame, /prefers-reduced-motion: reduce/);
assert.match(frame, /experience\.motion\.timing\.duration/);


// Exact return is semantic restoration, not merely URL/back navigation. The existing
// Research Context owner now carries a bounded return snapshot and the Frame consumes it.
const exact = normalizeResearchContext({
  subject: { id: "1237", type: "number", label: "1237", href: "/world" },
  selection: { entityId: "1237", entityType: "number" },
  lens: "world",
  dimensions: { mode: "overview" },
  journey: { id: "journey-now", kind: "research", position: 9, findingId: "finding-now" },
  returnTo: {
    href: "/books/source-a?chapter=2#verse-4",
    label: "מקור א",
    subject: { id: "source-a", type: "book", label: "מקור א", href: "/books/source-a" },
    selection: { entityId: "verse-4", entityType: "source", locator: "chapter:2:verse:4", versionRef: "v3" },
    lens: "reading",
    dimensions: { chapter: 2, layer: "source" },
    journey: { id: "journey-a", kind: "source-path", position: 4, findingId: "finding-a" },
  },
});
assert.equal(exact.returnTo.href, "/books/source-a?chapter=2#verse-4");
assert.equal(exact.returnTo.subject.id, "source-a");
assert.equal(exact.returnTo.selection.entityId, "verse-4");
assert.equal(exact.returnTo.selection.locator, "chapter:2:verse:4");
assert.equal(exact.returnTo.lens, "reading");
assert.equal(exact.returnTo.dimensions.chapter, 2);
assert.equal(exact.returnTo.dimensions.layer, "source");
assert.equal(exact.returnTo.journey.id, "journey-a");
assert.equal(exact.returnTo.journey.position, 4);

const restored = mergeResearchContext(exact, {
  subject: exact.returnTo.subject,
  selection: exact.returnTo.selection,
  lens: exact.returnTo.lens,
  dimensions: exact.returnTo.dimensions,
  journey: exact.returnTo.journey,
  returnTo: null,
});
assert.deepEqual(restored.dimensions, { chapter: 2, layer: "source" }, "exact return must replace destination dimensions rather than leak-merge them");
assert.equal(restored.dimensions.mode, undefined);
assert.equal(restored.subject.id, "source-a");
assert.equal(restored.selection.locator, "chapter:2:verse:4");
assert.equal(restored.lens, "reading");
assert.equal(restored.journey.position, 4);
assert.equal(restored.returnTo, null);
// Run the actual updater against live state. Verify both the exact patch and the optional previous hop.
const reconcile = frame.match(/research\.updateResearchContext\?\.\(current => \{[\s\S]*?const patch = buildExactReturnPatch\(current, target\);[\s\S]*?return patch;\s*\}\);/)?.[0];
assert.ok(reconcile, "Frame must reconcile against the live runtime context");
const applyFrame = new Function("research", "target", "via", "buildExactReturnPatch", "researchReturnTargets", reconcile);
const previous = { href: "/number/358", label: "משיח" };
for (const via of [null, { href: "/unexpected", previous }, { href: exact.returnTo.href, previous },
    { href: exact.returnTo.href, previous: { href: "//external.invalid" } }]) {
  let actual;
  const research = { updateResearchContext(update) { actual = update(exact); } };
  applyFrame(research, exact.returnTo, via, (live, target) => {
    assert.equal(live, exact);
    assert.equal(target, exact.returnTo);
    return buildExactReturnPatch(live, target);
  }, researchReturnTargets);
  assert.deepEqual(actual, { ...buildExactReturnPatch(exact, exact.returnTo),
    returnTo: via?.href === exact.returnTo.href && via.previous === previous ? previous : null });
}

// Quick Inspect and Selection Intelligence stay temporary context projections. The native NumberDrawer2029 may be mounted as a 2029 projection, but the Legacy NumberDrawer/numberDrawer owners remain forbidden above.
assert.match(frame, /בחירה זמנית/);
assert.match(frame, /selectionchange/);
assert.match(frame, /בחירה זמנית אינה הופכת חיבור לעובדה/);
assert.match(frame, /מספר \/ ביטוי · בדיקה מהירה/);
assert.match(frame, /למעקב בדף המספר/);

// Cross-cutting actions consume canonical capability seams where they already exist.
assert.match(frame, /makeEntity/);
assert.match(frame, /ShareActions/);
assert.equal(frame.includes("shareOrCopy"), false, "2029 Frame must not bypass canonical ShareActions telemetry/URL semantics");
assert.match(frame, /channels=\{\["native", "copy"\]\}/);
assert.match(frame, /force/);

// Main navigation and opened updates remain ordinary World entries. The two
// approved user-invoked contextual actions explicitly mark their continuation.
// Only two predicates compare a path without opening a new destination.
const comparisons = ['path === "/world" && params.has("tree")', 'item.to==="/world" ? {...item,to:"/world?focus=context"} : item'];
const worldRoutes = comparisons.reduce((source, predicate) => {
  assert.ok(source.includes(predicate), predicate);
  return source.replace(predicate, "");
}, frame);
const worldLiteralCount = [...worldRoutes.matchAll(/"\/world"/g)].length;
// 4 here; the Now publications window ends at the Community, the owner of its updates (asserted next to AttentionProjection).
assert.equal(worldLiteralCount, 4, "World destinations stay limited to navigation, opened updates and explicit contextual actions");
assert.match(frame, /target && action\.href === "\/world" \? "\/world\?focus=context" : action\.href/);
assert.match(frame, /go\(finding\.href === "\/world" \? "\/world\?focus=context" : finding\.href, \{ preserve: false, state: \{ sodResearchIntent: "continue" \} \}\)/);
assert.match(read("src/components/experience2029/NowPublications2029.jsx"), /function AttentionProjection[\s\S]*<NowPublications2029 feed=\{feed\} onOpen=\{onOpen\}/);
assert.match(fs.readFileSync(path.resolve("src/components/experience2029/NowPublications2029.jsx"), "utf8"), /onOpen\?\.\("\/community"\)/);

// Raziel route-action consumer is fail-closed and presentation-only.
const validRazielRoute = {
  action: "raziel_route",
  contract_version: 1,
  route_action: "connect",
  label: "לחבר",
  task_mode: "discover_connections",
  preferred_home: "world",
  synthesis: { state: "composed", message_authority: "bundle.synthesis", local_message: null },
  guards: {
    semantic_action_only: true,
    no_navigation_execution: true,
    no_tool_execution: true,
    no_local_message_generation: true,
  },
};
assert.equal(isRazielNextAction(validRazielRoute), true);
assert.equal(isRazielNextAction({ ...validRazielRoute, route_action: "invented" }), false);
assert.equal(isRazielNextAction({ ...validRazielRoute, synthesis: { ...validRazielRoute.synthesis, local_message: "forbidden" } }), false);
assert.match(frame, /isRazielNextAction/);
assert.match(frame, /payload\?\.razielRouteAction/);
assert.match(frame, /razielRouteAction=\{transient\?\.payload\?\.razielRouteAction \|\| null\}/);
assert.match(frame, /data-raziel-route-action/);
assert.match(frame, /data-raziel-route-home/);
assert.match(frame, /routeActionValid \? <button/);
assert.match(frame, /type="button"\s*\n\s*disabled\s*\n\s*data-raziel-route-action/);

// Raziel is one compact presence with domain-semantic tokens, not truth/status color.
assert.match(tokens, /RAZIEL_PRESENCE/);
assert.match(tokens, /presence\/brand meaning only/i);
assert.match(frame, /RAZIEL_PRESENCE/);
assert.match(css, /sod29-raziel-orb/);
assert.match(css, /sod29-raziel-breathe/);
assert.match(css, /GLOBAL_CONTEXT_RAIL_CONTENT_MAP_AND_DUAL_RAIL_DESIGN_V1/);
assert.match(css, /backdrop-filter:blur\(26px\) saturate\(132%\)/);
assert.match(css, /button\.sod29-surface-progress-point/);
assert.match(css, /PINNED_DUAL_RAIL_VIEWPORT_V1/);
assert.match(css, /--s29-global-rail-width:264px/);
assert.match(css, /--s29-context-rail-width:286px/);
assert.match(css, /position:fixed/);
assert.equal(css.includes("#b94c4c"), false, "status/error styling must not introduce a local semantic color owner");

// Design V2 typography must be real at runtime, not token-only.
// the frame's Hebrew face carries its spaces, digits and punctuation (16.11.2026, docs/reviews/old-post-article-first-20261116/fonts/rubik-faces.py)
assert.match(shellHtml, /font-family:'Rubik';\s*src:url\('\/fonts\/Rubik-Hebrew-Common\.woff2'\)/);
assert.match(shellHtml, /<link rel="preload" href="\/fonts\/Rubik-Hebrew-Common\.woff2" as="font" type="font\/woff2" crossorigin \/>/);
assert.match(shellHtml, /font-family:'Rubik';\s*src:url\('\/fonts\/Rubik-Latin\.woff2'\)/);
assert.equal(fs.existsSync(path.join(root, "public/fonts/Rubik-Hebrew-Common.woff2")), true);
assert.equal(fs.existsSync(path.join(root, "public/fonts/Rubik-Latin.woff2")), true);
// the body face is served as WOFF2 with its TTF as the second source (16.11.2026), both kept
assert.match(shellHtml, /@font-face\s*\{\s*font-family:'Noto Sans Hebrew';\s*src:url\('\/fonts\/NotoSansHebrew-Regular\.woff2'\) format\('woff2'\),url\('\/fonts\/NotoSansHebrew-Regular\.ttf'\)/);
assert.match(shellHtml, /@font-face\s*\{\s*font-family:'Noto Sans Hebrew';\s*src:url\('\/fonts\/NotoSansHebrew-Bold\.woff2'\) format\('woff2'\),url\('\/fonts\/NotoSansHebrew-Bold\.ttf'\)/);
assert.equal(fs.existsSync(path.join(root, "public/fonts/NotoSansHebrew-Regular.woff2")), true);
assert.equal(fs.existsSync(path.join(root, "public/fonts/NotoSansHebrew-Bold.woff2")), true);
assert.equal(fs.existsSync(path.join(root, "public/fonts/NotoSansHebrew-Regular.ttf")), true);
assert.equal(fs.existsSync(path.join(root, "public/fonts/NotoSansHebrew-Bold.ttf")), true);
assert.match(shellHtml, /IBM\+Plex\+Mono/);
assert.equal(shellHtml.includes("family=Assistant"), false, "2029 runtime must not load Legacy Assistant as its primary font family");
assert.match(baseCss, /DESIGN_V2_TYPOGRAPHY_ROOT/);
assert.match(baseCss, /font-family:var\(--s29-font-ui\)/);
assert.match(baseCss, /font-family:var\(--s29-font-body\)/);
assert.match(baseCss, /font-size:var\(--s29-type-ui\)/);
assert.match(baseCss, /font-size:var\(--s29-type-micro\)/);


// Public-language projection: global chrome must not expose laboratory/Research OS jargon.
// Heichal may keep expert language inside its own workbench surface; this assertion is SystemFrame-only.
for (const forbiddenPublicCopy of [
  "קבע כפוקוס מחקר",
  "הוסף למחקר",
  "Research Context",
  "Research OS",
  "מחקר ישיר",
  "נוכחות מחקרית",
  "adapter pending",
  "runtime pending",
]) {
  assert.equal(frame.includes(forbiddenPublicCopy), false, `System Frame public copy must not expose lab jargon: ${forbiddenPublicCopy}`);
}
for (const preferredPublicCopy of [
  "התמקד בזה",
  "＋ שמור",
  "ההקשר שלך",
  "גילוי וכלים",
  "רזיאל · איתך כאן",
  "מה רזיאל רואה עכשיו",
]) {
  assert.equal(frame.includes(preferredPublicCopy), true, `missing public-language projection: ${preferredPublicCopy}`);
}

// Adaptive Command Island is an action surface, not a fixed global-navigation bar.
assert.match(frame, /sod29-command-island/);
assert.match(frame, /role="toolbar"/);
assert.match(frame, /aria-label="מסלול המחקר והפעולות הזמינות עכשיו"/);
assert.match(frame, /<ActionProjection FrameState=\{FrameState\} elsState=\{elsFeature\} surface=\{surface\} target=\{inspectTarget\}/);
assert.match(frame, /<ToolsProjection elsState=\{elsFeature\} surface=\{surface\} target=\{inspectTarget\}/);
// ZURIEL 29.10 approved the five-entry shared launcher; Number still uses the existing capability.
// ZURIEL 19.11.2026 (preview): "שיתוף" takes the bar slot and gimatria is a direct "עוד" tile with its own lock_number state.
assert.match(frame, /onNumber=\{openGimatria\} numberLocked=\{numberLocked\}/);
assert.match(frame, /openNumber\(value != null/);
assert.equal(frame.includes("<small>בדיקה</small>"), false, "Inspect must route through contextual Action rather than a permanent island slot");
// Typed Now (approved Home bottom-bar structure): world / for-me / Raziel, each opening an existing frame surface.
const nowPublications = read("src/components/experience2029/NowPublications2029.jsx");
assert.match(frame, /const NowTabs2029 = React.lazy\(/);
assert.match(nowPublications, /function NowTabs2029\(/);
assert.match(nowPublications, /hint: "מה חדש בעולם", on: onWorld/);
assert.match(frame, /onWorld=\{openAttention\} onMe=\{openWorkspace\}/);
assert.match(frame, /className="sod29-bar-zone is-context"/);
assert.match(frame, /className="sod29-bar-zone is-actions"/);
// Typed Now uses one public World source watcher shared across the desktop
// Companion and the mobile Attention sheet; no second polling or private research read.
assert.match(feedHook, /watchWorldDiscoveryStream\(\{/);
assert.match(feedHook, /limit:\s*40, includeResearch:\s*false/);
assert.doesNotMatch(frame, /watchWorldDiscoveryStream\(\{/);
assert.match(frame, /<AttentionProjection[\s\S]{0,240}?feed=\{feed\}/);
assert.match(frame, /data-raziel-anchor="center"/);
assert.match(frame, /TRANSIENT\.CAPABILITY/);
assert.match(frame, /TRANSIENT\.ACTION/);
assert.match(frame, /capability === "number"/);
assert.match(frame, /מה שבחרת נשאר איתך כשנפתח כלי או עולם/);
assert.equal(frame.includes('{ to: "/heichal", label: "היכל"'), true, "approved Design V2 Global Chrome must expose Heichal in primary navigation");
assert.match(css, /position:fixed/);
assert.equal(frame.includes("sod29-command-surface"), false, "superseded fixed command surface must not render");

const numberTarget = { type: "number", label: "358" };
const worldActions = resolveContextActions({ surface: "world", target: numberTarget });
const bookActions = resolveContextActions({ surface: "books", target: { type: "book", label: "ספר הפליאה" } });
const elsTools = resolveContextTools({ surface: "els", target: numberTarget });
const numberTools = resolveContextTools({ surface: "number", target: numberTarget });
assert.equal(worldActions.some((action) => action.capability === "number"), true);
assert.equal(worldActions.some((action) => action.href === "/world"), true);
assert.equal(bookActions.some((action) => action.label.includes("היכל")), false, "Book context must not expose unopened Heichal");
assert.equal(elsTools[0].capability, "number", "numeric target keeps Number capability available across surfaces");
assert.equal(elsTools.some((action) => action.href === "/books"), true);
assert.equal(numberTools.some((action) => action.href === "/world"), true);
assert.notDeepEqual(
  elsTools.map((action) => action.id),
  numberTools.map((action) => action.id),
  "tool ordering must adapt to the active surface without minting new capability identities",
);

// Keyboard, focus, safe-area, reduced-motion and direction readiness.
assert.match(frame, /event\.metaKey \|\| event\.ctrlKey/);
assert.match(frame, /event\.key === "Escape"/);
assert.match(frame, /event\.key !== "Tab"/);
assert.match(frame, /aria-modal="true"/);
assert.match(frame, /dir=\{direction\}/);
assert.match(css, /safe-area-inset-bottom/);
assert.match(css, /prefers-reduced-motion:reduce/);
for (const width of [390, 360, 320]) assert.match(css, new RegExp(`max-width:${width}px`));

// Mobile navigation is a real modal navigation projection with its own focus
// containment; it must not leak keyboard focus behind the backdrop.
assert.match(frame, /const navRef = useRef\(null\)/);
assert.match(frame, /const mobileMenuRef = useRef\(null\)/);
assert.match(frame, /if \(!navOpen \|\| !navRef\.current\) return undefined/);
assert.match(frame, /nav\.addEventListener\("keydown", trap\)/);
assert.match(frame, /id="sod29-mobile-navigation"/);
assert.match(frame, /ref=\{navRef\}/);
assert.match(frame, /aria-controls="sod29-mobile-navigation"/);
assert.match(frame, /data-autofocus/);
assert.match(frame, /closeMobileNav\(true\)/);

// Generic native surface exists independently of World-specific data/rendering.
assert.match(app, /path="\/2029"/);
assert.match(home, /return insideFrame \? body : <HomeFrame2029/);
// `Home` is the same Home page, taken already loaded when the reader comes from another room (foundation 27).
assert.match(app, /<HomeFrame2029>\s*<Suspense[^>]*>[\s\S]*?<Home [^>]*insideFrame/);
assert.match(app, /const Home = \([^;]*loadWholeHome\(\)\)\?\.default\) \|\| Home2029Page;/);
assert.match(homeFrame, /<Sod2029Shell surface="home"/);
assert.equal((homeFrame.match(/<Sod2029Shell\b/g) || []).length, 1, "both Home entry paths use the same System Frame");
assert.equal(frame.includes("fetchEntityHubProjection"), false);
assert.equal(frame.includes("explorerFacets"), false);
assert.equal(frame.includes("TopicConvergenceContent"), false);

await import("./test-canonical-progress-2029.mjs");

console.log("2029 System Frame acceptance: PASS");
