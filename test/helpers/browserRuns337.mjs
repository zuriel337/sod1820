// The weekly run of the browser tests that no other run names (test/browser-runs-337.json, foundation 17).
// Build both sites first. The three-dimensional ones run alone, because a runner without a graphics card draws them on the processor and a neighbour
// starves them (run 52045517452); then two side by side. Six minutes each; one failure fails the run, and the whole list is always finished.   ONLY=<part of a name>
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const { weekly } = JSON.parse(readFileSync(new URL("../browser-runs-337.json", import.meta.url), "utf8"));
const queue = weekly.filter(file => file.includes(process.env.ONLY || "")), results = [];
if (!queue.length) throw new Error("nothing to run");
const one = file => new Promise(done => {
  const from = Date.now(); let tail = "";
  const child = spawn(process.execPath, file.endsWith(".test.mjs") ? ["--test", file] : [file], { stdio: ["ignore", "pipe", "pipe"] });
  const keep = part => { tail = (tail + part).slice(-6000); }; child.stdout.on("data", keep); child.stderr.on("data", keep);
  const stop = setTimeout(() => { keep("\nstopped after six minutes"); child.kill("SIGKILL"); }, 360000);
  child.on("close", code => { clearTimeout(stop); done({ file, ok: code === 0, seconds: Math.round((Date.now() - from) / 1000), tail }); });
});
const spatial = queue.filter(file => /yetzirah|beit-midrash/.test(file)), flat = queue.filter(file => !spatial.includes(file));
const run = async list => { while (list.length) { const result = await one(list.shift()); results.push(result); console.log(`${result.ok ? "ok  " : "FAIL"} ${result.seconds}s ${result.file}`); } };
await run(spatial);
await Promise.all([run(flat), run(flat)]);
const failed = results.filter(result => !result.ok);
for (const { file, tail } of failed) console.log(`\n===== ${file}\n${tail}`);
console.log(`\n${results.length - failed.length} of ${results.length} passed`);
process.exitCode = failed.length ? 1 : 0;
