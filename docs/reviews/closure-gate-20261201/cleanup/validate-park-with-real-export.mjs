import { readFileSync } from "node:fs";
import { classifyItem, prGate } from "/home/user/sod1820/scripts/closure-gate-2029.mjs";
const board = JSON.parse(readFileSync("/tmp/claude-0/board.json", "utf8"));
const rows = JSON.parse(readFileSync("export-sample-5-rows.json", "utf8"));
const ctx = { worklogOk: true, rows, required: [], mergedSupersedes: {}, openNumbers: new Set(board.filter(i => i.kind === "pr").map(i => i.number)) };
const out = {};
for (const n of [1447, 1478, 1585, 1595]) { const c = classifyItem(board.find(i => i.number === n), ctx); out[n] = c.cls; }
console.log("REAL-EXPORT classification:", JSON.stringify(out));
const items = board.filter(i => !(i.kind === "pr" && [1515, 1516, 1476].includes(i.number))).map(i => i.kind === "pr" && out[i.number] ? { ...i, cls: out[i.number] } : i);
const body = readFileSync("/tmp/claude-0/body1637.txt", "utf8");
console.log("#1637 after the REAL export rows:", JSON.stringify(prGate({ number: 1637, body, items, contains: () => false })));
