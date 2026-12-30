// node scripts/report-design-families-2029.mjs [--top=5]            the whole site, a report (exit 0)
// node scripts/report-design-families-2029.mjs --check [--base=ref]   this branch against its base: generic design, foreign colours and private copies are refused (exit 1)
// node scripts/report-design-families-2029.mjs --adoption [--deployed=sha] [--review=site-review/review.json] [--json]   where every shared part really stands, room by room
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { scanDesignFamilies } from "./lib/designFamilyScan2029.mjs";
import { NOT_YET, WAITING, adoption, lists, lost, readTree, stand } from "./lib/foundationAdoption2029.mjs";
import { DESIGN_FILE, describe, judgeChange } from "./lib/royalSurfaceRules2029.mjs";
export function changedDesignFiles(base) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
  const from = (() => { try { return git("merge-base", base, "HEAD").trim(); } catch { return git("rev-parse", base).trim(); } })();   // a shallow checkout has no merge base: the base commit itself
  const rows = git("diff", "--name-status", "-M", "-z", from).split("\0").filter(Boolean), out = [];
  for (let i = 0; i < rows.length;) { const status = rows[i++], old = rows[i++], path = /^[RC]/.test(status) ? rows[i++] : old; out.push([status, old, path]); }
  for (const path of git("ls-files", "--others", "--exclude-standard", "src").split("\n").filter(Boolean)) out.push(["A", path, path]);
  return out.filter(([, , path]) => DESIGN_FILE.test(path)).map(([status, old, path]) => ({ path, before: status.startsWith("A") ? null : git("show", `${from}:${old}`), after: existsSync(path) ? readFileSync(path, "utf8") : null }));
}
const arg = name => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
if (process.argv.includes("--check")) {
  const files = changedDesignFiles((process.argv.find(a => a.startsWith("--base=")) || "--base=origin/main").split("=")[1]), { refused, noted } = judgeChange(files);
  if (noted.length) console.log(`approved room, reported only:\n${describe(noted)}\n`);
  if (refused.length) console.log(`refused:\n${describe(refused)}\n`);
  console.log(refused.length ? `ROYAL SURFACE: FAIL (${refused.length}). See docs/agent-workflows/royal-design.md §3` : `ROYAL SURFACE: PASS (${files.length} design files)`);
  // A shared part a room already uses is not taken out of it in silence (journal 3d99741b). What was never there is not asked for here.
  const table = async tree => adoption({ tree, ...await lists() }), base = arg("base") || "origin/main";
  const from = (() => { try { return execFileSync("git", ["merge-base", base, "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return base; } })();
  const gone = files.length ? lost(await table(readTree(from)), await table(readTree())) : [];
  for (const item of gone) console.log(`${item.part} · ${item.room}: ${item.what}. Bring it back, or write the reason and the decision in LEFT (scripts/lib/foundationAdoption2029.mjs)`);
  if (files.length) console.log(gone.length ? `FOUNDATION ADOPTION: FAIL (${gone.length})` : "FOUNDATION ADOPTION: PASS (no room lost a shared part)");
  process.exit(refused.length || gone.length ? 1 : 0);
}
if (process.argv.includes("--adoption")) {
  const tree = readTree(), { parts, rooms } = await lists(), all = adoption({ tree, parts, rooms }), deployed = arg("deployed") ? readTree(arg("deployed")) : null;
  const review = arg("review") ? JSON.parse(readFileSync(arg("review"), "utf8")) : null;
  const rows = all.table.map(row => ({ id: row.id, name: row.name, state: stand(row, { tree, deployed, review }), reason: WAITING[row.id] ?? row.everywhere, frame: row.inFrame, rooms: row.rooms, oldRooms: row.oldRooms, oldFiles: row.oldFiles.length, files: row.users.length }));
  if (process.argv.includes("--json")) console.log(JSON.stringify({ rooms: all.rooms, rows, notYet: NOT_YET }));
  else {
    console.log(`${all.rooms.length} room pages. "uses" is read from the code; it does not say the room is beautiful, and only "seen live" was met by a browser.`);
    for (const row of rows) console.log(`${row.id.padEnd(14)} ${row.state.padEnd(38)} frame ${row.frame ? "yes" : "no "} · uses it: ${row.rooms.length} · still draws its own: ${row.oldRooms.length}${row.oldRooms.length ? ` (${row.oldRooms.join(", ")})` : ""}${row.reason ? ` · ${row.reason}` : ""}`);
    for (const item of NOT_YET) console.log(`${item.id.padEnd(14)} ${item.state} · ${item.where} · closes with: ${item.closes}`);
  }
  process.exit(0);
}
const top = Number((process.argv.find(a => a.startsWith("--top=")) || "--top=5").split("=")[1]);
const { totals, perFile } = scanDesignFamilies();
for (const [name, total] of Object.entries(totals)) {
  const files = Object.entries(perFile[name]).sort((a, b) => b[1] - a[1]);
  console.log(`${name}: ${total} in ${files.length} files`);
  for (const [file, n] of files.slice(0, top)) console.log(`    ${String(n).padStart(5)} ${file}`);
}
console.log("(candidates for review only; the button family is enforced by test/button-family-guard-2029.test.mjs)");
