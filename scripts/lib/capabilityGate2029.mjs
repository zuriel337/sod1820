// Capability-preservation gate (ZURIEL 3.12.2026, task family 337). It extends the existing closure gate and the existing action map
// (docs/site-action-map-2029.json); it creates no new contract, registry or system.
//
// Two checks, both behavioural rather than counting:
//  1. SURFACE: every route, RPC, table write and button label that the baseline recorded for a calibration section (number page,
//     world) must still be reachable in the current action map. A removal needs a recorded ZURIEL decision, never a lower count.
//  2. EVIDENCE: a task that touches the files of a domain (design, colors, buttons, English, SEO, research, permissions, speed,
//     number, world) must cite, in the closing block, a test that exists AND is of a behavioural kind (renders or drives the
//     product, or calls the function), not only a test that reads source text. The kind is read from the test file itself.
// A contract name in a closing line, or a count of buttons, is never evidence on its own.
export const KINDS = Object.freeze(["STRUCTURAL", "FUNCTION", "RENDER", "BROWSER"]);
const rank = k => KINDS.indexOf(k);

// What a test file does, read from its text. BROWSER drives a real page; RENDER renders React/DOM; FUNCTION imports and runs product
// code; STRUCTURAL only reads source files and matches text (a ratchet or naming test). Heuristic by design, and conservative:
// a file that both reads source and runs code is classified by the stronger behaviour.
export function evidenceKind(text) {
  const t = String(text || "");
  if (/@playwright\/test|require\(['"]playwright|from ['"]playwright|chromium\.launch|\bpage\.goto\(/.test(t)) return "BROWSER";
  if (/renderToStaticMarkup|renderToString|createRoot\(|@testing-library|new JSDOM|from ['"]jsdom|happy-dom/.test(t)) return "RENDER";
  // Product code imported from src/ and run is behaviour. A scanner imported from scripts/ that is pointed at source text is not: a test
  // that also reads src files with readFileSync and matches them is a structural guard (a ratchet, a naming rule) even when it imports a helper.
  const runsProduct = /(?:from|import\()\s*['"](?:\.\.\/)+src\/[^'"]+\.(?:m?js|jsx)['"]|require\(['"](?:\.\.\/)+src\/[^'"]+['"]\)/.test(t);
  const runsScript = /(?:from|import\()\s*['"](?:\.\.\/)+scripts\/[^'"]+\.(?:m?js|jsx)['"]|require\(['"](?:\.\.\/)+scripts\/[^'"]+['"]\)/.test(t);
  const readsSource = /readFileSync\([^\n]*(?:\bsrc\/|\.\.\/src\/|public-reading-deploy\/)/.test(t);
  if (runsProduct) return "FUNCTION";
  if (runsScript && !readsSource) return "FUNCTION";
  if (/\bspawnSync\(|\bexecFileSync\(|\bexecSync\(/.test(t) && /node['"],\s*\[?['"]scripts\//.test(t)) return "FUNCTION";
  return "STRUCTURAL";
}

// Domain table. `files` routes a changed file to the domain; `min` is the weakest evidence kind that proves behaviour for it;
// `owners` are the existing contracts that govern it (cited, not copied); `hint` names tests that already exist in the repository.
export const DOMAINS = Object.freeze({
  design: { he: "עיצוב", files: [/^src\/.*\.(jsx|css)$/, /^SOD1820_DESIGN_CONTRACT_V2/], min: "RENDER", owners: ["SOD1820_DESIGN_CONTRACT_V2", "canonical_ui_components_law"], hint: "test/*browser*, Mobile + Accessibility Acceptance" },
  colors: { he: "צבעים", files: [/^src\/.*\.css$/, /palette|colors?2029|royal2029/i], min: "FUNCTION", owners: ["canonical_colors_law", "worlds_color_law"], hint: "בדיקות פלטה וניגודיות" },
  buttons: { he: "כפתורים", files: [/^src\/.*\.(jsx|css)$/], min: "RENDER", owners: ["canonical_ui_components_law"], hint: "button-family-guard הוא ratchet מבני; נדרש גם מסלול לחיצה מוכח" },
  english: { he: "אנגלית", files: [/^src\/(?:lib|i18n|locales)\/.*(?:en|i18n|translat|locale)/i, /english|translation|i18n|\/en[-_/]/i], min: "FUNCTION", owners: ["content_translation_law"], hint: "בדיקות תרגום ושפת תשתית" },
  seo: { he: "SEO", files: [/^public-reading-deploy\//, /sitemap|robots|canonical|seo|route-legitimacy|index-review|\bhead2029/i], min: "FUNCTION", owners: ["traffic_intelligence_law"], hint: "route-seo-decision-2029 ובדיקות sitemap/robots" },
  research: { he: "מחקר", files: [/^src\/lib\/(?:research|els|gematria)/, /^src\/.*(?:research|els)[A-Z\w-]*\.(?:jsx?|mjs)$/], min: "FUNCTION", owners: ["research_workspace_law", "els_single_engine_law", "gematria_engine_law"], hint: "מנוע קנוני וחוזי חישוב" },
  permissions: { he: "הרשאות", files: [/^supabase\//, /AuthContext|isAdmin|\bRLS\b|policy|permission|admin2029|\/2029\/control|\/2029\/me\//i], min: "FUNCTION", owners: ["identity_architecture_law", "work_log_authority_law"], hint: "security-sql-contracts, auth-browser-acceptance-2029" },
  speed: { he: "מהירות", files: [/Sod2029Shell|SystemFrame2029|App2029\.jsx|^index\.html$|vite\.config|fonts?-?2029|postArticleDocument2029/i], min: "FUNCTION", owners: ["experience_governance_foundation_v1_law"], hint: "test-2029-shell-budget, perf-contracts-2029" },
  number: { he: "דף המספר", files: [/number2029|numberLiving|numberCore|\/number\//i, /^src\/pages\/Number/], min: "RENDER", owners: ["number_page_law", "big_number"], hint: "Mobile + Accessibility Acceptance על /entity-hub-preview/number/1237" },
  world: { he: "עולם", files: [/world2029|worldComposition|world-library|\/world\//i, /^src\/pages\/World/], min: "RENDER", owners: ["worlds_color_law", "reality_graph_law"], hint: "m0d-world-candidate-visible" },
});

export function domainsOfFiles(files) {
  const hit = {};
  for (const f of files || []) for (const [id, d] of Object.entries(DOMAINS)) if (d.files.some(re => re.test(f))) (hit[id] ||= []).push(f);
  return hit;
}

// ── 1. Surface: the action map against the baseline ───────────────────────────────────────────────────────────────────────
export function sectionSurface(actionMap, section) {
  const routes = (actionMap?.routes || []).filter(r => r.section === section);
  const uniq = xs => [...new Set(xs)].sort();
  return {
    routes: uniq(routes.map(r => r.path)),
    rpcs: uniq(routes.flatMap(r => r.rpcs || [])),
    writes: uniq(routes.flatMap(r => r.writes || [])),
    labels: uniq(routes.flatMap(r => r.buttons || [])),
  };
}
export const SURFACE_KINDS = Object.freeze([["routes", "נתיב"], ["rpcs", "RPC"], ["writes", "כתיבה לטבלה"], ["labels", "תווית כפתור"]]);
// `retired` in the baseline lists items ZURIEL decided to remove: { kind, item, decision } where decision is a work_log row id.
export function surfaceRegressions(actionMap, baseline) {
  const out = [];
  for (const [section, base] of Object.entries(baseline?.sections || {})) {
    const cur = sectionSurface(actionMap, section);
    for (const [k, he] of SURFACE_KINDS) {
      const retired = new Set((baseline.retired || []).filter(r => r.kind === k && r.section === section && /[0-9a-f]{8}-[0-9a-f]{4}-/i.test(r.decision || "")).map(r => r.item));
      for (const item of base[k] || []) if (!cur[k].includes(item) && !retired.has(item)) out.push({ section, kind: k, he, item });
    }
  }
  return out;
}

// ── 2. Evidence: the closing block against the domains the task touched ───────────────────────────────────────────────────
const CAP_LINE = /^\s*[-*]?\s*שימור יכולות\s*:\s*(.+?)\s*$/gm;
const CAP_FULL = /^([a-z]+)\s*[·|]\s*(PRESERVED|CHANGED|NOT_APPLICABLE)\((.+)\)$/;
const PATHS = /(?:test|tests|scripts|\.github|qa)\/[\w./@-]*[\w-]/g;
export function parseCapabilityLines(text) {
  return [...String(text || "").matchAll(CAP_LINE)].map(m => { const full = m[1].trim().match(CAP_FULL); return full ? { domain: full[1], status: full[2], detail: full[3], raw: m[1] } : { malformed: true, raw: m[1] }; });
}
export function capabilityGate(text, { files = null, readFile = null, fileExists = null, actionMap = null, baseline = null } = {}) {
  const problems = [], notes = [];
  const lines = parseCapabilityLines(text);
  for (const l of lines.filter(l => l.malformed)) problems.push(`שורת שימור יכולות לא תקינה: "${l.raw.slice(0, 70)}" (נדרש: שימור יכולות: <תחום> · PRESERVED|CHANGED|NOT_APPLICABLE(<פירוט>))`);
  const hit = domainsOfFiles(files);
  if (files === null) notes.push("רשימת הקבצים ששונו לא נקראה: תחולת תחומים לא נבדקה");
  for (const [id, touched] of Object.entries(hit)) {
    const d = DOMAINS[id], mine = lines.filter(l => l.domain === id);
    if (!mine.length) { problems.push(`נגעת בתחום ${d.he} (${touched[0]}${touched.length > 1 ? ` ועוד ${touched.length - 1}` : ""}): חסרה שורת שימור יכולות. ראיה התנהגותית מ־${KINDS[rank(d.min)]} ומעלה (${d.hint})`); continue; }
    for (const l of mine) {
      if (l.status === "NOT_APPLICABLE") { problems.push(`${d.he}: NOT_APPLICABLE אינו תקף כשנגעת בקובצי התחום (${touched[0]})`); continue; }
      const tests = [...new Set(l.detail.match(PATHS) || [])];
      if (!tests.length) { problems.push(`${d.he}: ${l.status} בלי נתיב של בדיקה`); continue; }
      if (l.status === "CHANGED" && !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(l.detail)) { problems.push(`${d.he}: CHANGED בלי מזהה שורת יומן של החלטת ZURIEL`); continue; }
      if (!readFile) { notes.push(`${d.he}: סוג הבדיקה לא נקרא (אין גישה לקבצים)`); continue; }
      const found = tests.map(p => ({ p, text: readFile(p) })).filter(x => x.text != null);
      if (!found.length) { problems.push(`${d.he}: הבדיקה שצוינה לא נמצאה במאגר (${tests[0]})`); continue; }
      const best = found.map(x => ({ p: x.p, kind: evidenceKind(x.text) })).sort((a, b) => rank(b.kind) - rank(a.kind))[0];
      if (rank(best.kind) < rank(d.min)) problems.push(`${d.he}: ${best.p} הוא ${best.kind} (קורא טקסט מקור) ואינו מוכיח התנהגות; נדרש ${d.min} ומעלה`);
      else notes.push(`${d.he}: ${best.p} · ${best.kind}`);
    }
  }
  if (actionMap && baseline) {
    const reg = surfaceRegressions(actionMap, baseline);
    for (const r of reg.slice(0, 6)) problems.push(`שימור יכולות (${r.section}): ${r.he} "${r.item}" נעלם ממפת הפעולות ואין החלטת ZURIEL ברשימת retired`);
    if (reg.length > 6) problems.push(`ועוד ${reg.length - 6} פריטי יכולת שנעלמו`);
  }
  return { problems, notes, domains: Object.keys(hit), lines };
}
