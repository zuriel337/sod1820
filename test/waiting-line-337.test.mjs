// One waiting line for the parts of a room (ZURIEL 27.12.2026, journal 11fd2ef3): what is being done, a line that moves and the seconds that passed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = (dir = "src") => readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(`${dir}/${entry.name}`) : entry.name.endsWith(".jsx") ? [`${dir}/${entry.name}`] : []);

// What keeps its own words, and why. The list may only get shorter.
const KEPT = /\/(World|Reality|Revelation|Zvi|NumberZvi)|LifeJourney|PersonJourney|\/admin2029\/|ControlPlane|SystemFrame2029|RoyalMotion2029|ContactGatewayOnDemand|WatchControl2029|PublicLibraryContinuity2029Page|\/Els|OperationalMetrics|MaintenanceAttention|Stats2029Page|SpatialMethodStage|River16|SignedChannel/;

test("a part of a room that is still arriving speaks through the one waiting line", () => {
  const own = /<(p|div|span|small)(?:\s[^<>]*)?\srole="status"[^<>]*>\s*(?:טוענ?ים?|טוען|פותח(?:ים)?|מחפש|קורא|מכין|בודקי?ם?)\s[^<>{}]*…\s*<\/\1>/;
  const left = files().filter(path => !KEPT.test(path) && path !== "src/components/WaitingLine.jsx").flatMap(path => read(path).split("\n").flatMap((line, at) => own.test(line) && !line.includes("style=") ? [`${path}:${at + 1}`] : []));
  assert.deepEqual(left, []);
});

test("the line tells the truth: seconds that passed, never a percentage, and announced once", () => {
  const line = read("src/components/WaitingLine.jsx"), code = line.replace(/^\s*\/\/.*$/gm, "");
  assert.match(code, /role="status" aria-busy="true"/); assert.match(code, /waiting-line-time" aria-hidden="true"/);
  assert.match(code, /CANONICAL_PROGRESS_TIMING\.engageAfterMs/); assert.doesNotMatch(code, /\{[^}]*\}\s*%|percent/);
});

test("the line is the meter of CanonicalProgress: no style of its own, no room of its own, and it is not in the frame", () => {
  const line = read("src/components/WaitingLine.jsx"), css = read("src/components/canonicalProgress.css");
  assert.match(line, /sod-canonical-progress-meter is-indeterminate/); assert.doesNotMatch(line, /\.css"/);
  assert.match(line, /position: "absolute"/); assert.match(line, /visibility: "hidden"/, "the seconds keep their place from the start");
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^@]*meter\.is-indeterminate>i\{animation:none\}/);
  assert.doesNotMatch(read("src/components/experience2029/SystemFrame2029.jsx"), /WaitingLine/);
});
