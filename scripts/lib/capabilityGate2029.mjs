// Capability-preservation gate (ZURIEL 3.12.2026, task family 337). It extends the existing closure gate and the existing action map
// (docs/site-action-map-2029.json); it creates no new contract, registry or system.
//
// What it proves, each by behaviour and not by name or count:
//  1. SURFACE   every route, RPC, table write and button label recorded in the baseline is still in the action map; a removal needs a ZURIEL decision
//               row that names THAT item (section/kind/item), is of the right type, unexpired and not superseded.
//  2. MATCH     the test cited for a touched domain must be of a behavioural kind AND must exercise what changed: it names a changed file, or it drives a
//               route of the touched section in a browser. A test of something else (the footer for the number page) is not evidence.
//  3. RUN       the cited test must have PASSED on the exact commit the closing block claims: a local run on that clean commit, or a successful CI job
//               of a workflow that names the test, on that sha. A test file that exists is not a run.
//  4. INTEGRITY the baseline may not shrink and a protected test may not be weakened (deleted, downgraded in kind, skipped, fewer assertions) without a
//               recorded decision; the shrink is compared with the base commit, so the same change cannot lower the bar it is measured against.
//  5. CLOSED    in the gate path (`failClosed`) a missing mandatory input (changed files, baseline, map, run proof, the log for a cited decision, the base
//               commit) is a problem, never a pass.
export const KINDS = Object.freeze(["STRUCTURAL", "FUNCTION", "RENDER", "BROWSER"]);
const rank = k => KINDS.indexOf(k);
export const APPROVAL = "ZURIEL_APPROVAL_RECORDED";   // the same value as the closure gate's APPROVAL_STATUS (a test pins it)
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const TEST_PATH = /(?:test|tests|scripts|\.github|qa)\/[\w./@-]*[\w-]/g;

