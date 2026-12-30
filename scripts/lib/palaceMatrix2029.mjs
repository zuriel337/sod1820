// Acceptance matrix of the whole palace (ZURIEL 337, 30.12.2026), part of the capability guard (package 3): mode `matrix` of
// scripts/royal-parity-2029.mjs and the last tests of test/royal-parity-337.test.mjs. It adds no list of its own to keep: rooms come from the
// routes of docs/site-action-map-2029.json, actions from the same map, scenarios from qa/site-e2e-families.json, cipher abilities from
// docs/els-capability-register.json. acceptance-matrix.json holds only what those do not say: what is proven in each room, what is still
// open, and in which package of the main plan every ability, old or future, is closed.
//
//   node scripts/royal-parity-2029.mjs matrix            what is open, by room and by domain
//   node scripts/royal-parity-2029.mjs matrix --render   writes ACCEPTANCE_MATRIX.md from the json
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { nodeRuns, startedByWorkflows } from "../../test/helpers/nodeRuns337.mjs";

const DIR = "docs/reviews/royal-unified-preview-20261217";
export const MATRIX_FILE = `${DIR}/acceptance-matrix.json`;
export const MATRIX_DOC = `${DIR}/ACCEPTANCE_MATRIX.md`;
export const CELL_STATES = { proven: "הוכח", "present-unproven": "קיים, טרם הוכח", gap: "חסר", "not-applicable": "לא רלוונטי" };
export const ABILITY_STATES = { live: "בקוד החי", weaker: "קיים וחלש יותר", locked: "קיים ונעול", gone: "נעלם", partial: "חלקי", branch: "בענף", planned: "עתידי", paused: "מושהה", unknown: "לא נמצא בקוד", closed: "לא חוזר" };
export const PLAN_FILE = "docs/2029-implementation-dependency-plan-v1.md";
const DECISION = /^([0-9a-f]{8}|Design V2 §)/i;
const OWNER = (d) => d?.approvedBy === "ZURIEL" && /^[0-9a-f]{8}/i.test(String(d.decisionId || ""));
const fileOf = (evidence) => String(evidence).split(/[:#\s]/)[0];

/** The tests and checks that really run: started by a workflow, on the weekly browser list, or in the preservation run of this guard. */
export function readRuns(root = process.cwd()) {
  const at = pathToFileURL(`${root}/`), started = startedByWorkflows(at), here = new Set(nodeRuns(at));
  const weekly = new Set(JSON.parse(fs.readFileSync(path.join(root, "test/browser-runs-337.json"), "utf8")).weekly);
  return (file) => fs.existsSync(path.join(root, file)) && (file.startsWith(".github/workflows/") || weekly.has(file) || here.has(file) || started.includes(file));
}

/** Everything the matrix is checked against, each from the file that owns it. */
export async function matrixSources({ base = "origin/main", root = process.cwd() } = {}) {
  const read = (f) => fs.readFileSync(path.join(root, f), "utf8"); const map = JSON.parse(read("docs/site-action-map-2029.json"));
  const { readJsonAt } = await import("../royal-parity-census-2029.mjs"); const addresses = new Set(map.routes.map((r) => r.path));
  return { map, scenarios: JSON.parse(read("qa/site-e2e-families.json")), runs: readRuns(root), plan: read(PLAN_FILE),
    exists: (f) => addresses.has(f) || fs.existsSync(path.join(root, f)), before: readJsonAt(base, MATRIX_FILE) };
}
export function matrixSummary(m) {
  const cells = m.rooms.flatMap((r) => Object.values(r.cells)); const by = (list, states) => Object.keys(states).map((s) => [s, list.filter((x) => x.state === s).length]).filter(([, n]) => n).map(([s, n]) => `${s} ${n}`).join(" · ");
  return `matrix: ${m.rooms.length} rooms x ${Object.keys(m.domains).length} domains: ${by(cells, CELL_STATES)}\nabilities ${m.abilities.length}: ${by(m.abilities, ABILITY_STATES)}`;
}

export function matrixProblems(matrix, { map, scenarios, runs, plan = "", exists = () => true, before = null }) {
  const out = []; const say = (where, what) => out.push(`${where}: ${what}`);
  const domains = Object.keys(matrix.domains || {}); const seen = new Set();
  const inPlan = (row) => (Number.isInteger(row.package) && row.package >= 1 && row.package <= 21) || /^G[4-7]$/.test(row.package);
  for (const room of matrix.rooms || []) {
    if (seen.has(room.id)) say(room.id, "the room appears twice"); seen.add(room.id);
    for (const d of new Set([...domains, ...Object.keys(room.cells)])) {
      const c = room.cells[d], at = `${room.id} / ${d}`;
      if (!c || !matrix.domains[d]) { say(at, c ? "unknown domain" : "empty cell"); continue; }
      if (!CELL_STATES[c.state]) say(at, `unknown state ${c.state}`);
      if (!String(c.note || "").trim()) say(at, "no words on what is there or missing");
      if (c.state === "proven") {
        if (!c.evidence?.length) say(at, "proven without evidence");
        for (const e of c.evidence || []) if (!runs(fileOf(e))) say(at, `${fileOf(e)} does not exist or does not run`);
      } else if (c.state !== "not-applicable" && !inPlan({ package: c.package ?? matrix.domains[d].package })) say(at, "open with no package of the main plan");
    }
  }
  const routes = new Set((matrix.rooms || []).flatMap((r) => r.routes));
  for (const r of map.routes) if (!routes.has(r.path)) say(r.path, "an address without a room");
  const ids = new Set(); const known = new Set(scenarios.families.flatMap((f) => f.scenarios.map((s) => s.id)));
  for (const a of matrix.abilities || []) {
    if (ids.has(a.id)) say(a.id, "the ability appears twice"); ids.add(a.id);
    if (!ABILITY_STATES[a.state]) say(a.id, `unknown state ${a.state}`);
    if (!String(a.name || "").trim()) say(a.id, "no name");
    if (a.state === "closed" ? !DECISION.test(a.decisionId || "") : !inPlan(a)) say(a.id, a.state === "closed" ? "closed without a decision" : "no package of the main plan");
    if (a.plan && !plan.includes(`<a id="${a.plan}"></a>`)) say(a.id, `the plan has no place called ${a.plan}`);
    if (!a.plan && !a.accept) say(a.id, "nothing says what closes it");
    for (const file of a.keep || []) if (!exists(file)) say(a.id, `${file} is gone, and the ability with it`);
  }
  for (const s of matrix.scenarios || []) for (const id of s.uses) if (!known.has(id)) say(s.id, `unknown scenario ${id}`);
  for (const m of matrix.measures || []) for (const k of ["label", "counts", "outOf", "source", "status"]) if (!m[k]) say(m.id, `no ${k}`);
  // What was proven stays proven, and an ability is not dropped from the list, unless ZURIEL decided so.
  for (const old of before?.rooms || []) {
    const now = matrix.rooms.find((r) => r.id === old.id); if (!now) { if (!OWNER(matrix.decisions?.[old.id])) say(old.id, "the room was dropped"); continue; }
    for (const [d, c] of Object.entries(old.cells)) if (c.state === "proven" && now.cells[d]?.state !== "proven" && !OWNER(now.cells[d]?.decision)) say(`${old.id} / ${d}`, "was proven and no longer is");
  }
  for (const a of before?.abilities || []) if (!ids.has(a.id) && !OWNER(matrix.decisions?.[a.id])) say(a.id, "the ability was dropped from the list");
  return out;
}

const cell = (c) => ({ proven: "●", "present-unproven": "◐", gap: "○", "not-applicable": "–" })[c.state];
const line = (v) => String(v || "").replace(/\s+/g, " ").replaceAll("|", "/").trim();
export function renderMatrix(m) {
  const d = Object.entries(m.domains); const count = (list, s) => list.filter((x) => x.state === s).length;
  const cells = m.rooms.flatMap((r) => Object.values(r.cells)); const out = [];
  out.push("# מטריצת השימור והקבלה של הארמון", "", "נוצר מתוך `acceptance-matrix.json` בפקודה `node scripts/royal-parity-2029.mjs matrix --render`. לא עורכים ביד.", "",
    m.about, "", `**תאים:** ${Object.entries(CELL_STATES).map(([s, t]) => `${t} ${count(cells, s)}`).join(" · ")}`, "",
    "● הוכח בבדיקה שרצה · ◐ קיים, טרם הוכח · ○ חסר · – לא רלוונטי", "",
    `| חדר | ${d.map(([, x]) => x.label).join(" | ")} |`, `|---|${d.map(() => ":-:|").join("")}`,
    ...m.rooms.map((r) => `| ${r.label} | ${d.map(([k]) => cell(r.cells[k])).join(" | ")} |`), "");
  out.push("## מה פתוח בכל חדר", "");
  for (const r of m.rooms) {
    const open = d.filter(([k]) => ["gap", "present-unproven"].includes(r.cells[k].state)); if (!open.length) continue;
    out.push(`### ${r.label}`, "", ...open.sort(([a], [b]) => (r.cells[b].state === "gap") - (r.cells[a].state === "gap")).map(([k, x]) => `- ${cell(r.cells[k])} **${x.label}** (חבילה ${r.cells[k].package ?? x.package}): ${line(r.cells[k].note)}`), "");
  }
  const list = (title, rows) => rows.length && out.push(`## ${title}`, "", "| מזהה | יכולת | מצב | חבילה | מה סוגר |", "|---|---|---|---|---|",
    ...rows.map((a) => `| ${a.id} | ${line(a.name)} | ${ABILITY_STATES[a.state]} | ${a.package ?? `\`${a.decisionId}\``} | ${line(a.accept) || `[בתוכנית](../../../${PLAN_FILE}#${a.plan})`} |`), "");
  const titles = { tree: "גילוי לפני זהות: אותה דרך ואותו סדר לכל תורם", rooms: "סנכרון בין החדרים", legacy: "מנגנוני ההצלחה של לגאסי", "": "החזון והיכולות, מהמסמכים ומהיומן" };
  for (const [from, title] of Object.entries(titles)) list(title, m.abilities.filter((a) => (titles[a.from] ? a.from : "") === from));
  if (m.scenarios?.length) out.push("## תרחישי שימוש מלאים", "", "| תרחיש | הצעדים | נבדק היום |", "|---|---|---|", ...m.scenarios.map((s) => `| ${s.label} | ${line(s.steps.join(" ← "))} | ${line(s.today)} |`), "");
  if (m.measures?.length) out.push("## מדדי הצלחה", "", "| מדד | מה נספר | מתוך מה | מקור | מצב |", "|---|---|---|---|---|", ...m.measures.map((x) => `| ${x.label} | ${line(x.counts)} | ${line(x.outOf)} | ${line(x.source)} | ${line(x.status)} |`), "");
  return `${out.join("\n").trimEnd()}\n`;
}
