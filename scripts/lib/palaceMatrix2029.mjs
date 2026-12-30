// Acceptance matrix of the whole palace (ZURIEL 337, 30.12.2026), part of the capability guard (package 3): mode `matrix` of
// scripts/royal-parity-2029.mjs and the last tests of test/royal-parity-337.test.mjs. It adds no list of its own to keep: rooms come from the
// routes of docs/site-action-map-2029.json, actions from the same map, scenarios from qa/site-e2e-families.json, cipher abilities from
// docs/els-capability-register.json. acceptance-matrix.json holds only what those do not say: what is proven in each room, what is still
// open, and in which package of the main plan every ability, old or future, is closed.
//
//   node scripts/royal-parity-2029.mjs matrix            what is open, by room and by domain
//   node scripts/royal-parity-2029.mjs matrix --render   writes ACCEPTANCE_MATRIX.md from the json
//
// The format of a proof, said once: a proven cell names each proof as `file · exact title`, one test of one file. The file is a node or
// Playwright test, and the title is the one it declares (the part a template fills at run time may be written as it runs); for a plain check
// that declares no tests, the title is the words of the line it prints when it passes. A skip is not a pass and a mention is not a run: the
// guard reads the commands of the workflows (test/helpers/nodeRuns337.mjs), and the two runs fail when a named title skipped or never ran.
// An ability names what carries it: `keep` holds code files and addresses, `census` holds entries of the existing censuses by id,
// `action:<id>` of the action map and `cipher:<id>` of the cipher register. `shared` is the one place that says a test holds for more rooms
// than its source names: by the list it walks, or by a written reason. `review` of a room is its independent review before it is accepted (roomReview2029.mjs).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { nodeRuns, startedByWorkflows, titlePattern, workflowCommands } from "../../test/helpers/nodeRuns337.mjs";
import { reviewProblems, reviewSection } from "./roomReview2029.mjs";

