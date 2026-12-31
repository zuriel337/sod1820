// Acceptance matrix of the whole palace (ZURIEL 337, 30.12.2026), part of the capability guard (package 3): mode `matrix` of
// scripts/royal-parity-2029.mjs and the last tests of test/royal-parity-337.test.mjs. It adds no list of its own to keep: rooms come from the
// routes of docs/site-action-map-2029.json, actions from the same map, scenarios from qa/site-e2e-families.json, cipher abilities from
// docs/els-capability-register.json. acceptance-matrix.json holds only what those do not say: what is proven in each room, what is still
// open, and in which package of the main plan every ability, old or future, is closed.
//
//   node scripts/royal-parity-2029.mjs matrix            what is open, by room and by domain
//   node scripts/royal-parity-2029.mjs matrix --render   writes ACCEPTANCE_MATRIX.md from the json
//
// The format of a proof, said once: a cell names each proof as `file · exact title`, one test of one file. The file is a node or Playwright
// test, and the title is the one it declares; for a plain script the title is the words of the line in which it says that it passed. `proofs` is
// the register of them all: what each test really asserts (`proves`, one sentence), the rooms and domains it is a proof of (`cells`), every case it
// must pass when its title is a template (`cases`), and the job that runs it (`runs`). A test is evidence only for the cells written there: a proof
// that a cipher is saved is not a proof that a search stays private. Where the test does not name the room itself, `list` names the list of rooms it
// walks, or `why` says how it is about the room.
// A cell is proven only when every one of its proofs passed, in every case, on the head of acceptance-results.json (matrixResults2029.mjs). What
// failed, skipped or never ran stands in `waiting` with its reason, and the cell with it. A skip is not a pass and a mention is not a run.
// What was once required stays required, in a proven cell and in one that waits. `cases` is every case that the test's own source runs; no case, proof
// or cell that the base holds, that was in the matrix when it was measured, or that the ledger knows is given up without a decision to lower the cell.
// An ability names what carries it: `keep` holds code files and addresses, `census` holds entries of the existing censuses by id, `action:<id>` of
// the action map and `cipher:<id>` of the cipher register. `decisions` is the register of what ZURIEL decided: each decision holds only for the
// places in its `applies`, for its one action, and the plan writes it in the same words. `review` of a room is its independent review before it is
// accepted (roomReview2029.mjs).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { caseTitle, nodeRuns, saysPassed, startedByWorkflows, titlePattern, workflowCommands } from "../../test/helpers/nodeRuns337.mjs";
import { RESULTS_FILE, resultsOf, unasked, whyWaits } from "./matrixResults2029.mjs";
import { reviewProblems, reviewSection } from "./roomReview2029.mjs";

const DIR = "docs/reviews/royal-unified-preview-20261217";
export const MATRIX_FILE = `${DIR}/acceptance-matrix.json`;
export const MATRIX_DOC = `${DIR}/ACCEPTANCE_MATRIX.md`;
export const CELL_STATES = { proven: "הוכח", "present-unproven": "קיים, טרם הוכח", gap: "חסר", "not-applicable": "לא רלוונטי" };
export const ABILITY_STATES = { live: "בקוד החי", weaker: "קיים וחלש יותר", locked: "קיים ונעול", gone: "נעלם", partial: "חלקי", branch: "בענף", planned: "עתידי", paused: "מושהה", unknown: "לא נמצא בקוד", closed: "לא חוזר" };
export const PLAN_FILE = "docs/2029-implementation-dependency-plan-v1.md";
const PLAN_SECTION = "unified-palace-20261230";
/** What a decision of ZURIEL can do to a place of the matrix. */
export const DECISIONS = { accept: "לקבל", close: "לא להחזיר", pause: "להשהות", lower: "להוריד", drop: "להסיר", move: "להעביר" };
/** The head of the one table of the plan that holds the decisions, a row for each. */
const DECISION_TABLE = ["החלטה", "על מה", "פעולה", "יום", "חלה על", "הנוסח ביומן"];
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, SHA = /^[0-9a-f]{40}$/;
// How much of an ability is in the code. A state further down is weaker, and the four at the top say that code carries it today.
const RANK = { live: 0, weaker: 1, locked: 1, partial: 1, branch: 2, planned: 2, paused: 2, gone: 3, unknown: 3, closed: 3 };
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether the ledger still speaks of this tree. It names the head it was measured on, and holds while nothing changed since but the four files of
 *  the measurement itself. Anything else makes it old: that is said, in the command and on top of the page, and is not a failure, because another
 *  change may touch a test. `null` when that commit is not in this copy of the repository. */
