// The results behind the proofs of the acceptance matrix (ZURIEL 337, 30.12.2026), a part of its one guard (palaceMatrix2029.mjs): what each named
// test really did on one exact head, title by title and case by case, with the run that said it. acceptance-results.json holds it:
//
//   { "head", "collectedAt", "runs": { "<run id>": { "workflow", "conclusion", "jobs": { "<job>": "<conclusion>" } } },
//     "titles": { "<file · title>": { "<case, or empty>": { "state": "pass | fail | skip | missing", "run", "job" } } } }
//
//   node scripts/royal-parity-2029.mjs results --head <full sha> [--settle] [--logs <dir>]
//
// It reads the logs of every run of that head at GitHub, writes the file, and says which proven cells lost their proof and which waiting ones may
// return; `--settle` writes both into the matrix and its document. A title counts only in the output of a command that starts its file, in the words
// of a test reporter: a title that is printed anywhere else is not a result. Nothing here runs a test.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { EVIDENCE_LINE, caseStates, caseTitle, plainResults, tapResults, titlePattern } from "../../test/helpers/nodeRuns337.mjs";

export const RESULTS_FILE = "docs/reviews/royal-unified-preview-20261217/acceptance-results.json";
const STATE = { passed: "pass", failed: "fail", skipped: "skip", todo: "skip", missing: "missing" };
// Missing is not only a test that never ran: a run may also have printed no more than a sum. Either way nothing says that it passed.
const SAID = { fail: "נכשלה", skip: "דילגה", missing: "אין לה תוצאה רשומה על הראש הזה" };
const RUNNERS = ["test/helpers/nodeRuns337.mjs", "test/helpers/browserRuns337.mjs"];
const fileOf = (entry) => entry.split(" · ")[0], titleOf = (entry) => entry.split(" · ").slice(1).join(" · ");
const TESTS = /['"]node:test['"]|@playwright\/test/;

/** Each case that a proof must pass, with what the ledger says of it. A pass counts only with the run and the job that said it. */
export function resultsOf(results, entry, cases) {
  return (cases?.length ? cases : [""]).map((value) => {
    const said = results?.titles?.[entry]?.[value], run = said && results.runs?.[said.run];
    return { value, state: said && ["fail", "skip"].includes(said.state) ? said.state : said?.state === "pass" && run?.jobs?.[said.job] ? "pass" : "missing", run: said?.run };
  });
}
/** Why a proof does not count, in one sentence; empty when it passed in every case. */
export function whyWaits(results, entry, cases) {
  const by = {}; for (const { value, state, run } of resultsOf(results, entry, cases)) if (state !== "pass") ((by[state] ??= { values: [], runs: new Set() }).values.push(value), run && by[state].runs.add(run));
  return ["fail", "skip", "missing"].filter((state) => by[state]).map((state) => { const { values, runs } = by[state], some = cases?.length && values.length < cases.length;
    return `${SAID[state]}${some ? ` ב־${values.map((value) => `״${value}״`).join(", ")}` : ""}${runs.size ? ` (ריצה ${[...runs].join(", ")})` : ""}`; }).join("; ");
}

/** Moves every cell to what the ledger says: a cell with a proof that did not pass waits, and a cell that waited only for its proofs returns. */
export function settle(matrix, results) {
  const returned = [], suspended = [];
  for (const room of matrix.rooms) for (const [d, cell] of Object.entries(room.cells)) {
    const waits = Object.keys(cell.waiting || {}), entries = [...(cell.evidence || []), ...waits]; if (!entries.length || !(cell.state === "proven" || waits.length)) continue;
    const why = Object.fromEntries(entries.map((entry) => [entry, whyWaits(results, entry, matrix.proofs?.[entry]?.cases)]).filter(([, words]) => words)), open = Object.keys(why).length;
    if (open && cell.state === "proven") suspended.push(`${room.id} / ${d}`); if (!open && cell.state !== "proven") returned.push(`${room.id} / ${d}`);
    const evidence = entries.filter((entry) => !why[entry]);
    for (const key of ["evidence", "waiting"]) delete cell[key];
    cell.state = open ? "present-unproven" : "proven"; if (evidence.length) cell.evidence = evidence; if (open) cell.waiting = why;
  }
  return { returned, suspended };
}

const flat = (value) => (Array.isArray(value) ? `[${value.map(flat).join(", ")}]` : value && typeof value === "object" ? `{${Object.entries(value).map(([key, x]) => `${JSON.stringify(key)}: ${flat(x)}`).join(", ")}}` : JSON.stringify(value));
/** The matrix as it is written: one line for each ability, cell, proof and decision. */
export function writeMatrix(m) {
  const rows = (open, lines, close) => (lines.length ? `${open}\n${lines.join(",\n")}\n ${close}` : `${open}${close}`), map = (key) => rows("{", Object.entries(m[key]).map(([id, x]) => `  ${JSON.stringify(id)}: ${flat(x)}`), "}");
  const room = ({ cells, ...head }) => `  { ${flat(head).slice(1, -1)}, "cells": {\n${Object.entries(cells).map(([d, c]) => `   ${JSON.stringify(d)}: ${flat(c)}`).join(",\n")}\n  } }`;
  const part = (key) => (key === "rooms" ? rows("[", m.rooms.map(room), "]") : key === "review" || typeof m[key] === "string" ? flat(m[key]) : Array.isArray(m[key]) ? rows("[", m[key].map((x) => `  ${flat(x)}`), "]") : map(key));
  return `{\n${Object.keys(m).map((key) => ` ${JSON.stringify(key)}: ${part(key)}`).join(",\n")}\n}\n`;
}
/** The ledger as it is written: one line for each run and each title. */
export function writeResults({ runs, titles, ...head }) {
  const rows = (x) => (Object.keys(x).length ? `{\n${Object.entries(x).map(([key, value]) => `  ${JSON.stringify(key)}: ${flat(value)}`).join(",\n")}\n }` : "{}");
  return `{\n${Object.entries(head).map(([key, value]) => ` ${JSON.stringify(key)}: ${flat(value)}`).join(",\n")},\n "runs": ${rows(runs)},\n "titles": ${rows(titles)}\n}\n`;
}

// ---- Reading a log ----

/** The commands of one job log: what each `run:` step was told to do, with the package scripts that it calls, and what it printed. */
export function stepsOf(log, scripts = {}) {
  const lines = String(log).split("\n").map((line) => line.replace(/^\uFEFF/, "").replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z ?/, "").replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").replace(/\r$/, ""));
  const steps = []; let step = null, head = false;
  for (const line of lines) {
    if (line.startsWith("##[group]Run ")) { steps.push(step = { told: [line.slice(13)], printed: [] }); head = true; } else if (head && line === "##[endgroup]") head = false;
    else if (step) (head ? step.told : step.printed).push(line);
  }
  const called = (text, seen = new Set()) => [...text.matchAll(/npm (?:run )?([\w:.-]+)/g)].flatMap(([, name]) => [`pre${name}`, name, `post${name}`]).filter((name) => scripts[name] && !seen.has(name)).map((name) => { seen.add(name); return `${scripts[name]}\n${called(scripts[name], seen)}`; }).join("\n");
  return steps.map(({ told, printed }) => { const text = told.filter((line) => !/^\s*#/.test(line)).join("\n"); return { told: `${text}\n${called(text)}`, printed: printed.join("\n") }; });
}
/** Every test that node's spec reporter prints: a check mark, a cross or a skip mark, the title and its time. */
export function specResults(output) {
  const seen = [], open = [];
  for (const line of String(output).split("\n")) {
    const start = /^(\s*)▶ (.*)$/.exec(line); if (start) { open.push({ indent: start[1].length, title: start[2], passed: 0, inner: 0 }); continue; }
    const hit = /^(\s*)([✔✖﹣⚠]) (.*) \(\d[\d.]*m?s\)( # (.*))?$/.exec(line); if (!hit) continue;
    const parent = open.at(-1)?.indent === hit[1].length && open.at(-1).title === hit[3] ? open.pop() : null;
    const state = hit[2] === "✖" ? "failed" : hit[2] === "﹣" ? "skipped" : hit[2] === "⚠" || /^TODO\b/.test(hit[5] || "") ? "todo" : parent?.inner && !parent.passed ? "skipped" : "passed";
    const outer = open.at(-1); if (outer) { outer.inner += 1; if (state === "passed") outer.passed += 1; }
    seen.push({ title: hit[3], state });
  }
  return seen;
}
/** Every test that Playwright's line reporter prints. It names a test when it starts and never says which one skipped, so a title counts as passed
 *  only when the last word of the run leaves no test of that run without a pass. */
export function lineResults(output) {
  const lines = String(output).split("\n"), started = [], bad = new Set(); let total = 0, passed = 0, list = false;
  for (const line of lines) {
    const run = /^Running (\d+) tests? using/.exec(line); if (run) total += Number(run[1]);
    const begin = /^\[\d+\/\d+\] (?:\[[^\]]+\] › )?(\S+?):\d+:\d+ › (.*)$/.exec(line); if (begin) started.push({ file: begin[1], title: begin[2].split(" › ").at(-1) });
    const sum = /^ +(\d+) (passed|failed|flaky|skipped|interrupted|did not run)\b/.exec(line);
    if (sum) { if (sum[2] === "passed") passed += Number(sum[1]); list = sum[2] !== "passed"; continue; }
    const named = list && /^ +(?:\[[^\]]+\] › )?\S+?:\d+:\d+ › (.*?)[ ─]*$/.exec(line); if (named) bad.add(named[1].split(" › ").at(-1));
  }
  const names = new Set(started.map((one) => one.title)), left = total - passed - bad.size;
  return [...names].flatMap((title) => (bad.has(title) ? [{ title, state: "failed" }] : left <= 0 && passed ? [{ title, state: "passed" }] : []));
}

/** What the steps of one job say about every proof: { entry: { case: state } }. `read` gives the source of a file, `flow` is the workflow of the job. */
export function readJob(steps, proofs, { read, flow = "" }) {
  const out = {}, worst = ["fail", "pass", "skip", "missing"];
  const keep = (entry, value, state) => { const now = (out[entry] ??= {})[value]; if (!now || worst.indexOf(state) < worst.indexOf(now)) out[entry][value] = state; };
  for (const { told, printed } of steps) {
    if (RUNNERS.some((file) => told.includes(file))) {
      for (const line of printed.split("\n")) if (line.startsWith(EVIDENCE_LINE)) { const said = JSON.parse(line.slice(EVIDENCE_LINE.length)); if (proofs[said.entry] && STATE[said.state]) keep(said.entry, said.case, STATE[said.state]); }
      // Of a file that failed they also print what it said itself.
      for (const part of printed.split(/^===== /m).slice(1)) for (const [entry, { cases }] of Object.entries(proofs)) if (part.startsWith(`${fileOf(entry)}: `)) for (const [value, state] of Object.entries(caseStates(titleOf(entry), cases, tapResults(part)))) keep(entry, value, STATE[state]);
    }
    let tests = null; const files = [...new Set(told.match(/[\w./-]+\.(?:mjs|cjs|js)\b/g) || [])];
    for (const [entry, { cases }] of Object.entries(proofs)) {
      const file = fileOf(entry), title = titleOf(entry); if (!(file === `.github/workflows/${flow}` ? TESTS.test(told) : files.includes(file))) continue;
      if (!file.startsWith(".github/") && !TESTS.test(read(file) || "")) { for (const [value, state] of Object.entries(caseStates(title, cases, plainResults(printed, cases?.length ? cases.map((value) => caseTitle(title, value)) : [title])))) keep(entry, value, STATE[state]); continue; }
      tests ??= [...tapResults(printed), ...specResults(printed), ...lineResults(printed)];
      // Two files of one command may declare the same title, and the reporter does not say whose result it is: then each of them must have passed.
      const twins = files.filter((other) => other !== file && TESTS.test(read(other) || "") && (read(other) || "").includes(title.split(/\$\{/)[0]) && (read(other) || "").includes(title)).length;
      for (const [value, state] of Object.entries(caseStates(title, cases, tests))) {
        const times = twins ? tests.filter((one) => one.title === (value ? caseTitle(title, value) : title)).length : Infinity;
        keep(entry, value, state === "passed" && times <= twins ? "missing" : STATE[state]);
      }
      // A template that ran with a case the register does not list is a register that says less than the test.
      if (cases?.length) { const known = new Set(cases.map((value) => caseTitle(title, value))), wide = titlePattern(title);
        const others = [...(read(file) || "").matchAll(/\b(?:test|it)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((hit) => hit[2]).filter((other) => other !== title).map(titlePattern);
        for (const one of tests) if (wide.test(one.title) && !known.has(one.title) && !others.some((other) => other.test(one.title))) (out[entry].extra ??= new Set()).add(one.title); }
    }
  }
  return out;
}

const api = (url, raw = false) => { const text = execFileSync("gh", ["api", `repos/zuriel337/sod1820/${url}`], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] }); return raw ? text : JSON.parse(text); };
/** Every run of one head at GitHub, read into a ledger. A later run of the same job on the same head replaces an earlier one; between two different
 *  jobs a failure outweighs a pass. */
export async function collect({ head, proofs, root = process.cwd(), logs = null, now = new Date(), get = api }) {
  const all = []; for (let page = 1; ; page++) { const { workflow_runs: found } = get(`actions/runs?head_sha=${head}&per_page=100&page=${page}`); all.push(...found); if (found.length < 100) break; }
  const read = (file) => { const at = path.join(root, file); return fs.existsSync(at) ? fs.readFileSync(at, "utf8") : null; }, { scripts } = JSON.parse(read("package.json"));
  const runs = {}, byJob = new Map(), extra = [];
  for (const run of all.filter((one) => one.head_sha === head && one.status === "completed").sort((a, b) => a.id - b.id)) {
    const flow = path.basename(run.path), jobs = get(`actions/runs/${run.id}/jobs?per_page=100`).jobs.filter((job) => !["skipped", "cancelled"].includes(job.conclusion)); if (!jobs.length) continue;
    runs[run.id] = { workflow: flow, conclusion: run.conclusion, jobs: Object.fromEntries(jobs.map((job) => [job.name, job.conclusion])) };
    for (const job of jobs) {
      const kept = logs && path.join(logs, `${job.id}.log`); let log = kept && fs.existsSync(kept) ? fs.readFileSync(kept, "utf8") : null;
      if (log === null) { log = get(`actions/jobs/${job.id}/logs`, true); if (kept) fs.writeFileSync(kept, log); }
      for (const [entry, { extra: more, ...cases }] of Object.entries(readJob(stepsOf(log, scripts), proofs, { read, flow }))) {
        for (const title of more || []) extra.push(`${entry}: ran also as "${title}", which \`cases\` does not list`);
        const key = `${flow}/${job.name}`, mine = byJob.get(key) || {}; byJob.set(key, mine);
        for (const [value, state] of Object.entries(cases)) if (state !== "missing" || !mine[entry]?.[value]) (mine[entry] ??= {})[value] = { state, run: String(run.id), job: job.name };
      }
    }
  }
  const order = ["fail", "pass", "skip", "missing"], titles = {};
  for (const [entry, { cases }] of Object.entries(proofs)) titles[entry] = Object.fromEntries((cases?.length ? cases : [""]).map((value) => {
    const said = [...byJob.values()].map((job) => job[entry]?.[value]).filter(Boolean).sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state))[0];
    return [value, said && said.state !== "missing" ? said : { state: "missing" }];
  }));
  const used = new Set(Object.values(titles).flatMap((cases) => Object.values(cases).map((said) => said.run)));
  return { ledger: { head, collectedAt: now.toISOString().replace(/\.\d+Z$/, "Z"), runs: Object.fromEntries(Object.entries(runs).filter(([id]) => used.has(id))), titles }, extra: [...new Set(extra)], pending: all.filter((one) => one.status !== "completed").map((one) => `${one.name} (${one.id})`) };
}
