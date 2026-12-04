#!/usr/bin/env node
// Adds the sections of docs/site-action-map-2029.json that scripts/capability-baseline-2029.json does not hold yet (ZURIEL, 4.12.2026: document 30 asks for every
// site surface and the shared shell). ADD ONLY: an existing section, its lists, `retired` and `weakened_allowed` are never changed or removed by this script, so it
// cannot lower the bar; trimming a list stays a ZURIEL decision. Nothing is executed from the site: it reads the action map and the test files.
//   node scripts/build-capability-baseline-2029.mjs            # prints what it would add
//   node scripts/build-capability-baseline-2029.mjs --write    # writes the file
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { evidenceKind, sectionSurface } from "./lib/capabilityGate2029.mjs";

const root = new URL("../", import.meta.url);
const read = f => readFileSync(new URL(f, root), "utf8");
const BASELINE = "scripts/capability-baseline-2029.json", MAP = "docs/site-action-map-2029.json";
const HE = { posts: "פוסטים", community: "קהילה", services: "שירותים", books: "ספרים", ciphers: "צפנים", auth: "כניסה והרשמה", personal: "אזור אישי", admin: "מסוף ניהול", other: "שאר המשטחים", shell: "מעטפת המערכת" };
// A test is a landmark test of the shell when it names a landmark or a shell component; for a route section, when the action map lists it for one of the routes.
const SHELL_NEEDLES = ["sod29-dock-here", "sod29-dock-share", "sod29-command-island", "sod29-desktop-navigation", "sod29-surface-context-rail", "SurfaceContextRail2029", "SystemToolDock2029", "MorePanel2029", "ReadingContextRail2029", "SurfaceMapBar2029"];

export function sectionEvidence(map, section, { readFile = read, workflows, testFiles }) {
  const tests = section === "shell"
    ? testFiles.filter(t => { try { const x = readFile(t); return SHELL_NEEDLES.some(n => x.includes(n)); } catch { return false; } })
    : [...new Set((map.routes || []).filter(r => r.section === section).flatMap(r => r.tests || []))];
  const rows = tests.sort().map(t => { let text = null; try { text = readFile(t); } catch { /* listed but gone */ } return text == null ? null : { t, kind: evidenceKind(text), wf: Object.keys(workflows).filter(w => workflows[w].includes(t.replace(/^test\//, "")) || workflows[w].includes(t)).sort()[0] || null }; }).filter(Boolean);
  const behavioral = rows.filter(r => r.kind !== "STRUCTURAL");
  const by_kind = {}; for (const r of rows) by_kind[r.kind] = (by_kind[r.kind] || 0) + 1;
  const fmt = r => `${r.t} · ${r.kind}${r.wf ? ` · ${r.wf}` : ""}`;
  return { he: HE[section] || section, tests: rows.length, by_kind, behavioral_named_in_a_workflow: behavioral.filter(r => r.wf).map(fmt), behavioral_not_named_in_any_workflow: behavioral.filter(r => !r.wf).map(r => `${r.t} · ${r.kind}`), structural_only: rows.length - behavioral.length,
    derivation: section === "shell" ? "tests whose text names a shell landmark or component (static read; not proof of a run)" : "tests the action map lists for the section's routes (they mention the route or its components; not proof of a run)" };
}
export function addMissing(baseline, map, opts) {
  const out = JSON.parse(JSON.stringify(baseline)), added = [];
  const sections = [...new Set([...(map.routes || []).map(r => r.section), ...(map.shell ? ["shell"] : [])])].sort();
  for (const section of sections) {
    if (out.sections[section]) continue;
    const s = sectionSurface(map, section);
    out.sections[section] = { routes: s.routes, ...(section === "shell" ? { landmarks: s.landmarks } : {}), rpcs: s.rpcs, writes: s.writes, labels: s.labels };
    out.evidence[section] = sectionEvidence(map, section, opts);
    added.push(section);
  }
  return { baseline: out, added };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const workflows = Object.fromEntries(readdirSync(new URL(".github/workflows/", root)).filter(f => /\.ya?ml$/.test(f)).map(f => [f, read(`.github/workflows/${f}`)]));
  const testFiles = readdirSync(new URL("test/", root)).filter(f => /\.(?:mjs|cjs|js|py)$/.test(f)).map(f => `test/${f}`);
  const { baseline, added } = addMissing(JSON.parse(read(BASELINE)), JSON.parse(read(MAP)), { workflows, testFiles });
  for (const s of added) { const x = baseline.sections[s]; console.log(`${s}: routes ${x.routes.length} · landmarks ${(x.landmarks || []).length} · rpcs ${x.rpcs.length} · writes ${x.writes.length} · tests ${baseline.evidence[s].tests} ${JSON.stringify(baseline.evidence[s].by_kind)}`); }
  if (!added.length) console.log("nothing to add");
  if (process.argv.includes("--write") && added.length) { writeFileSync(new URL(BASELINE, root), JSON.stringify(baseline, null, 1) + "\n"); console.log(`written ${BASELINE}`); }
}
