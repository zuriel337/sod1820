// The weekly run of the browser tests that no other run names (test/browser-runs-337.json, foundation 17).
// Build both sites first. Three side by side, three minutes each; one failure fails the run, and the whole list is always finished.   ONLY=<part of a name>
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const { weekly } = JSON.parse(readFileSync(new URL("../browser-runs-337.json", import.meta.url), "utf8"));
const queue = weekly.filter(file => file.includes(process.env.ONLY || "")), results = [];
if (!queue.length) throw new Error("nothing to run");
const one = file => new Promise(done => {
  const from = Date.now(); let tail = "";
  const child = spawn(process.execPath, file.endsWith(".test.mjs") ? ["--test", file] : [file], { stdio: ["ignore", "pipe", "pipe"] });
  const keep = part => { tail = (tail + part).slice(-6000); }; child.stdout.on("data", keep); child.stderr.on("data", keep);
  const stop = setTimeout(() => { keep("\nstopped after three minutes"); child.kill("SIGKILL"); }, 180000);
  child.on("close", code => { clearTimeout(stop); done({ file, ok: code === 0, seconds: Math.round((Date.now() - from) / 1000), tail }); });
});
await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) { const result = await one(queue.shift()); results.push(result); console.log(`${result.ok ? "ok  " : "FAIL"} ${result.seconds}s ${result.file}`); } }));
const failed = results.filter(result => !result.ok);
for (const { file, tail } of failed) console.log(`\n===== ${file}\n${tail}`);
console.log(`\n${results.length - failed.length} of ${results.length} passed`);
process.exitCode = failed.length ? 1 : 0;