// What a test file does, read from its text. BROWSER drives a real page; RENDER renders React/DOM; FUNCTION imports and runs product code; STRUCTURAL
// only reads source files and matches text (a ratchet, a naming rule).
export function evidenceKind(text) {
  const t = String(text || "");
  if (/@playwright\/test|require\(['"]playwright|from ['"]playwright|chromium\.launch|\bpage\.goto\(/.test(t)) return "BROWSER";
  if (/renderToStaticMarkup|renderToString|createRoot\(|@testing-library|new JSDOM|from ['"]jsdom|happy-dom/.test(t)) return "RENDER";
  const runsProduct = /(?:from|import\()\s*['"](?:\.\.\/)+src\/[^'"]+\.(?:m?js|jsx)['"]|require\(['"](?:\.\.\/)+src\/[^'"]+['"]\)/.test(t);
  const runsScript = /(?:from|import\()\s*['"](?:\.\.\/)+scripts\/[^'"]+\.(?:m?js|jsx)['"]|require\(['"](?:\.\.\/)+scripts\/[^'"]+['"]\)/.test(t);
  const readsSource = /readFileSync\([^\n]*(?:\bsrc\/|\.\.\/src\/|public-reading-deploy\/)/.test(t);
  if (runsProduct) return "FUNCTION";
  if (runsScript && !readsSource) return "FUNCTION";
  if (/\bspawnSync\(|\bexecFileSync\(|\bexecSync\(/.test(t) && /node['"],\s*\[?['"]scripts\//.test(t)) return "FUNCTION";
  return "STRUCTURAL";
}

// Domain table. `files` routes a changed file to the domain; `min` is the weakest evidence kind that proves behaviour; `section` ties a domain to a
// calibration section of the action map (its routes are what a browser test must drive); `anchor` names a gate script that tests the domain itself.
export const DOMAINS = Object.freeze({
  design: { he: "עיצוב", files: [/^src\/.*\.(jsx|css)$/, /^SOD1820_DESIGN_CONTRACT_V2/], min: "RENDER", owners: ["SOD1820_DESIGN_CONTRACT_V2", "canonical_ui_components_law"], hint: "test/*browser*, Mobile + Accessibility Acceptance" },
  colors: { he: "צבעים", files: [/^src\/.*\.css$/, /palette|colors?2029|royal2029/i], min: "FUNCTION", owners: ["canonical_colors_law", "worlds_color_law"], hint: "בדיקות פלטה וניגודיות" },
  buttons: { he: "כפתורים", files: [/^src\/.*\.(jsx|css)$/], min: "RENDER", owners: ["canonical_ui_components_law"], hint: "button-family-guard הוא ratchet מבני; נדרש גם מסלול לחיצה מוכח" },
  english: { he: "אנגלית", files: [/^src\/(?:lib|i18n|locales)\/.*(?:en|i18n|translat|locale)/i, /english|translation|i18n|\/en[-_/]/i], min: "FUNCTION", owners: ["content_translation_law"], hint: "בדיקות תרגום ושפת תשתית" },
  seo: { he: "SEO", files: [/^public-reading-deploy\//, /sitemap|robots|canonical|seo|route-legitimacy|index-review|\bhead2029/i], min: "FUNCTION", owners: ["traffic_intelligence_law"], anchor: /route-seo-decision|sitemap\.xml|robots\.txt/, hint: "route-seo-decision-2029 ובדיקות sitemap/robots" },
  research: { he: "מחקר", files: [/^src\/lib\/(?:research|els|gematria)/, /^src\/.*(?:research|els)[A-Z\w-]*\.(?:jsx?|mjs)$/], min: "FUNCTION", owners: ["research_workspace_law", "els_single_engine_law", "gematria_engine_law"], hint: "מנוע קנוני וחוזי חישוב" },
  permissions: { he: "הרשאות", files: [/^supabase\//, /AuthContext|isAdmin|\bRLS\b|policy|permission|admin2029|\/2029\/control|\/2029\/me\//i], min: "FUNCTION", owners: ["identity_architecture_law", "work_log_authority_law"], anchor: /security-sql|auth-browser-acceptance|AuthContext|isAdmin/, hint: "security-sql-contracts, auth-browser-acceptance-2029" },
  speed: { he: "מהירות", files: [/Sod2029Shell|SystemFrame2029|App2029\.jsx|^index\.html$|vite\.config|fonts?-?2029|postArticleDocument2029/i], min: "FUNCTION", owners: ["experience_governance_foundation_v1_law"], anchor: /shell-budget|perf-contracts|web-?vitals/i, hint: "test-2029-shell-budget, perf-contracts-2029" },
  // The home page (ZURIEL, 3.12.2026: the first acceptance case of the mechanism, not its limit). It preserves what a visitor can DO and the data and access behind it
  // (the routes "/" and "/2029", their RPCs and table writes); how the page looks is free. `files` routes only the home surface (a file whose name starts with "home", the
  // opening, the home pages), not PersonalHome2029 or a card that merely sits on another page. `pages` is a browser test that opens "/" or "/2029" itself;
  // `anchorPath` is a test named for the home page (its own test), judged by its path only: a word in a test's text must not make it relevant.
  home: { he: "דף הבית", files: [/^src\/(?:[^/]+\/)*home[^/]*$/i, /^src\/(?:[^/]+\/)*opening2029[^/]*$/i], min: "RENDER", section: "home",
    pages: /\.goto\(\s*(?:[\w.]+\s*\+\s*)?[`'"](?:\$\{[^}]*\})?\/(?:2029)?(?:[?#][^`'"]*)?[`'"]/, anchorPath: /^test\/(?:home-|els-home-card|admin-home-dock|image-law-home|reality-map-home-card|series-home-display)[\w.-]*$/,
    owners: ["SOD1820_DESIGN_CONTRACT_V2", "project_codex 37 (home decisions)", "canonical_ui_components_law"], hint: "בדיקות home-* (בדפדפן לפעולות, בהרצה לנתונים)" },
  number: { he: "דף המספר", files: [/number2029|numberLiving|numberCore|\/number\//i, /^src\/pages\/Number/], min: "RENDER", section: "gematria-numbers", pages: /entity-hub-preview\/number\/|['"`]\/(?:2029\/)?number(?:\/|['"`?#])/, owners: ["number_page_law", "big_number"], hint: "Mobile + Accessibility Acceptance על /entity-hub-preview/number/1237" },
  // The shared system shell (ZURIEL, 4.12.2026; document 30: every site surface AND the shared shell). It is on every page and is not a route, so it is its own section
  // of the action map (`shell`): the RPCs and writes its components reach plus the LANDMARKS a visitor uses everywhere (the side navigation, the context panel on the
  // left, the bottom bar, the "כאן" button, share, "עוד", the research feed, the assistant orb). What is locked is that each landmark exists and what it can do;
  // colour, shape, icon, composition and label text are free. A test is relevant when it names the changed file or one of the landmarks.
  shell: { he: "מעטפת המערכת", files: [/^src\/components\/experience2029\/(?:Sod2029Shell|SystemFrame2029|SystemToolDock2029|SurfaceContextRail2029|SurfaceMapBar2029|ReadingContextRail2029|MorePanel2029|GlobalLivingRibbon2029)\./, /^src\/components\/experience2029\/(?:systemFrame2029|systemToolDock2029|surfaceMapBar2029|morePanel2029|globalLivingRibbon2029)[\w-]*\.css$/], min: "RENDER", section: "shell",
    anchor: /sod29-dock-here|sod29-dock-share|sod29-command-island|sod29-desktop-navigation|sod29-surface-context-rail|SurfaceContextRail2029|SystemToolDock2029|MorePanel2029/,
    owners: ["canonical_ui_components_law", "SOD1820_DESIGN_CONTRACT_V2", "experience_governance_foundation_v1_law"], hint: "בדיקת התנהגות של הפריט (לחיצה על ״כאן״, פתיחת החלונית, הסרגל התחתון); ובנוסף test-2029-shell-budget (תקציב המעטפת)" },
  // Any other surface of the action map (posts, community, services, books, ciphers, auth, personal, admin and the rest), routed by the entry files of its routes in
  // the action map (see surfaceHits). The evidence must exercise the touched route: it names the changed file, or a browser drives one of the touched routes.
  surface: { he: "משטח באתר", files: [], min: "RENDER", routeAware: true, owners: ["canonical_ui_components_law", "SOD1820_DESIGN_CONTRACT_V2"], hint: "בדיקה שמנווטת בדפדפן לנתיב ששונה, או מרנדרת את הקובץ ששונה" },
  world: { he: "עולם", files: [/world2029|worldComposition|world-library|\/world\//i, /^src\/pages\/World/], min: "RENDER", section: "world-library", pages: /['"`]\/(?:world|heichal|reality|gallery|findings|or-geula)(?:\/|['"`?#])/, owners: ["worlds_color_law", "reality_graph_law"], hint: "m0d-world-candidate-visible" },
});

// Review evidence (a dated document or data snapshot under docs/reviews/) describes a decision; it is not a capability. Routing it by a word in its file name
// ("permission-separation") made a plan document demand a behaviour test. Only that narrow class is exempt: code, supabase/ and the contract documents route as before.
// Not exempt, by ZURIEL's decision of 3.12.2026: a binding contract (name says contract / law / חוזה) and any preview served for product acceptance (name or folder says preview / prototype / mockup).
const REVIEW_EVIDENCE = /^docs\/reviews\/(?!.*(?:contract|\blaw\b|_law|-law|חוזה|preview|prototype|mock-?up)).+\.(?:md|json|tsv|txt|pem)$/i;
// A changed file that is the entry source of a route whose section no calibrated domain owns (everything but the home page, the number page, the world and the
// shell) belongs to the generic `surface` domain. Derived from the action map the gate already reads; nothing new is recorded.
const calibrated = new Set(Object.values(DOMAINS).map(d => d.section).filter(Boolean));
export function routesOfFile(actionMap, f) { return (actionMap?.routes || []).filter(r => !calibrated.has(r.section) && (r.files || []).includes(f)); }
export function domainsOfFiles(files, actionMap = null) {
  const hit = {};
  for (const f of files || []) if (!REVIEW_EVIDENCE.test(f)) {
    for (const [id, d] of Object.entries(DOMAINS)) if (d.files.some(re => re.test(f))) (hit[id] ||= []).push(f);
    if (routesOfFile(actionMap, f).length && !(actionMap.routes || []).some(r => calibrated.has(r.section) && (r.files || []).includes(f)) && !Object.values(DOMAINS).some(d => d.files.some(re => re.test(f)) && d.section)) (hit.surface ||= []).push(f);
  }
  return hit;
}

// ── Surface: the action map against the baseline ──────────────────────────────────────────────────────────────────────────
export function sectionSurface(actionMap, section) {
  // `shell` is not a route: the action map records it once (map.shell), with its landmarks.
  const routes = section === "shell" ? (actionMap?.shell ? [actionMap.shell] : []) : (actionMap?.routes || []).filter(r => r.section === section);
  const uniq = xs => [...new Set(xs)].sort();
  return { routes: section === "shell" ? [] : uniq(routes.map(r => r.path)), landmarks: uniq(routes.flatMap(r => r.landmarks || [])), rpcs: uniq(routes.flatMap(r => r.rpcs || [])), writes: uniq(routes.flatMap(r => r.writes || [])), labels: uniq(routes.flatMap(r => r.buttons || [])) };
}
// ZURIEL, 3.12.2026: the gate preserves actions, data, relations, engines and approved access; it does not freeze how the site looks or the words on it. A label,
// composition, colour, icon or component shape may change while the action and its meaning stay. So the surface that is locked is the route, the RPC and the
// table write; labels are recorded in the baseline as an indication only (see labelDrift), never as a requirement.
export const SURFACE_KINDS = Object.freeze([["routes", "נתיב"], ["landmarks", "נקודת ציון במעטפת"], ["rpcs", "RPC"], ["writes", "כתיבה לטבלה"]]);
export function labelDrift(actionMap, baseline) {
  const out = [];
  for (const [section, base] of Object.entries(baseline?.sections || {})) {
    const cur = new Set(sectionSurface(actionMap, section).labels);
    const gone = (base.labels || []).filter(l => !cur.has(l));
    if (gone.length) out.push({ section, count: gone.length, sample: gone.slice(0, 3) });
  }
  return out;
}

// ── Decisions: a row is valid for THIS removal only ───────────────────────────────────────────────────────────────────────
// A decision row is the existing ZURIEL approval record (status ZURIEL_APPROVAL_RECORDED; lines "סוג:", "תחום:", "תוקף עד:"). It must be of the stated type,
// name the exact thing removed, be unexpired, and not archived or superseded. Until the signature step of the permission plan, a row is an agent-written record
// of an approval given in the conversation (G15): the gate reports that in a note and never treats an unverifiable row as a decision.
export const DECISION_TYPES = Object.freeze({ retire: "גריעת-יכולת", change: "שינוי-יכולת", weaken: "החלשת-בדיקה" });
export function decisionRow(rows, id, { type, scope = [], now = Date.now() }) {
  if (!rows) return { ok: false, why: "היומן לא נקרא: ההחלטה לא אומתה" };
  const row = (Array.isArray(rows) ? rows : Object.values(rows)).find(r => r && r.id === id);
  if (!row) return { ok: false, why: `שורת היומן ${String(id).slice(0, 8)} לא נמצאה` };
  if (row.status !== APPROVAL) return { ok: false, why: `שורה ${id.slice(0, 8)} אינה החלטה רשומה של ZURIEL (סטטוס ${row.status})` };
  if (row.archived === true || row.superseded_by_id) return { ok: false, why: `שורה ${id.slice(0, 8)} בוטלה או הוחלפה` };
  const text = String(row.what_we_did || "");
  const got = (text.match(/(?:^|\n)\s*סוג\s*:\s*([^\n]+)/) || [])[1]?.trim();
  if (got !== DECISION_TYPES[type]) return { ok: false, why: `שורה ${id.slice(0, 8)} היא מסוג "${got || "?"}" ולא "${DECISION_TYPES[type]}"` };
  const until = (text.match(/(?:^|\n)\s*תוקף עד\s*:\s*([^\n]+)/) || [])[1]?.trim();
  if (!until || !(Date.parse(until) > now)) return { ok: false, why: `שורה ${id.slice(0, 8)} ללא תוקף עד או שתוקפה פג` };
  const field = (text.match(/(?:^|\n)\s*תחום\s*:\s*([^\n]+)/) || [])[1] || "";
  const tokens = field.split(/[\s,;]+/).filter(Boolean);
  const missing = scope.filter(s => !tokens.some(t => t === s || (t.endsWith("/") && s.startsWith(t))));
  if (missing.length) return { ok: false, why: `שורה ${id.slice(0, 8)} אינה מכסה את ${missing.slice(0, 2).join(", ")} (תחום: ${field.trim().slice(0, 60)})` };
  return { ok: true };
}
const retiredKey = r => `${r.section}/${r.kind}/${r.item}`;
// rows === undefined: structural check only (CI has no log): a retired item needs a decision id of the right shape. rows given (or null = unreadable): it must verify.
export function surfaceRegressions(actionMap, baseline, { rows, now = Date.now() } = {}) {
  const out = [];
  for (const [section, base] of Object.entries(baseline?.sections || {})) {
    const cur = sectionSurface(actionMap, section);
    for (const [k, he] of SURFACE_KINDS) for (const item of base[k] || []) {
      if (cur[k].includes(item)) continue;
      const r = (baseline.retired || []).find(x => x.section === section && x.kind === k && x.item === item);
      if (!r) { out.push({ section, kind: k, he, item }); continue; }
      if (!UUID.test(r.decision || "")) { out.push({ section, kind: k, he, item, why: "ברשימת retired בלי מזהה שורת יומן" }); continue; }
      if (rows === undefined) continue;
      const v = decisionRow(rows, r.decision, { type: "retire", scope: [retiredKey(r)], now });
      if (!v.ok) out.push({ section, kind: k, he, item, why: v.why });
    }
  }
  return out;
}

// ── Integrity: the baseline and the protected tests against the base commit ───────────────────────────────────────────────
export const protectedTests = baseline => [...new Set(Object.values(baseline?.evidence || {}).flatMap(e => [...(e.behavioral_named_in_a_workflow || []), ...(e.behavioral_not_named_in_any_workflow || [])]).map(x => String(x).split(" · ")[0]))].sort();
const count = (t, re) => (String(t || "").match(re) || []).length;
const SKIP = /\.(?:skip|only|todo)\b|\bx(?:it|test|describe)\(/g, ASSERT = /\b(?:assert(?:\.\w+)?|expect)\s*\(/g, CASES = /^\s*(?:test|it)(?:\.\w+)?\s*\(/gm;
export function weakening(baseText, headText) {
  const why = [];
  if (headText == null) return ["נמחקה"];
  if (rank(evidenceKind(headText)) < rank(evidenceKind(baseText))) why.push(`סוג הבדיקה ירד מ־${evidenceKind(baseText)} ל־${evidenceKind(headText)}`);
  if (count(headText, SKIP) > count(baseText, SKIP)) why.push("נוסף skip/only/todo");
  if (count(headText, ASSERT) < count(baseText, ASSERT)) why.push(`הטענות ירדו מ־${count(baseText, ASSERT)} ל־${count(headText, ASSERT)}`);
  if (count(headText, CASES) < count(baseText, CASES)) why.push(`מקרי הבדיקה ירדו מ־${count(baseText, CASES)} ל־${count(headText, CASES)}`);
  return why;
}
// baseBaseline: undefined = the base commit could not be read; null = the file did not exist there (the baseline is introduced by this change).
export function integrity({ baseBaseline, baseline, readBase, readHead, rows, now = Date.now(), failClosed = false }) {
  const problems = [], notes = [], decisions = [];
  if (baseBaseline === undefined) { (failClosed ? problems : notes).push("בסיס ההשוואה (הקומיט שממנו מתחיל הענף) לא נקרא: אי אפשר להוכיח שקו הבסיס והבדיקות לא הוחלשו"); return { problems, notes, decisions }; }
  if (!baseBaseline) { notes.push("קו הבסיס מוצג לראשונה בשינוי זה: אין לפני מה להשוות"); return { problems, notes, decisions }; }
  const retired = baseline?.retired || [], allowed = baseline?.weakened_allowed || [];
  for (const [section, base] of Object.entries(baseBaseline.sections || {})) {
    if (!baseline?.sections?.[section]) { problems.push(`קו הבסיס: התחום ${section} הוסר`); continue; }
    for (const [k, he] of SURFACE_KINDS) for (const item of base[k] || []) if (!(baseline.sections[section][k] || []).includes(item)) {
      const r = retired.find(x => x.section === section && x.kind === k && x.item === item && UUID.test(x.decision || ""));
      if (!r) problems.push(`קו הבסיס הוקטן: ${he} "${item}" (${section}) הוסר בלי רשומה ב־retired עם החלטה`);
    }
  }
  for (const r of baseBaseline.retired || []) if (!retired.some(x => retiredKey(x) === retiredKey(r) && x.decision === r.decision)) problems.push(`רשומת retired שנקבעה קודם נמחקה: ${retiredKey(r)}`);
  for (const r of retired.filter(x => !(baseBaseline.retired || []).some(b => retiredKey(b) === retiredKey(x)))) decisions.push({ type: "retire", id: r.decision, scope: [retiredKey(r)], label: `גריעה ${retiredKey(r)}` });
  for (const p of protectedTests(baseBaseline)) {
    const a = allowed.find(x => x.path === p && UUID.test(x.decision || ""));
    const base = readBase ? readBase(p) : null, head = readHead ? readHead(p) : null;
    const lost = !protectedTests(baseline).includes(p);
    const why = base == null ? [] : weakening(base, head);
    if (lost && !why.length) why.push("הוצאה מרשימת הבדיקות המוגנות");
    if (!why.length) continue;
    if (a) { if (!(baseBaseline.weakened_allowed || []).some(x => x.path === p && x.decision === a.decision)) decisions.push({ type: "weaken", id: a.decision, scope: [p], label: `החלשת ${p}` }); continue; }
    problems.push(`בדיקה מוגנת הוחלשה: ${p} (${why.join("; ")}) בלי רשומה ב־weakened_allowed עם החלטה`);
  }
  if (rows !== undefined) for (const d of decisions) { const v = decisionRow(rows, d.id, { type: d.type, scope: d.scope, now }); if (!v.ok) problems.push(`${d.label}: ${v.why}`); else notes.push(`${d.label}: רשומת סוכן לא חתומה (G15): אומתה לפי תוכן, לא לפי זהות הכותב`); }
  else if (decisions.length) notes.push(`${decisions.length} החלטות בקו הבסיס נבדקות מול היומן בשער האישור (ל־CI אין גישה ליומן)`);
  return { problems, notes, decisions };
}

// ── Match: does the cited test exercise what changed? ─────────────────────────────────────────────────────────────────────
const stem = f => f.split("/").pop().replace(/\.[^.]+$/, "");
export function relevance({ domain, touched, text, path, kind, baseline, actionMap = null }) {
  const d = DOMAINS[domain];
  const named = touched.find(f => stem(f).length >= 6 && String(text).includes(stem(f)));
  if (named) return { ok: true, via: `שם ${stem(named)}` };
  if (d.routeAware && kind === "BROWSER") {
    const paths = [...new Set(touched.flatMap(f => routesOfFile(actionMap, f).map(r => r.path)))].filter(p => p.length > 1 && p !== "*" && !p.includes(":"));
    const hitPath = paths.find(p => String(text).includes(p));
    if (hitPath) return { ok: true, via: `מנווטת בדפדפן לנתיב ${hitPath}` };
  }
  if (d.anchor && (d.anchor.test(path) || d.anchor.test(text))) return { ok: true, via: "בדיקת השער של התחום" };
  if (d.anchorPath && d.anchorPath.test(path)) return { ok: true, via: "בדיקה ששמה של הדף" };
  // A browser test (or an inline browser spec in a workflow) that drives a PAGE of the touched section: the page the change is visible on.
  if (d.pages && kind === "BROWSER" && d.pages.test(text)) return { ok: true, via: "מנווטת בדפדפן לדף של התחום" };
  return { ok: false, why: `${path} לא מתייחסת למה ששונה (${touched.slice(0, 2).map(stem).join(", ")}${touched.length > 2 ? "…" : ""})${d.pages ? " ואינה מנווטת בדפדפן לדף של התחום" : ""}${d.routeAware ? " ואינה מנווטת בדפדפן לנתיב של הקובץ" : ""}` };
}

// ── Run: a pass on the exact commit ───────────────────────────────────────────────────────────────────────────────────────
// Job names (as a check run reports them) of the workflows that name a test. A light read of the workflow text: no YAML parser, no new dependency.
export function jobsMentioning(workflows, testPath) {
  const out = [], base = testPath.replace(/^test\//, ""), isWorkflow = /^\.github\/workflows\//.test(testPath);
  // A workflow cited as evidence (an inline browser spec): the jobs of THAT file that drive a browser.
  for (const text of isWorkflow ? [(workflows || {})[testPath.split("/").pop()]].filter(Boolean) : Object.values(workflows || {})) {
    const lines = String(text).split("\n"); let inJobs = false, cur = null;
    const flush = () => { if (cur && (isWorkflow ? /@playwright\/test|playwright test/.test(cur.body) : (cur.body.includes(testPath) || cur.body.includes(base)))) out.push(cur.name || cur.id); };
    for (const line of lines) {
      if (/^jobs:\s*$/.test(line)) { inJobs = true; continue; }
      if (!inJobs) continue;
      const j = line.match(/^  ([\w-]+):\s*$/);
      if (j) { flush(); cur = { id: j[1], name: null, body: "" }; continue; }
      if (!cur) continue;
      const n = line.match(/^    name:\s*(.+?)\s*$/); if (n && !cur.name) cur.name = n[1].replace(/^["']|["']$/g, "");
      cur.body += line + "\n";
    }
    flush();
  }
  return [...new Set(out)];
}
export function proofOf(testPath, runProof, claimedHead) {
  if (!runProof) return { ok: false, why: "לא נמסרה ראיית הרצה" };
  if (!runProof.head) return { ok: false, why: "ראיית ההרצה ללא קומיט" };
  if (claimedHead && !runProof.head.startsWith(claimedHead.slice(0, 7)) && !claimedHead.startsWith(runProof.head.slice(0, 7))) return { ok: false, why: `ההרצה על ${runProof.head.slice(0, 10)} ולא על הקומיט שנטען (${claimedHead.slice(0, 10)})` };
  const local = runProof.local?.[testPath];
  if (local && local.head === runProof.head) { if (local.exit !== 0) return { ok: false, why: `${testPath} נכשלה בהרצה על ${runProof.head.slice(0, 10)} (קוד ${local.exit})` }; if (!runProof.clean) return { ok: false, why: "העץ אינו נקי: ההרצה אינה על הקומיט בלבד" }; return { ok: true, via: `הרצה מקומית על ${runProof.head.slice(0, 10)}` }; }
  const jobs = runProof.jobsOf ? runProof.jobsOf(testPath) : [];
  const runs = (runProof.checks || []).filter(c => c.head_sha === runProof.head && jobs.includes(c.name));
  if (runs.some(c => c.conclusion === "success")) return { ok: true, via: `CI ${jobs.find(j => runs.some(c => c.name === j && c.conclusion === "success"))} על ${runProof.head.slice(0, 10)}` };
  if (runs.length) return { ok: false, why: `${testPath}: ריצת CI על ${runProof.head.slice(0, 10)} לא הצליחה (${runs[0].conclusion || runs[0].status})` };
  return { ok: false, why: `${testPath}: אין הרצה מוצלחת על ${runProof.head.slice(0, 10)}${jobs.length ? ` (ה־CI עדיין לא דיווח על ${jobs[0]})` : " ואינה מוזכרת באף workflow; נדרשת הרצה מקומית על העץ הנקי"}` };
}
// Local runs of the cited tests on the clean exact commit. `exec(cmd, args)` returns { status }; injectable for tests. Browser tests are not run here.
export function buildLocalRuns({ head, clean, tests, exec, kindOf }) {
  const local = {};
  if (!clean) return local;
  for (const t of tests) {
    if (kindOf(t) === "BROWSER" || !/\.test\.(?:mjs|cjs|js)$/.test(t)) continue;
    local[t] = { head, exit: exec("node", ["--test", t]).status };
  }
  return local;
}

// ── The gate ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const CAP_LINE = /^\s*[-*]?\s*שימור יכולות\s*:\s*(.+?)\s*$/gm;
const CAP_FULL = /^([a-z]+)\s*[·|]\s*(PRESERVED|CHANGED|NOT_APPLICABLE)\((.+)\)$/;
export const citedTests = text => [...new Set(parseCapabilityLines(text).filter(l => !l.malformed).flatMap(l => l.detail.match(TEST_PATH) || []))];
export function parseCapabilityLines(text) {
  return [...String(text || "").matchAll(CAP_LINE)].map(m => { const full = m[1].trim().match(CAP_FULL); return full ? { domain: full[1], status: full[2], detail: full[3], raw: m[1] } : { malformed: true, raw: m[1] }; });
}
export function capabilityGate(text, { files = null, readFile = null, actionMap = null, baseline = null, runProof, rows, now = Date.now(), failClosed = false, claimedHead = null, baseBaseline, readBase = null } = {}) {
  const problems = [], notes = [];
  const must = (cond, msg) => { if (!cond) (failClosed ? problems : notes).push(msg); return cond; };
  const lines = parseCapabilityLines(text);
  for (const l of lines.filter(l => l.malformed)) problems.push(`שורת שימור יכולות לא תקינה: "${l.raw.slice(0, 70)}" (נדרש: שימור יכולות: <תחום> · PRESERVED|CHANGED|NOT_APPLICABLE(<פירוט>))`);
  must(files !== null, "רשימת הקבצים ששונו לא נקראה: אי אפשר לדעת אילו תחומים נגעו בהם");
  must(!!baseline, "קו הבסיס של היכולות (scripts/capability-baseline-2029.json) לא נקרא");
  must(!!actionMap, "מפת הפעולות (docs/site-action-map-2029.json) לא נקראה");
  const hit = domainsOfFiles(files, actionMap);
  for (const [id, touched] of Object.entries(hit)) {
    const d = DOMAINS[id], mine = lines.filter(l => l.domain === id);
    if (!mine.length) { problems.push(`נגעת בתחום ${d.he} (${touched[0]}${touched.length > 1 ? ` ועוד ${touched.length - 1}` : ""}): חסרה שורת שימור יכולות. ראיה התנהגותית מ־${d.min} ומעלה (${d.hint})`); continue; }
    for (const l of mine) {
      if (l.status === "NOT_APPLICABLE") { problems.push(`${d.he}: NOT_APPLICABLE אינו תקף כשנגעת בקובצי התחום (${touched[0]})`); continue; }
      const cited = [...new Set(l.detail.match(TEST_PATH) || [])];
      if (!cited.length) { problems.push(`${d.he}: ${l.status} בלי נתיב של בדיקה`); continue; }
      if (l.status === "CHANGED") {
        const id8 = (l.detail.match(UUID) || [])[0];
        if (!id8) { problems.push(`${d.he}: CHANGED בלי מזהה שורת יומן של החלטת ZURIEL`); continue; }
        if (rows === undefined && !failClosed) notes.push(`${d.he}: החלטה ${id8.slice(0, 8)} לא אומתה (אין גישה ליומן)`);
        else { const v = decisionRow(rows ?? null, id8, { type: "change", scope: touched, now }); if (!v.ok) { problems.push(`${d.he}: ${v.why}`); continue; } notes.push(`${d.he}: החלטה ${id8.slice(0, 8)} היא רשומת סוכן לא חתומה (G15): אומתה לפי תוכן, לא לפי זהות הכותב`); }
      }
      if (!readFile) { must(false, `${d.he}: סוג הבדיקה והתאמתה לא נקראו (אין גישה לקבצים)`); continue; }
      const found = cited.map(p => ({ p, text: readFile(p) })).filter(x => x.text != null);
      if (!found.length) { problems.push(`${d.he}: הבדיקה שצוינה לא נמצאה במאגר (${cited[0]})`); continue; }
      const rated = found.map(x => { const kind = evidenceKind(x.text); return { ...x, kind, rel: relevance({ domain: id, touched, text: x.text, path: x.p, kind, baseline, actionMap }) }; });
      const strong = rated.filter(r => rank(r.kind) >= rank(d.min)), matching = strong.filter(r => r.rel.ok);
      if (!strong.length) { problems.push(`${d.he}: ${rated[0].p} הוא ${rated[0].kind} (קורא טקסט מקור) ואינו מוכיח התנהגות; נדרש ${d.min} ומעלה`); continue; }
      if (!matching.length) { problems.push(`${d.he}: ${strong[0].rel.why}; הבדיקה אינה מוכיחה את מה שהשתנה`); continue; }
      const proofs = matching.map(r => ({ r, p: proofOf(r.p, runProof, claimedHead) }));
      const good = proofs.find(x => x.p.ok);
      if (good) notes.push(`${d.he}: ${good.r.p} · ${good.r.kind} · ${good.r.rel.via} · ${good.p.via}`);
      else if (runProof === undefined && !failClosed) notes.push(`${d.he}: ${matching[0].p} · ${matching[0].kind} · ראיית הרצה לא נבדקה`);
      else problems.push(`${d.he}: ${proofs[0].p.why}`);
    }
  }
  if (actionMap && baseline) {
    const reg = surfaceRegressions(actionMap, baseline, { rows, now });
    for (const d of labelDrift(actionMap, baseline)) notes.push(`${d.section}: ${d.count} תוויות כפתור השתנו או נעלמו (למשל "${d.sample.join('", "')}"). זו אינה גריעת יכולת כל עוד הנתיב, ה־RPC והכתיבה נשמרו`);
    for (const r of reg.slice(0, 6)) problems.push(`שימור יכולות (${r.section}): ${r.he} "${r.item}" נעלם ממפת הפעולות${r.why ? ` (${r.why})` : " ואין החלטת ZURIEL ברשימת retired"}`);
    if (reg.length > 6) problems.push(`ועוד ${reg.length - 6} פריטי יכולת שנעלמו`);
    const ig = integrity({ baseBaseline, baseline, readBase, readHead: readFile, rows, now, failClosed });
    problems.push(...ig.problems); notes.push(...ig.notes);
  }
  return { problems, notes, domains: Object.keys(hit), lines };
}

// ── Step 2 of the plan (ZURIEL, 3.12.2026): know the capabilities, contracts and dependencies BEFORE work starts, not only in the closing block. ─────────────────────────────
// Pure: the same tables the closing gate uses (DOMAINS, the baseline, the action map), read at declaration time. It adds no rule and blocks nothing; it tells the
// writer, for the files of the scope, what the closing gate will ask for, which behaviour is preserved, which owner law applies, and which tests already prove it.
export function briefing(files, { baseline = null, actionMap = null } = {}) {
  const hit = domainsOfFiles(files, actionMap);
  return Object.entries(hit).map(([id, fs]) => {
    const d = DOMAINS[id], ev = baseline?.evidence?.[d.section || id] || null;
    const surf = d.section && actionMap ? sectionSurface(actionMap, d.section) : null;
    const named = (ev?.behavioral_named_in_a_workflow || []).map(x => x.split(" · ")[0]), unnamed = (ev?.behavioral_not_named_in_any_workflow || []).map(x => x.split(" · ")[0]);
    return {
      id, he: d.he, files: fs, min: d.min, owners: d.owners || [], hint: d.hint || "",
      surface: surf ? { routes: surf.routes.length, rpcs: surf.rpcs.length, writes: surf.writes.length } : null,
      baseline: ev ? { tests: ev.tests, named: named.length, unnamed: unnamed.length, sample: [...named.slice(0, 3), ...unnamed.slice(0, 2)] } : null,
      line: `שימור יכולות: ${id} · PRESERVED(<בדיקה ברמת ${d.min} ומעלה, שרצה על הקומיט>)`,
    };
  });
}
