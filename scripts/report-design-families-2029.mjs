// node scripts/report-design-families-2029.mjs [--top=5]            the whole site, a report (exit 0)
// node scripts/report-design-families-2029.mjs --check [--base=ref]   this branch against its base: generic design, foreign colours and private copies are refused (exit 1)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { scanDesignFamilies } from "./lib/designFamilyScan2029.mjs";
import { DESIGN_FILE, describe, judgeChange } from "./lib/royalSurfaceRules2029.mjs";
export function changedDesignFiles(base) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
  const from = (() => { try { return git("merge-base", base, "HEAD").trim(); } catch { return git("rev-parse", base).trim(); } })();   // a shallow checkout has no merge base: the base commit itself
  const rows = git("diff", "--name-status", "-M", "-z", from).split("\0").filter(Boolean), out = [];
  for (let i = 0; i < rows.length;) { const status = rows[i++], old = rows[i++], path = /^[RC]/.test(status) ? rows[i++] : old; out.push([status, old, path]); }
  for (const path of git("ls-files", "--others", "--exclude-standard", "src").split("\n").filter(Boolean)) out.push(["A", path, path]);
  return out.filter(([, , path]) => DESIGN_FILE.test(path)).map(([status, old, path]) => ({ path, before: status.startsWith("A") ? null : git("show", `${from}:${old}`), after: existsSync(path) ? readFileSync(path, "utf8") : null }));
}
if (process.argv.includes("--check")) {
  const files = changedDesignFiles((process.argv.find(a => a.startsWith("--base=")) || "--base=origin/main").split("=")[1]), { refused, noted } = judgeChange(files);
  if (noted.length) console.log(`approved room, reported only:\n${describe(noted)}\n`);
  if (refused.length) console.log(`refused:\n${describe(refused)}\n`);
  console.log(refused.length ? `ROYAL SURFACE: FAIL (${refused.length}). See docs/agent-workflows/royal-design.md §3` : `ROYAL SURFACE: PASS (${files.length} design files)`);
  process.exit(refused.length ? 1 : 0);
}
const top = Number((process.argv.find(a => a.startsWith("--top=")) || "--top=5").split("=")[1]);
const { totals, perFile } = scanDesignFamilies();
for (const [name, total] of Object.entries(totals)) {
  const files = Object.entries(perFile[name]).sort((a, b) => b[1] - a[1]);
  console.log(`${name}: ${total} in ${files.length} files`);
  for (const [file, n] of files.slice(0, top)) console.log(`    ${String(n).padStart(5)} ${file}`);
}
console.log("(candidates for review only; the button family is enforced by test/button-family-guard-2029.test.mjs)");