const DIR = "docs/reviews/royal-unified-preview-20261217";
export const MATRIX_FILE = `${DIR}/acceptance-matrix.json`;
export const MATRIX_DOC = `${DIR}/ACCEPTANCE_MATRIX.md`;
export const CELL_STATES = { proven: "הוכח", "present-unproven": "קיים, טרם הוכח", gap: "חסר", "not-applicable": "לא רלוונטי" };
export const ABILITY_STATES = { live: "בקוד החי", weaker: "קיים וחלש יותר", locked: "קיים ונעול", gone: "נעלם", partial: "חלקי", branch: "בענף", planned: "עתידי", paused: "מושהה", unknown: "לא נמצא בקוד", closed: "לא חוזר" };
export const PLAN_FILE = "docs/2029-implementation-dependency-plan-v1.md";
const PLAN_SECTION = "unified-palace-20261230";
const DECISION = /^([0-9a-f]{8}|Design V2 §)/i;
// How much of an ability is in the code. A state further down is weaker, and the four at the top say that code carries it today.
const RANK = { live: 0, weaker: 1, locked: 1, partial: 1, branch: 2, planned: 2, paused: 2, gone: 3, unknown: 3, closed: 3 };
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** One proof of a cell: `file · exact title`. */
export function evidenceOf(entry) {
  const [file, ...title] = String(entry).split(" · ");
  return title.length ? { file, title: title.join(" · ") } : { file: file.split(/[:#\s]/)[0], title: "" };
}
/** The titles the proven cells name, by file: what the two runs must see pass. */
export function evidenceTitles(root = process.cwd()) {
  const titles = new Map(), matrix = JSON.parse(fs.readFileSync(path.join(root, MATRIX_FILE), "utf8"));
  for (const room of matrix.rooms) for (const c of Object.values(room.cells)) if (c.state === "proven") for (const e of c.evidence || []) {
    const { file, title } = evidenceOf(e); if (title) titles.set(file, [...new Set([...(titles.get(file) || []), title])]);
  }
  return titles;
}
const TEST_FILE = /['"]node:test['"]|@playwright\/test/;
/** The tests a file declares, also a test inside a test (`t.test`). `needs` are the variables without which a test skips itself: its `skip`
 *  leads, by the file's own names, to a bare read of the environment. `off` is a test that is declared as skipped or as a todo. */
export function titlesIn(source) {
  // A value may go on to the next line, when that line opens with an operator.
  const set = new Map([...source.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*([^;\n]+(?:\n\s*(?:\|\||&&|\?\?|[?:.+])[^;\n]*)*)/g)].map((hit) => [hit[1], hit[2].replace(/\s+/g, " ").trim()]));
  const needs = (text, seen = new Set()) => [...text.matchAll(/process\.env\.(\w+)\s*(?![\w|?]|\s*\|\||\s*\?\?)|\b([A-Za-z_$][\w$]*)\b/g)].flatMap(([, direct, name]) => {
    if (direct) return [direct]; if (seen.has(name) || !set.has(name)) return []; seen.add(name);
    const value = set.get(name), bare = /^process\.env\.(\w+)$/.exec(value); return bare ? [bare[1]] : needs(value, seen);
  });
  // A file may declare its tests through a helper of its own, `const run = (name, fn) => test(name, { skip }, ...)`: the helper's options are theirs.
  const helpers = new Map([...source.matchAll(/\bconst\s+(\w+)\s*=\s*\(\s*(\w+)[^)]*\)\s*=>\s*(?:test|it)\(\s*\2\s*,\s*(?:\{([^}]*)\})?/g)].map((hit) => [hit[1], hit[3] || ""]));
  const declared = new RegExp(`(?<![.\\w$])(?:t\\.)?(test|it|describe${[...helpers.keys()].map((name) => `|${name}`).join("")})((?:\\.\\w+)*)\\(\\s*(['"\`])((?:\\\\.|(?!\\3)[^\\\\])*)\\3`, "g");
  return [...source.matchAll(declared)].map((hit) => {
    const title = hit[4].replace(/\\(.)/g, "$1"), after = source.slice(hit.index + hit[0].length, hit.index + hit[0].length + 600);
    const options = helpers.get(hit[1]) ?? /^\s*,\s*\{([^}]*)\}/.exec(after)?.[1] ?? "", skip = /\bskip\b(?:\s*:\s*([^,}]+))?/.exec(options);
    const always = /\.(skip|todo)\b/.test(hit[2]) || /\btodo\s*:/.test(options) || /^(true\b|['"`])/.test(skip?.[1]?.trim() || "");
    return { title, pattern: titlePattern(title), needs: [...new Set(needs(skip ? skip[1] || "skip" : ""))], off: always };
  });
}

/** The tests and checks that really run: started by a command of a workflow, on the weekly browser list, or in the preservation run of this guard.
 *  `commands(file)` are the commands that start it, each with its name pattern and the variables it is given. */
export function readRuns(root = process.cwd()) {
  const at = pathToFileURL(`${root}/`), commands = workflowCommands(at), started = startedByWorkflows(at), here = new Set(nodeRuns(at));
  const weekly = new Set(JSON.parse(fs.readFileSync(path.join(root, "test/browser-runs-337.json"), "utf8")).weekly);
  const helper = (name) => commands.filter((c) => c.line.includes(name)).map((c) => ({ ...c, pattern: null }));
  // A workflow is a proof only for the tests it writes and runs itself: what stands in its own commands. A mention of it anywhere proves nothing.
  const own = (file) => (file.startsWith(".github/workflows/") ? commands.filter((c) => `.github/workflows/${c.flow}` === file).map((c) => c.line).join("\n") : null);
  const runs = (file) => fs.existsSync(path.join(root, file)) && (own(file) !== null ? TEST_FILE.test(own(file)) : weekly.has(file) || here.has(file) || started.includes(file));
  runs.source = own;
  runs.commands = (file) => { const named = commands.filter((c) => c.line.includes(file));
    return named.length ? named : weekly.has(file) ? helper("test/helpers/browserRuns337.mjs") : here.has(file) ? helper("test/helpers/nodeRuns337.mjs") : [{ env: [], pattern: null }]; };
  return runs;
}

/** Everything the matrix is checked against, each from the file that owns it. */
export async function matrixSources({ base = "origin/main", root = process.cwd() } = {}) {
  const texts = new Map(), read = (f) => { if (!texts.has(f)) texts.set(f, fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), "utf8") : null); return texts.get(f); };
  const map = JSON.parse(read("docs/site-action-map-2029.json"));
  const { readJsonAt } = await import("../royal-parity-census-2029.mjs"); const addresses = new Set(map.routes.map((r) => r.path));
  return { map, scenarios: JSON.parse(read("qa/site-e2e-families.json")), cipher: JSON.parse(read("docs/els-capability-register.json")), runs: readRuns(root), plan: read(PLAN_FILE), read,
    exists: (f) => addresses.has(f) || fs.existsSync(path.join(root, f)), before: base ? readJsonAt(base, MATRIX_FILE) : null };
}
export function matrixSummary(m) {
  const cells = m.rooms.flatMap((r) => Object.values(r.cells)); const by = (list, states) => Object.keys(states).map((s) => [s, list.filter((x) => x.state === s).length]).filter(([, n]) => n).map(([s, n]) => `${s} ${n}`).join(" · ");
  return `matrix: ${m.rooms.length} rooms x ${Object.keys(m.domains).length} domains: ${by(cells, CELL_STATES)}\nabilities ${m.abilities.length}: ${by(m.abilities, ABILITY_STATES)}`;
}