export function matrixAge(results, matrix, root = process.cwd()) {
  let files; try { files = execFileSync("git", ["diff", "--name-only", results.head, "--"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean); } catch { return null; }
  const tests = new Set(Object.keys(matrix.proofs || {}).map((entry) => evidenceOf(entry).file)), changed = files.filter((file) => ![RESULTS_FILE, MATRIX_FILE, MATRIX_DOC, PLAN_FILE].includes(file));
  return { changed, tests: changed.filter((file) => tests.has(file)) };
}
const AGE = "**המדידה";
/** The page without its line on the age of the measurement, which is true for the moment the page was written and is not compared later. */
export const withoutAge = (page) => page.split("\n").filter((text) => !text.startsWith(AGE)).join("\n");

/** Whether a matrix may go to an acceptance. An old measurement stops it, and so does having nothing to compare with: what was given up is then not known. */
export const readyToAccept = (problems, age, { before, measured }) => !problems.length && age?.changed.length === 0 && Boolean(before || measured);

/** One proof of a cell: `file · exact title`. */
export function evidenceOf(entry) {
  const [file, ...title] = String(entry).split(" · ");
  return title.length ? { file, title: title.join(" · ") } : { file: file.split(/[:#\s]/)[0], title: "" };
}
/** Every title of the register by its file, with its cases, for the two runs: `needed` is one that a proven cell leans on, and must pass there. */
export function evidenceByFile(root = process.cwd()) {
  const files = new Map(), matrix = JSON.parse(fs.readFileSync(path.join(root, MATRIX_FILE), "utf8"));
  const needed = new Set(matrix.rooms.flatMap((room) => Object.values(room.cells)).filter((c) => c.state === "proven").flatMap((c) => c.evidence || []));
  for (const [entry, { cases }] of Object.entries(matrix.proofs || {})) { const { file, title } = evidenceOf(entry); files.set(file, [...(files.get(file) || []), { entry, title, cases, needed: needed.has(entry) }]); }
  return files;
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
    return { title, pattern: titlePattern(title), needs: [...new Set(needs(skip ? skip[1] || "skip" : ""))], off: always, at: hit.index, words: `${hit[3]}${hit[4]}${hit[3]}` };
  });
}

const MARK = "\0unknown", PLAIN = { Object, Array, String, Number, Math, JSON, Map, Set, undefined, NaN, encodeURIComponent, encodeURI };
/** Something that this guard does not know, such as an import: it can be passed on, and whatever is made of its words or its members carries the mark. */
const unknown = () => new Proxy(function () {}, { apply: unknown, construct: unknown, ownKeys: () => ["prototype", MARK], getOwnPropertyDescriptor: (target, key) => (key === MARK ? { value: MARK, enumerable: true, configurable: true } : Reflect.getOwnPropertyDescriptor(target, key)),
  get: (target, key) => { if (typeof key === "symbol") { if (key === Symbol.unscopables) return undefined; throw new Error("not known here"); } return key === "prototype" ? target.prototype : unknown(); } });
/** Whether a piece of a test file is whole. The engine itself is asked, so that strings, comments and patterns need no reading here. */
const whole = (text) => { try { return Boolean(new Function(`return async () => {${text}\n}`)); } catch { return false; } };
const casesRead = new Map();
/** Every title that a template of this file really runs as, from the lists that the loops around it walk; `null` when they cannot be read from the
 *  file alone. Nothing of the test runs: only its loops and the constants they name, and a list that depends on the environment is read both ways. */
export function casesIn(source, title) {
  const key = `${title}\n${source}`; if (!casesRead.has(key)) casesRead.set(key, readCases(source.replace(/\bimport\.meta\b/g, "import_meta"), title)); return casesRead.get(key);
}
function readCases(source, title) {
  const upTo = (from, mark, tail) => { for (let at = source.indexOf(mark, from); at >= 0 && at - from < 20000; at = source.indexOf(mark, at + 1)) if (whole(source.slice(from, at + 1) + tail)) return source.slice(from, at + 1); return null; };
  const loops = [...source.matchAll(/\bfor\s*\(\s*(?:const|let|var)\b/g)].map((hit) => hit.index), titles = new Set();
  for (const set of [undefined, "1"]) {
    const known = new Map(Object.entries({ ...PLAIN, process: { env: new Proxy({}, { get: () => set }) } }));
    const scope = new Proxy({}, { has: (_, name) => name !== "titles_", get: (_, name) => { if (name === Symbol.unscopables) return undefined; if (!known.has(name)) { known.set(name, unknown()); known.set(name, constant(name)); } return known.get(name); } });
    const run = (code, titles_) => new Function("scope_", "titles_", `with (scope_) { ${code} }`)(scope, titles_);
    const constant = (name) => { const from = new RegExp(`(?<![\\w$.])const\\s+${escape(name)}\\s*=(?!=)`).exec(source); if (!from) return unknown();
      const text = upTo(from.index, ";", "") ?? upTo(from.index, "\n", ""); try { return run(`return (${text.slice(from[0].length).replace(/;\s*$/, "")}\n);`); } catch { return unknown(); } };
    for (const { at, words } of titlesIn(source).filter((one) => one.title === title)) {
      // A loop is around the test when it is not whole before it, and is whole with it and the brackets that it opened.
      const around = loops.filter((from) => from < at && !whole(source.slice(from, at)) && [0, 1, 2, 3, 4].some((n) => whole(`${source.slice(from, at)}0${"}".repeat(n)}`))).map((from) => upTo(from, ")", ";"));
      if (!around.length) return null; const ran = [];
      try { run(`${around.join(" ")} titles_.push(${words});`, ran); } catch { return null; }
      if (!ran.length || ran.some((one) => one.includes(MARK))) return null; for (const one of ran) titles.add(one);
    }
  }
  return titles.size ? titles : null;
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
  const dateOf = (sha) => { try { return execFileSync("git", ["show", "-s", "--format=%cs", sha], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null; } catch { return null; } };
  const results = JSON.parse(read(RESULTS_FILE) || "null"), before = base ? readJsonAt(base, MATRIX_FILE) : null, measured = base && results?.head ? readJsonAt(results.head, MATRIX_FILE) : null;
  return { map, dateOf, scenarios: JSON.parse(read("qa/site-e2e-families.json")), cipher: JSON.parse(read("docs/els-capability-register.json")), runs: readRuns(root), plan: read(PLAN_FILE), read, results,
    exists: (f) => addresses.has(f) || fs.existsSync(path.join(root, f)), before, measured };
}
export function matrixSummary(m) {
  const cells = m.rooms.flatMap((r) => Object.values(r.cells)); const by = (list, states) => Object.keys(states).map((s) => [s, list.filter((x) => x.state === s).length]).filter(([, n]) => n).map(([s, n]) => `${s} ${n}`).join(" · ");
  return `matrix: ${m.rooms.length} rooms x ${Object.keys(m.domains).length} domains: ${by(cells, CELL_STATES)}\nabilities ${m.abilities.length}: ${by(m.abilities, ABILITY_STATES)}`;
}

// An address as a test writes it: after a quote, a template value or an origin, and ended. Where the route has a parameter any value stands, also one
// that the test adds to the text. The root is "/" alone, and not the "/" that a text is cut or joined by. An address that is only a parameter
// ("/:slug") is any word at all, so no text names it: a test that opens one says so in its `why`.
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

/** The rows of the plan's table of decisions, by id: what it says of each, column by column. */
function planDecisions(plan) {
  const rows = new Map(), cells = (text) => text.trim().replace(/^\||\|$/g, "").split("|").map((one) => one.trim()); let open = false;
  for (const text of plan.split("\n")) {
    if (!text.startsWith("|")) { open = false; continue; }
    const row = cells(text); if (row.join("|") === DECISION_TABLE.join("|")) { open = true; continue; } if (!open || row.every((one) => /^:?-+:?$/.test(one))) continue;
    const id = row[0].replaceAll("`", ""), [, subject, action, version, applies, quote] = row; rows.set(id, [...(rows.get(id) || []), row.length === DECISION_TABLE.length ? { subject, action, version, applies: [...applies.matchAll(/`([^`]+)`/g)].map((hit) => hit[1]), quote } : null]);
  }
  return rows;
}

/** `before` is the matrix of the base, and `measured` the one that stood on the head of the ledger. */
export function matrixProblems(matrix, { map, scenarios, cipher = { capabilities: [] }, runs, plan = "", exists = () => true, read = () => null, before = null, measured = null, results = null, dateOf }) {
  const out = []; const say = (where, what) => { out.push(`${where}: ${what}`); };
  const domains = Object.keys(matrix.domains || {}); const seen = new Set();
  const inPlan = (row) => (Number.isInteger(row.package) && row.package >= 1 && row.package <= 21) || /^G[4-7]$/.test(row.package);
  const addresses = new Set(map.routes.map((r) => r.path));

  const rooms = new Map((matrix.rooms || []).map((r) => [r.id, r])), proofs = matrix.proofs || {}, cited = new Set();

  // A decision holds for the places it names, for one action and one subject, all as the plan's own row says them. Nothing else opens a way.
  const decisions = matrix.decisions || {}, sound = new Set(), planned = planDecisions(plan);
  const lists = { ability: "abilities", scenario: "scenarios", measure: "measures", room: "rooms", review: "rooms" };
  const places = (target) => { const [kind, id, d] = target.split("/"); if (kind === "route") return true;
    return [matrix, before].some((m) => m?.[lists[kind]]?.some((x) => x.id === id)) && (d === undefined || (kind === "room" && Boolean(matrix.domains[d]))); };
  for (const [id, x] of Object.entries(decisions)) {
    const from = out.length, rows = planned.get(id) || [], row = rows.length === 1 ? rows[0] : null, meant = row && Object.keys(DECISIONS).find((action) => DECISIONS[action] === row.action);
    if (!UUID.test(id) || /^(.)\1{7}/.test(id)) say(`decision ${id}`, "is not the full id of a journal row");
    if (!(String(x.subject || "").trim().length >= 5)) say(`decision ${id}`, "does not say what was decided about");
    if (!DECISIONS[x.action]) say(`decision ${id}`, `${x.action} is not one of ${Object.keys(DECISIONS).join(", ")}`);
    if (!(SHA.test(x.version || "") || (x.action !== "accept" && /^\d{4}-\d\d-\d\d$/.test(x.version || "")))) say(`decision ${id}`, x.action === "accept" ? "accepts without naming the exact version" : "names neither a version nor the day it was given");
    if (!(String(x.quote || "").trim().length >= 10)) say(`decision ${id}`, "does not hold the words of the decision");
    if (!x.applies?.length) say(`decision ${id}`, "names no place that it holds for");
    for (const target of x.applies || []) if (!places(target)) say(`decision ${id}`, `${target} is not a place of the matrix`);
    if (!row) say(`decision ${id}`, rows.length > 1 ? `the plan writes it ${rows.length} times` : "the plan does not write it in its table of decisions");
    else {
      if (!meant) say(`decision ${id}`, `the plan writes the action "${row.action}", which is not one of ${Object.values(DECISIONS).join(", ")}`);
      else if (meant !== x.action) say(`decision ${id}`, `the plan says "${row.action}" (${meant}), and the register says ${x.action}`);
      if (row.subject !== x.subject) say(`decision ${id}`, `the plan is about "${row.subject}", and the register is not`);
      if (row.version !== x.version) say(`decision ${id}`, "the plan names another version or day");
      if (row.quote !== x.quote) say(`decision ${id}`, "the plan does not write it with these words");
      for (const target of x.applies || []) if (!row.applies.includes(target)) say(`decision ${id}`, `the plan does not say that it holds for ${target}`);
      for (const target of row.applies) if (!x.applies?.includes(target)) say(`decision ${id}`, `the plan also says that it holds for ${target}`);
    }
    // A row of the journal does not change, so neither does what it decided: another decision has another id.
    const was = before?.decisions?.[id]; if (was?.action && was.action !== x.action) say(`decision ${id}`, `was a decision to ${was.action}, and is now to ${x.action}`);
    if (out.length === from) sound.add(id);
  }
  /** Whether a decision of ZURIEL, by this id or by any, does one of these actions to this place, and to this version of it. */
  const ruled = (target, actions, { id = null, version = null } = {}) => Object.entries(decisions).some(([key, x]) => (id === null || key === id) && sound.has(key) && actions.includes(x.action) && x.applies.includes(target) && (version === null || x.version === version));

  // Evidence belongs to its cell: the register says which rooms and domains a test proves, and in what words.
  const shownAt = (room) => (room.at && room.at !== "frame" ? rooms.get(room.at)?.routes || [] : room.routes);
  const naming = (room) => { const own = shownAt(room);
    const actions = room.at === "frame" ? [...map.frame_actions, ...map.page_actions.filter((a) => !a.page)] : map.page_actions.filter((a) => a.page && own.some((route) => samePage(a.page, route)));
    const marks = [...own.map(addressIn), ...actions.map((a) => { const id = new RegExp(`(?<![\\w.-])${escape(a.id)}(?![\\w-])`); return (text) => id.test(text); })];
    return (text) => marks.some((mark) => mark(text)); };
  const listed = (ref) => { const [file, key] = ref.split("#"), text = read(file); try { return key && text ? JSON.stringify(JSON.parse(text)[key], null, 1) : text; } catch { return null; } };
  const sources = new Map(), sourceOf = (file) => { if (!sources.has(file)) { const text = runs.source?.(file) ?? read(file) ?? ""; sources.set(file, { text, titles: TEST_FILE.test(text) ? titlesIn(text) : null }); } return sources.get(file); };
  const proof = (room, d, names, entry, waits) => {
    const at = `${room.id} / ${d}`, { file, title } = evidenceOf(entry), claim = proofs[entry]; cited.add(`${entry}\n${at}`);
    if (!runs(file)) return say(at, `${file} does not exist or does not run`);
    if (!title) return say(at, `"${entry}" names no test: write file · exact title`);
    const { text, titles } = sourceOf(file), found = titles ? titles.find((t) => t.title === title) || titles.find((t) => t.pattern.test(title)) : text.includes(title) && { needs: [] };
    if (!found) return say(at, `${file} has no test called "${title}"`);
    if (found.off) return say(at, `${file} declares "${title}" as skipped or as a todo`);
    if (!titles && !saysPassed(title)) return say(at, `${file} is a plain script, and "${title}" does not say that it passed`);
    const commands = runs.commands?.(file) || [{ env: [], pattern: null }], reach = commands.filter((c) => !c.pattern || new RegExp(c.pattern).test(title));
    if (!reach.length) return say(at, `${file} is started with the name pattern '${commands[0].pattern}', which leaves "${title}" out`);
    const missing = found.needs.filter((name) => !reach.some((c) => c.env.includes(name)));
    if (missing.length) return say(at, `"${title}" needs ${missing.join(", ")}, which no run of ${file} provides`);
    if (titles && found.title !== title) return say(at, `"${title}" is one case of "${found.title}": name the test as it is declared, with every case`);
    if (!claim) return say(at, `\`proofs\` does not say what "${title}" proves`);
    if (!claim.cells?.[room.id]?.includes(d)) return say(at, `"${title}" is not a proof of this cell. What it proves: ${claim.proves}`);
    if (claim.list ? !names(listed(claim.list) || "") : !names(text) && !(claim.why?.length > 20)) return say(at, claim.list ? `${file} walks ${claim.list}, which does not hold this room` : `${file} names none of the addresses or actions of this room, and \`why\` does not say how it is about it`);
    const why = whyWaits(results, entry, claim.cases);
    if (!waits && why) say(at, `"${title}" is not proven on ${results?.head?.slice(0, 10) || "any head"}: ${why}`);
    if (waits && why && waits !== why) say(at, `"${title}" waits for another reason than the one written: ${why}`);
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
      if (c.state === "proven" && !c.evidence?.length) say(at, "proven without evidence");
      if (c.state === "proven" ? c.waiting : (c.evidence?.length && !c.waiting) || (c.waiting && c.state !== "present-unproven")) say(at, "only a cell that is present and unproven has proofs that wait, and it says which");
      for (const e of c.evidence || []) proof(room, d, names, e, "");
      for (const [e, why] of Object.entries(c.waiting || {})) proof(room, d, names, e, String(why || "-"));
      if (c.state !== "proven" && c.state !== "not-applicable" && !inPlan({ package: c.package ?? matrix.domains[d].package })) say(at, "open with no package of the main plan");
    }
  }
  for (const r of map.routes) if (!home.has(r.path)) say(r.path, "an address without a room");
  for (const [entry, claim] of Object.entries(proofs)) {
    const template = /\$\{[^}]*\}/.test(evidenceOf(entry).title);
    if (!(String(claim.proves || "").trim().length > 20)) say(entry, "does not say in a sentence what it proves");
    if (!String(claim.runs || "").trim()) say(entry, "does not say which job runs it");
    if (template !== Boolean(claim.cases?.length)) say(entry, template ? "is a template and names none of its cases" : "names cases, and its title is not a template");
    if (claim.cases && new Set(claim.cases).size !== claim.cases.length) say(entry, "names a case twice");
    // The test's own source says which cases there are.
    if (template && claim.cases?.length) {
      const { file, title } = evidenceOf(entry), { text, titles } = sourceOf(file), runs_ = titles && casesIn(text, title), asked = new Set(claim.cases.map((value) => caseTitle(title, value)));
      if (!runs_) say(entry, "its cases cannot be read from the source of the test: let a loop walk a list that is written in the file");
      for (const one of runs_ || []) if (!asked.has(one)) say(entry, `the test also runs as "${one}", and \`cases\` does not ask for it`);
      if (runs_) for (const one of asked) if (!runs_.has(one)) say(entry, `\`cases\` asks for "${one}", which the test does not run`);
    }
    if (claim.list && listed(claim.list) === null) say(entry, `${claim.list} does not exist`);
    if (!Object.keys(claim.cells || {}).length) say(entry, "is a proof of no cell");
    for (const [id, list] of Object.entries(claim.cells || {})) for (const d of list) {
      if (!rooms.has(id)) say(entry, `unknown room ${id}`); else if (!matrix.domains[d]) say(entry, `unknown domain ${d}`);
      else if (!cited.has(`${entry}\n${id} / ${d}`)) say(entry, `no cell leans on it at ${id} / ${d}`);
    }
  }

  // The censuses on main: an action of the map, a cipher ability of the register. `true` when it is in use today.
  const census = new Map([...[...map.frame_actions, ...map.page_actions].map((a) => [`action:${a.id}`, !a.closed]), ...cipher.capabilities.map((c) => [`cipher:${c.id}`, c.disposition === "LIVE"])]);
  const ids = new Map(); const known = new Set(scenarios.families.flatMap((f) => f.scenarios.map((s) => s.id)));
  for (const a of matrix.abilities || []) {
    if (ids.has(a.id)) say(a.id, "the ability appears twice"); ids.set(a.id, a);
    if (!ABILITY_STATES[a.state]) say(a.id, `unknown state ${a.state}`);
    if (!String(a.name || "").trim()) say(a.id, "no name");
    if (a.state !== "closed" && !inPlan(a)) say(a.id, "no package of the main plan");
    const act = { closed: "close", paused: "pause" }[a.state];
    if (a.state === "closed" && !a.decisionId) say(a.id, "closed without a decision");
    else if (a.decisionId && !(act && ruled(`ability/${a.id}`, [act], { id: a.decisionId }))) say(a.id, `${a.state} by ${a.decisionId}, which is not a decision to ${act || "do that"} for ability/${a.id}`);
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

  // What a decision closes, pauses or accepts says so itself, by the same id.
  for (const [id, x] of Object.entries(decisions)) for (const target of ["close", "pause", "accept"].includes(x.action) ? x.applies || [] : []) {
    const [kind, key] = target.split("/"), place = kind === "ability" ? ids.get(key) : kind === "review" ? rooms.get(key)?.review : null;
    if (place?.decisionId !== id) say(`decision ${id}`, `${target} does not lean on it`);
  }

  out.push(...reviewProblems(matrix, { ruled, before, dateOf }));

  // What was asked of a proof stays asked, against the base, against the matrix that was measured, and against the ledger. Only a decision to lower every
  // cell that leaned on it gives it up; none makes a case that failed into a pass (`resultsOf`).
  const bases = [before, measured].filter(Boolean), asks = (entry, cases) => (cases?.length ? cases : [""]).map((value) => caseTitle(evidenceOf(entry).title, value));
  const released = (entry) => { const cells = [matrix, ...bases].flatMap((m) => Object.entries(m.proofs?.[entry]?.cells || {}).flatMap(([id, list]) => list.map((d) => `room/${id}/${d}`))); return cells.length > 0 && cells.every((target) => ruled(target, ["lower"])); };
  for (const entry of new Set(bases.flatMap((m) => Object.keys(m.proofs || {})))) {
    if (!proofs[entry] || released(entry)) continue; const now = new Set(asks(entry, proofs[entry].cases));
    for (const one of new Set(bases.flatMap((m) => (m.proofs?.[entry] ? asks(entry, m.proofs[entry].cases) : [])))) if (!now.has(one)) say(entry, `the case "${one}" was required, and no longer is`);
  }
  for (const entry of Object.keys(results?.titles || {})) {
    if (released(entry)) continue; const known = `the ledger of ${String(results.head).slice(0, 10)}`;
    if (!proofs[entry]) say(entry, `${known} holds its result, and the register dropped it`);
    else for (const value of unasked(results, entry, proofs[entry].cases)) say(entry, `${known} knows the case "${caseTitle(evidenceOf(entry).title, value)}", and \`cases\` does not ask for it`);
  }
  const leans = (c) => [...(c?.evidence || []), ...Object.keys(c?.waiting || {})];
  for (const base of bases) for (const old of base.rooms) for (const [d, c] of Object.entries(old.cells)) {
    const now = rooms.get(old.id)?.cells[d]; if (ruled(`room/${old.id}/${d}`, ["lower"]) || (!rooms.has(old.id) && ruled(`room/${old.id}`, ["drop"]))) continue;
    if (base === before && c.state === "proven" && now?.state !== "proven") continue; // said below, by its state
    for (const e of leans(c)) if (!leans(now).includes(e)) { const text = `${old.id} / ${d}: the evidence "${e}" was removed`; if (!out.includes(text)) out.push(text); }
  }

  // Against the base nothing weakens silently: what was proven stays proven by the same tests, an address stays in its room, and an ability keeps
  // its state, its files and its census entries, unless ZURIEL decided so for exactly that item.
  for (const old of before?.rooms || []) {
    const now = matrix.rooms.find((r) => r.id === old.id); if (!now) { if (!ruled(`room/${old.id}`, ["drop"])) say(old.id, "the room was dropped"); continue; }
    for (const route of old.routes) if (home.has(route) && home.get(route) !== old.id && !ruled(`route/${route}`, ["move"])) say(route, `moved from ${old.id} to ${home.get(route)}`);
    for (const [d, c] of Object.entries(old.cells)) {
      if (c.state !== "proven" || ruled(`room/${old.id}/${d}`, ["lower"])) continue;
      if (now.cells[d]?.state !== "proven") say(`${old.id} / ${d}`, "was proven and no longer is");
    }
  }
  for (const a of before?.abilities || []) {
    const now = ids.get(a.id), place = `ability/${a.id}`; if (now ? ruled(place, ["lower", "close", "pause"]) : ruled(place, ["drop"])) continue;
    if (!now) { say(a.id, "the ability was dropped from the list"); continue; }
    if (RANK[now.state] > RANK[a.state]) say(a.id, `was ${a.state} and is now ${now.state}`);
    for (const k of ["keep", "census"]) for (const x of a[k] || []) if (!now[k]?.includes(x)) say(a.id, `${x} was removed from ${k}`);
  }
  for (const s of before?.scenarios || []) {
    const now = (matrix.scenarios || []).find((x) => x.id === s.id); if (ruled(`scenario/${s.id}`, [now ? "lower" : "drop"])) continue;
    if (!now) say(s.id, "the scenario was dropped"); else for (const id of s.uses || []) if (!now.uses?.includes(id)) say(s.id, `${id} was removed from uses`);
  }
  for (const m of before?.measures || []) if (!(matrix.measures || []).some((x) => x.id === m.id) && !ruled(`measure/${m.id}`, ["drop"])) say(m.id, "the measure was dropped");
  return out;
}

const cell = (c) => ({ proven: "●", "present-unproven": "◐", gap: "○", "not-applicable": "–" })[c.state];
const line = (v) => String(v || "").replace(/\s+/g, " ").replaceAll("|", "/").trim();
const code = (list) => (list || []).map((x) => `\`${x}\``).join(", ");
const ageLine = (results, age) => (!results ? `${AGE} חסרה:** אין תוצאות של שום ראש, ולכן דבר אינו מוכח.`
  : !age ? `${AGE}:** נעשתה על הראש \`${results.head}\`. הוא לא היה בעותק שבו נכתב הדף, ולכן לא נבדק אם היא עדכנית.`
    : age.changed.length ? `${AGE} ישנה:** נעשתה על הראש \`${results.head}\`. עד כתיבת הדף השתנו עוד ${age.changed.length} קבצים, בהם ${age.tests.length} קובצי בדיקה שהמטריצה נשענת עליהם. צריך לאסוף שוב.`
      : `${AGE} עדכנית:** נעשתה על הראש \`${results.head}\`. עד כתיבת הדף השתנו מאז רק התוצאות, המטריצה, הדף הזה והתוכנית.`);
function resultsSection(results) {
  if (!results) return [];
  return [`**התוצאות** נאספו ב־${results.collectedAt} מיומני הריצות של הראש הזה:`, "", "| ריצה | שער | משימות | סוף הריצה |", "|---|---|---|---|",
    ...Object.entries(results.runs).map(([id, run]) => `| \`${id}\` | ${run.workflow} | ${Object.entries(run.jobs).map(([job, end]) => `${job}: ${end}`).join(", ")} | ${run.conclusion} |`), ""];
}
const shown = (entry) => { const { file, title } = evidenceOf(entry); return title ? `\`${file}\` · ${line(title)}` : `\`${file}\``; };
export function renderMatrix(m, results = null, age = null) {
  const d = Object.entries(m.domains); const count = (list, s) => list.filter((x) => x.state === s).length;
  const cells = m.rooms.flatMap((r) => Object.values(r.cells)); const out = [];
  out.push("# מטריצת השימור והקבלה של הארמון", "", "נוצר מתוך `acceptance-matrix.json` בפקודה `node scripts/royal-parity-2029.mjs matrix --render`. לא עורכים ביד.", "",
    ageLine(results, age), "", m.about, "", ...resultsSection(results), `**תאים:** ${Object.entries(CELL_STATES).map(([s, t]) => `${t} ${count(cells, s)}`).join(" · ")}`, "",
    "● הוכח: כל בדיקה של התא עברה, בכל מקרה שלה, על הראש שלמעלה · ◐ קיים, טרם הוכח · ○ חסר · – לא רלוונטי", "",
    `| חדר | ${d.map(([, x]) => x.label).join(" | ")} |`, `|---|${d.map(() => ":-:|").join("")}`,
    ...m.rooms.map((r) => `| ${r.label} | ${d.map(([k]) => cell(r.cells[k])).join(" | ")} |`), "");
  const label = (id) => m.rooms.find((r) => r.id === id)?.label || id;
  out.push("## החדרים והכתובות שלהם", "", "| חדר | כתובות |", "|---|---|", ...m.rooms.map((r) => `| ${r.label} | ${r.at ? (r.at === "frame" ? "בכל כתובת: פעולות המסגרת" : `בכתובות של החדר ${label(r.at)}`) : ""}${code(r.routes)} |`), "");
  if (m.review) out.push(...reviewSection(m));
  out.push("## מה פתוח בכל חדר", "");
  for (const r of m.rooms) {
    const open = d.filter(([k]) => ["gap", "present-unproven"].includes(r.cells[k].state)); if (!open.length) continue;
    out.push(`### ${r.label}`, "", ...open.sort(([a], [b]) => (r.cells[b].state === "gap") - (r.cells[a].state === "gap")).map(([k, x]) => `- ${cell(r.cells[k])} **${x.label}** (חבילה ${r.cells[k].package ?? x.package}): ${line(r.cells[k].note)}${Object.entries(r.cells[k].waiting || {}).map(([entry, why]) => `<br>ממתין לבדיקה ${shown(entry)}: ${line(why)}`).join("")}`), "");
  }
  out.push("## מה הוכח בכל חדר, ובאיזו בדיקה", "", "כל ראיה היא קובץ ושם מדויק של בדיקה אחת בתוכו. בדיקה שדילגה או שלא רצה אינה ראיה.", "");
  for (const r of m.rooms) {
    const proven = d.filter(([k]) => r.cells[k].state === "proven"); if (!proven.length) continue;
    out.push(`### ${r.label}`, "", ...proven.map(([k, x]) => `- **${x.label}**: ${(r.cells[k].evidence || []).map(shown).join("; ")}`), "");
  }
  const where = (cells) => Object.entries(cells || {}).map(([id, list]) => `${label(id)} (${list.map((d) => m.domains[d]?.label || d).join(", ")})`).join("; ");
  const proofRows = Object.entries(m.proofs || {});
  if (proofRows.length) out.push("## מה כל בדיקה מוכיחה, ואיפה", "", "בדיקה היא ראיה רק בחדרים ובתחומים שכתובים כאן. ההצלחה נספרת לכל מקרה בנפרד.", "", "| בדיקה | מה היא מוכיחה | איפה | מקרים | התוצאה |", "|---|---|---|---|---|",
    ...proofRows.map(([entry, x]) => { const why = whyWaits(results, entry, x.cases), ran = [...new Set(resultsOf(results, entry, x.cases).map((one) => one.run).filter(Boolean))].map((run) => `${results.titles[entry] && Object.values(results.titles[entry]).find((one) => one.run === run).job} \`${run}\``).join(", ");
      return `| ${shown(entry)} | ${line(x.proves)}${x.why ? ` ${line(x.why)}` : ""}${x.list ? ` לפי הרשימה \`${x.list}\`.` : ""} | ${where(x.cells)} | ${(x.cases || []).map(line).join(" · ") || "–"} | ${why ? `${why}. רצה ב־${line(x.runs)}` : `עברה: ${ran}`} |`; }), "");
  const ruled = Object.entries(m.decisions || {});
  if (ruled.length) out.push("## ההחלטות שהמטריצה נשענת עליהן", "", "החלטה חלה רק על המקומות שכתובים לידה, ורק לפעולה אחת.", "", "| החלטה | על מה | פעולה | גרסה או יום | חלה על | הנוסח ביומן |", "|---|---|---|---|---|---|",
    ...ruled.map(([id, x]) => `| \`${id}\` | ${line(x.subject)} | ${DECISIONS[x.action]} | \`${x.version}\` | ${code(x.applies)} | ${line(x.quote)} |`), "");
  const list = (title, rows) => rows.length && out.push(`## ${title}`, "", "| מזהה | יכולת | מצב | חבילה | מה סוגר | נשען על |", "|---|---|---|---|---|---|",
    ...rows.map((a) => `| ${a.id} | ${line(a.name)} | ${ABILITY_STATES[a.state]} | ${a.package ?? `\`${a.decisionId}\``} | ${line(a.accept) || `[בתוכנית](../../../${PLAN_FILE}#${a.plan})`} | ${code([...(a.keep || []), ...(a.census || [])]) || "–"} |`), "");
  const titles = { tree: "גילוי לפני זהות: אותה דרך ואותו סדר לכל תורם", rooms: "סנכרון בין החדרים", legacy: "מנגנוני ההצלחה של לגאסי", "post-units": "יחידות גילוי מפוסטים", "": "החזון והיכולות, מהמסמכים ומהיומן" };
  for (const [from, title] of Object.entries(titles)) list(title, m.abilities.filter((a) => (titles[a.from] ? a.from : "") === from));
  if (m.scenarios?.length) out.push("## תרחישי שימוש מלאים", "", "| תרחיש | הצעדים | נבדק היום | נשען על |", "|---|---|---|---|",
    ...m.scenarios.map((s) => `| ${s.id} · ${s.label} | ${line(s.steps.join(" ← "))} | ${line(s.today)} | ${code(s.uses) || (s.untested ? `טרם נבדק, חבילה ${s.untested.package}: ${line(s.untested.why)}` : "–")} |`), "");
  if (m.measures?.length) out.push("## מדדי הצלחה", "", "| מדד | מה נספר | מתוך מה | מקור | מצב |", "|---|---|---|---|---|", ...m.measures.map((x) => `| ${x.label} | ${line(x.counts)} | ${line(x.outOf)} | ${line(x.source)} | ${line(x.status)} |`), "");
  return `${out.join("\n").trimEnd()}\n`;
}
