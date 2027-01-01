// The weekly run of the browser tests that no other run names (test/browser-runs-337.json, foundation 17).
// Build both sites first. The three-dimensional ones run alone, because a runner without a graphics card draws them on the processor and a neighbour
// starves them (run 52045517452); then two side by side. Six minutes each; one failure fails the run, and the whole list is always finished.   ONLY=<part of a name>
// A file counts by what its tests said, exactly as in the preservation run (fileJudge): nothing passed, a skip that is not on the list of
// test/node-runs-337.json, a title of the matrix that did not pass in every case, or a plain script that never says it passed, each fails it.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fileJudge, reportsTests } from "./nodeRuns337.mjs";
import { evidenceByFile } from "../../scripts/lib/palaceMatrix2029.mjs";

const { weekly } = JSON.parse(readFileSync(new URL("../browser-runs-337.json", import.meta.url), "utf8"));
const queue = weekly.filter(file => file.includes(process.env.ONLY || "")), asked = [...queue], results = [], judge = fileJudge(evidenceByFile(fileURLToPath(new URL("../../", import.meta.url))));
if (!queue.length) throw new Error("nothing to run");
const one = file => new Promise(done => {
  const from = Date.now(); let all = "";
  const tap = reportsTests(file), child = spawn(process.execPath, [...(file.endsWith(".test.mjs") ? ["--test"] : []), ...(tap ? ["--test-reporter=tap"] : []), file], { stdio: ["ignore", "pipe", "pipe"] });
  const keep = part => { all += part; }; child.stdout.on("data", keep); child.stderr.on("data", keep);
  const stop = setTimeout(() => { keep("\nstopped after six minutes"); child.kill("SIGKILL"); }, 360000);
  child.on("close", code => { clearTimeout(stop); done({ seconds: Math.round((Date.now() - from) / 1000), tail: all.slice(-6000), ...judge(file, all, code ?? 1) }); });
});
const spatial = queue.filter(file => /yetzirah|beit-midrash/.test(file)), flat = queue.filter(file => !spatial.includes(file));
const run = async list => { while (list.length) { const result = await one(list.shift()); results.push(result);
  console.log(`${result.problems.length ? "FAIL" : "ok  "} ${result.seconds}s ${result.file} (${result.tap ? `${result.passed} passed, ${result.skipped} skipped` : "a plain script, by its own word"})${result.problems.length ? `: ${result.problems.join("; ")}` : ""}`); } };
await run(spatial);
await Promise.all([run(flat), run(flat)]);
const failed = results.filter(result => result.problems.length);
for (const { file, tail, problems } of failed) console.log(`\n===== ${file}: ${problems.join("; ")}\n${tail}`);
console.log(`\n${results.length - failed.length} of ${results.length} passed`);
const unused = judge.unused(asked); for (const key of unused) console.log(`FAIL ${key}: may skip, and did not: take it off \`skips\` in test/node-runs-337.json`);
process.exitCode = failed.length || unused.length ? 1 : 0;