// An address as a test writes it: after a quote, a template value or an origin, and ended. Where the route has a parameter any value stands, also one
// that the test adds to the text. The root is "/" alone, and not the "/" that a text is cut or joined by. An address that is only a parameter
// ("/:slug") is any word at all, so no text names it: a test that opens one says so in `shared`.
const START = "(?:['\"`}]|://[^/\\s'\"`]+)", END = "(?=['\"`?#\\s)\\\\]|\\$\\{|$)", CUTS = "split|join|endsWith|startsWith|indexOf|lastIndexOf|includes|replace|replaceAll";
function addressIn(route) {
  if (route === "*") return (text) => /['"`]\*['"`]/.test(text);
  if (route === "/") return (text) => new RegExp(`(?<!\\b(?:${CUTS})\\(\\s*)['"\`]/(?:[?#]|['"\`](?!\\s*\\+))|(?:\\}|://[^/\\s'"\`]+)/${END}`, "m").test(text);
  const parts = route.split("/").slice(1); if (parts.every((part) => part.startsWith(":"))) return () => false;
  const mark = new RegExp(`${START}/${parts.map((part) => (part.startsWith(":") ? "(?:[^/'\"`\\s?#)]+|['\"`]\\s*\\+)" : part === "*" ? "[^'\"`\\s?#)]*" : escape(part))).join("/")}${END}`, "m");
  return (text) => mark.test(text);
}
const samePage = (a, b) => a.replace(/\?.*$/, "").replace(/:\w+/g, ":") === b.replace(/\?.*$/, "").replace(/:\w+/g, ":");
/** What the plan section of the palace names: its scenarios by id, and its measures by label. */
function planNames(plan) {
  const from = plan.indexOf(`<a id="${PLAN_SECTION}"></a>`), next = plan.indexOf('<a id="', from + 1), section = from < 0 ? "" : plan.slice(from, next < 0 ? undefined : next);
  const measures = /#### מדדי ההצלחה\n(?:(?!####)[^\n]*\n)*?([^\n]* · [^\n]*)\n/.exec(section)?.[1] || "";
  return { scenarios: [...new Set([...section.matchAll(/`(S\d+)`/g)].map((hit) => hit[1]))], measures: measures.split(" · ").map((label) => label.replace(/\.$/, "").trim()).filter(Boolean) };
}

export function matrixProblems(matrix, { map, scenarios, cipher = { capabilities: [] }, runs, plan = "", exists = () => true, read = () => null, before = null }) {
  const out = []; const say = (where, what) => { out.push(`${where}: ${what}`); };
  const domains = Object.keys(matrix.domains || {}); const seen = new Set();
  const inPlan = (row) => (Number.isInteger(row.package) && row.package >= 1 && row.package <= 21) || /^G[4-7]$/.test(row.package);
  // A decision is one the main plan records, by its id. A row of one repeated character is a placeholder.
  const recorded = (id) => DECISION.test(id || "") && !/^(.)\1{7}$/.test(id) && plan.includes(id);
  const OWNER = (d) => d?.approvedBy === "ZURIEL" && /^[0-9a-f]{8}$/i.test(String(d.decisionId || "")) && recorded(d.decisionId);
  const decided = (key) => OWNER(matrix.decisions?.[key]);
  const addresses = new Set(map.routes.map((r) => r.path));

  // Evidence belongs to its room: the test names one of the room's addresses or actions. Where it does not, `shared` says for which domains it
  // is a proof and where: in the rooms of the list it walks, in the rooms it names, or (neither) in every room.
  const shared = matrix.shared || {}, leaned = new Set(), rooms = new Map((matrix.rooms || []).map((r) => [r.id, r]));
  const shownAt = (room) => (room.at && room.at !== "frame" ? rooms.get(room.at)?.routes || [] : room.routes);
  const naming = (room) => { const own = shownAt(room);
    const actions = room.at === "frame" ? [...map.frame_actions, ...map.page_actions.filter((a) => !a.page)] : map.page_actions.filter((a) => a.page && own.some((route) => samePage(a.page, route)));
    const marks = [...own.map(addressIn), ...actions.map((a) => { const id = new RegExp(`(?<![\\w.-])${escape(a.id)}(?![\\w-])`); return (text) => id.test(text); })];
    return (text) => marks.some((mark) => mark(text)); };
  const listed = (ref) => { const [file, key] = ref.split("#"), text = read(file); try { return key && text ? JSON.stringify(JSON.parse(text)[key], null, 1) : text; } catch { return null; } };
  const sources = new Map(), sourceOf = (file) => { if (!sources.has(file)) { const text = runs.source?.(file) ?? read(file) ?? ""; sources.set(file, { text, titles: TEST_FILE.test(text) ? titlesIn(text) : null }); } return sources.get(file); };
  const proof = (room, d, names, entry) => {
    const at = `${room.id} / ${d}`, { file, title } = evidenceOf(entry);
    if (!runs(file)) return say(at, `${file} does not exist or does not run`);
    if (!title) return say(at, `"${entry}" names no test: write file · exact title`);
    const { text, titles } = sourceOf(file), found = titles ? titles.find((t) => t.title === title) || titles.find((t) => t.pattern.test(title)) : text.includes(title) && { needs: [] };
    if (!found) return say(at, `${file} has no test called "${title}"`);
    if (found.off) return say(at, `${file} declares "${title}" as skipped or as a todo`);
    const commands = runs.commands?.(file) || [{ env: [], pattern: null }], reach = commands.filter((c) => !c.pattern || new RegExp(c.pattern).test(title));
    if (!reach.length) return say(at, `${file} is started with the name pattern '${commands[0].pattern}', which leaves "${title}" out`);
    const missing = found.needs.filter((name) => !reach.some((c) => c.env.includes(name)));
    if (missing.length) return say(at, `"${title}" needs ${missing.join(", ")}, which no run of ${file} provides`);
    if (names(text)) return;
    const decision = shared[entry]; leaned.add(entry);
    if (!decision) return say(at, `${file} is not about this room: it names none of its addresses or actions, and \`shared\` does not say that it holds here`);
    if (!decision.domains?.includes(d)) return say(at, `\`shared\` says ${file} for ${(decision.domains || []).join(", ") || "no domain"}, not for ${d}`);
    if (decision.list ? !names(listed(decision.list) || "") : decision.rooms && !decision.rooms.includes(room.id)) say(at, decision.list ? `${file} walks ${decision.list}, which does not hold this room` : `\`shared\` says ${file} for ${decision.rooms.join(", ")}, not for this room`);
  };

  const home = new Map();
  for (const room of matrix.rooms || []) {
    if (seen.has(room.id)) say(room.id, "the room appears twice"); seen.add(room.id);
    for (const route of room.routes) { if (home.has(route)) say(route, "the address is in two rooms"); else if (!addresses.has(route)) say(route, "is not an address of the map"); home.set(route, room.id); }
    // A room with no address of its own says in `at` where it is shown: "frame", or the room whose addresses show it. Nothing can be parked there.
    if (room.at && room.routes.length) say(room.id, `is shown at ${room.at} and holds addresses of its own`);
    if (room.at ? room.at !== "frame" && !shownAt(room).length : !room.routes.length) say(room.id, room.at ? `is shown at ${room.at}, which is not a room with addresses` : "has no address and does not say where it is shown");
    const names = naming(room);
    for (const d of new Set([...domains, ...Object.keys(room.cells)])) {
      const c = room.cells[d], at = `${room.id} / ${d}`;
      if (!c || !matrix.domains[d]) { say(at, c ? "unknown domain" : "empty cell"); continue; }
      if (!CELL_STATES[c.state]) say(at, `unknown state ${c.state}`);
      if (!String(c.note || "").trim()) say(at, "no words on what is there or missing");
      if (c.state === "proven") {
        if (!c.evidence?.length) say(at, "proven without evidence");
        for (const e of c.evidence || []) proof(room, d, names, e);
      } else if (c.state !== "not-applicable" && !inPlan({ package: c.package ?? matrix.domains[d].package })) say(at, "open with no package of the main plan");
    }
  }
  for (const r of map.routes) if (!home.has(r.path)) say(r.path, "an address without a room");
  for (const [entry, decision] of Object.entries(shared)) {
    if (!leaned.has(entry)) say(entry, "no proven cell leans on it");
    if (!(decision.why?.length > 20)) say(entry, "says in too few words why it is a proof there");
    for (const d of decision.domains || []) if (!matrix.domains[d]) say(entry, `unknown domain ${d}`);
    for (const id of decision.rooms || []) if (!rooms.has(id)) say(entry, `unknown room ${id}`);
    if (decision.list && listed(decision.list) === null) say(entry, `${decision.list} does not exist`);
  }

  // The censuses on main: an action of the map, a cipher ability of the register. `true` when it is in use today.
  const census = new Map([...[...map.frame_actions, ...map.page_actions].map((a) => [`action:${a.id}`, !a.closed]), ...cipher.capabilities.map((c) => [`cipher:${c.id}`, c.disposition === "LIVE"])]);
  const ids = new Map(); const known = new Set(scenarios.families.flatMap((f) => f.scenarios.map((s) => s.id)));
  for (const a of matrix.abilities || []) {
    if (ids.has(a.id)) say(a.id, "the ability appears twice"); ids.set(a.id, a);
    if (!ABILITY_STATES[a.state]) say(a.id, `unknown state ${a.state}`);
    if (!String(a.name || "").trim()) say(a.id, "no name");
    if (a.state !== "closed") { if (!inPlan(a)) say(a.id, "no package of the main plan"); }
    else if (!DECISION.test(a.decisionId || "")) say(a.id, "closed without a decision");
    else if (!recorded(a.decisionId)) say(a.id, `closed with ${a.decisionId}, which the main plan does not record`);
    if (a.plan && !plan.includes(`<a id="${a.plan}"></a>`)) say(a.id, `the plan has no place called ${a.plan}`);
    if (!a.plan && !a.accept) say(a.id, "nothing says what closes it");
    for (const file of a.keep || []) if (!exists(file)) say(a.id, `${file} is gone, and the ability with it`);
    for (const id of a.census || []) if (!census.has(id)) say(a.id, `unknown census entry ${id}`);
    // In the code by its state: a code file, an address or a census entry carries it. A style sheet alone carries nothing.
    const carried = (a.keep || []).some((file) => exists(file) && !/\.s?css$/.test(file)) || (a.census || []).some((id) => census.has(id));
    if (RANK[a.state] <= 1 && !carried) say(a.id, "is in the code and names no code file or census entry that carries it");
    const used = (a.census || []).find((id) => census.get(id)); if (used && RANK[a.state] > 1) say(a.id, `${a.state} here, yet ${used} is in use in its census`);
  }
  // A scenario leans on the end-to-end scenarios, or says in `untested` why it has no test yet and in which package it closes.
  for (const s of matrix.scenarios || []) {
    for (const id of s.uses || []) if (!known.has(id)) say(s.id, `unknown scenario ${id}`);
    if (!s.uses?.length && !(s.untested?.why?.length > 10 && inPlan(s.untested))) say(s.id, "uses nothing and does not say that it is not tested yet, and in which package it closes");
  }
  for (const m of matrix.measures || []) for (const k of ["label", "counts", "outOf", "source", "status"]) if (!m[k]) say(m.id, `no ${k}`);
  // The first version has no base on main, so it leans on the plan: every scenario and every measure the plan names is here.
  const named = planNames(plan);
  if (!named.scenarios.length) say(PLAN_FILE, "the plan no longer names the scenarios");
  if (!named.measures.length) say(PLAN_FILE, "the plan no longer names the measures");
  for (const id of named.scenarios) if (!(matrix.scenarios || []).some((s) => s.id === id)) say(id, "the plan names this scenario and the matrix has none");
  for (const label of named.measures) if (!(matrix.measures || []).some((m) => m.label && label.startsWith(m.label))) say(label, "the plan names this measure and the matrix has none");

  out.push(...reviewProblems(matrix, { recorded, before }));

  // Against the base nothing weakens silently: what was proven stays proven by the same tests, an address stays in its room, and an ability keeps
  // its state, its files and its census entries, unless ZURIEL decided so for exactly that item.
  for (const old of before?.rooms || []) {
    const now = matrix.rooms.find((r) => r.id === old.id); if (!now) { if (!decided(old.id)) say(old.id, "the room was dropped"); continue; }
    for (const route of old.routes) if (home.has(route) && home.get(route) !== old.id && !decided(route)) say(route, `moved from ${old.id} to ${home.get(route)}`);
    for (const [d, c] of Object.entries(old.cells)) {
      if (c.state !== "proven" || OWNER(now.cells[d]?.decision)) continue;
      if (now.cells[d]?.state !== "proven") say(`${old.id} / ${d}`, "was proven and no longer is");
      else for (const e of c.evidence || []) if (!now.cells[d].evidence?.includes(e)) say(`${old.id} / ${d}`, `the evidence "${e}" was removed`);
    }
  }
  for (const a of before?.abilities || []) {
    const now = ids.get(a.id); if (decided(a.id)) continue;
    if (!now) { say(a.id, "the ability was dropped from the list"); continue; }
    if (RANK[now.state] > RANK[a.state]) say(a.id, `was ${a.state} and is now ${now.state}`);
    for (const k of ["keep", "census"]) for (const x of a[k] || []) if (!now[k]?.includes(x)) say(a.id, `${x} was removed from ${k}`);
  }
  for (const s of before?.scenarios || []) {
    const now = (matrix.scenarios || []).find((x) => x.id === s.id); if (decided(s.id)) continue;
    if (!now) say(s.id, "the scenario was dropped"); else for (const id of s.uses || []) if (!now.uses?.includes(id)) say(s.id, `${id} was removed from uses`);
  }
  for (const m of before?.measures || []) if (!(matrix.measures || []).some((x) => x.id === m.id) && !decided(m.id)) say(m.id, "the measure was dropped");
  return out;
}

const cell = (c) => ({ proven: "●", "present-unproven": "◐", gap: "○", "not-applicable": "–" })[c.state];
const line = (v) => String(v || "").replace(/\s+/g, " ").replaceAll("|", "/").trim();
const code = (list) => (list || []).map((x) => `\`${x}\``).join(", ");
const shown = (entry) => { const { file, title } = evidenceOf(entry); return title ? `\`${file}\` · ${line(title)}` : `\`${file}\``; };
export function renderMatrix(m) {
  const d = Object.entries(m.domains); const count = (list, s) => list.filter((x) => x.state === s).length;
  const cells = m.rooms.flatMap((r) => Object.values(r.cells)); const out = [];
  out.push("# מטריצת השימור והקבלה של הארמון", "", "נוצר מתוך `acceptance-matrix.json` בפקודה `node scripts/royal-parity-2029.mjs matrix --render`. לא עורכים ביד.", "",
    m.about, "", `**תאים:** ${Object.entries(CELL_STATES).map(([s, t]) => `${t} ${count(cells, s)}`).join(" · ")}`, "",
    "● הוכח בבדיקה שרצה · ◐ קיים, טרם הוכח · ○ חסר · – לא רלוונטי", "",
    `| חדר | ${d.map(([, x]) => x.label).join(" | ")} |`, `|---|${d.map(() => ":-:|").join("")}`,
    ...m.rooms.map((r) => `| ${r.label} | ${d.map(([k]) => cell(r.cells[k])).join(" | ")} |`), "");
  const label = (id) => m.rooms.find((r) => r.id === id)?.label || id;
  out.push("## החדרים והכתובות שלהם", "", "| חדר | כתובות |", "|---|---|", ...m.rooms.map((r) => `| ${r.label} | ${r.at ? (r.at === "frame" ? "בכל כתובת: פעולות המסגרת" : `בכתובות של החדר ${label(r.at)}`) : ""}${code(r.routes)} |`), "");
  if (m.review) out.push(...reviewSection(m));
  out.push("## מה פתוח בכל חדר", "");
  for (const r of m.rooms) {
    const open = d.filter(([k]) => ["gap", "present-unproven"].includes(r.cells[k].state)); if (!open.length) continue;
    out.push(`### ${r.label}`, "", ...open.sort(([a], [b]) => (r.cells[b].state === "gap") - (r.cells[a].state === "gap")).map(([k, x]) => `- ${cell(r.cells[k])} **${x.label}** (חבילה ${r.cells[k].package ?? x.package}): ${line(r.cells[k].note)}`), "");
  }
  out.push("## מה הוכח בכל חדר, ובאיזו בדיקה", "", "כל ראיה היא קובץ ושם מדויק של בדיקה אחת בתוכו. בדיקה שדילגה או שלא רצה אינה ראיה.", "");
  for (const r of m.rooms) {
    const proven = d.filter(([k]) => r.cells[k].state === "proven"); if (!proven.length) continue;
    out.push(`### ${r.label}`, "", ...proven.map(([k, x]) => `- **${x.label}**: ${(r.cells[k].evidence || []).map(shown).join("; ")}`), "");
  }
  const sharedRows = Object.entries(m.shared || {});
  if (sharedRows.length) out.push("## בדיקות שאינן נוקבות בכתובת או בפעולה של החדר", "", "בדיקה כזאת היא ראיה רק בתחומים ובחדרים שכתובים כאן: לפי הרשימה שהיא עוברת עליה, לפי החדרים שנקבו, או בכל חדר.", "",
    "| בדיקה | תחומים | איפה | למה היא ראיה שם |", "|---|---|---|---|",
    ...sharedRows.map(([entry, x]) => `| ${shown(entry)} | ${(x.domains || []).map((id) => m.domains[id]?.label || id).join(", ")} | ${x.list ? `הרשימה \`${x.list}\`` : x.rooms ? x.rooms.map(label).join(", ") : "כל חדר"} | ${line(x.why)} |`), "");
  const list = (title, rows) => rows.length && out.push(`## ${title}`, "", "| מזהה | יכולת | מצב | חבילה | מה סוגר | נשען על |", "|---|---|---|---|---|---|",
    ...rows.map((a) => `| ${a.id} | ${line(a.name)} | ${ABILITY_STATES[a.state]} | ${a.package ?? `\`${a.decisionId}\``} | ${line(a.accept) || `[בתוכנית](../../../${PLAN_FILE}#${a.plan})`} | ${code([...(a.keep || []), ...(a.census || [])]) || "–"} |`), "");
  const titles = { tree: "גילוי לפני זהות: אותה דרך ואותו סדר לכל תורם", rooms: "סנכרון בין החדרים", legacy: "מנגנוני ההצלחה של לגאסי", "post-units": "יחידות גילוי מפוסטים", "": "החזון והיכולות, מהמסמכים ומהיומן" };
  for (const [from, title] of Object.entries(titles)) list(title, m.abilities.filter((a) => (titles[a.from] ? a.from : "") === from));
  if (m.scenarios?.length) out.push("## תרחישי שימוש מלאים", "", "| תרחיש | הצעדים | נבדק היום | נשען על |", "|---|---|---|---|",
    ...m.scenarios.map((s) => `| ${s.id} · ${s.label} | ${line(s.steps.join(" ← "))} | ${line(s.today)} | ${code(s.uses) || (s.untested ? `טרם נבדק, חבילה ${s.untested.package}: ${line(s.untested.why)}` : "–")} |`), "");
  if (m.measures?.length) out.push("## מדדי הצלחה", "", "| מדד | מה נספר | מתוך מה | מקור | מצב |", "|---|---|---|---|---|", ...m.measures.map((x) => `| ${x.label} | ${line(x.counts)} | ${line(x.outOf)} | ${line(x.source)} | ${line(x.status)} |`), "");
  return `${out.join("\n").trimEnd()}\n`;
}
