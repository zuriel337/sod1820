import { readFileSync } from "node:fs";
import { classifyItem, ownerRecord, prGate, CLASSES, MAX_OWNED_MENTIONS } from "/home/user/sod1820/scripts/closure-gate-2029.mjs";
const rows = JSON.parse(readFileSync("/tmp/claude-0/cleanup/park-rows.json", "utf8"));
const board = JSON.parse(readFileSync("/tmp/claude-0/board.json", "utf8"));
const RET = "הבעלים מבקש חידוש מ־ZURIEL: עדכון מול main, 9 בדיקות החובה ירוקות והכרעה בחפיפות שהשער מדווח; עד אז אינה חוסמת פיתוח";
const built = rows.map((r, k) => ({ id: `drill-${k}`, task_key: "CLEANUP_PACKAGE_337_20261202", from_actor: "CLAUDE", status: "PARKED; CLEANUP_PACKAGE_337_20261202", created_at: new Date().toISOString(),
  topic: `השהיה מתועדת: ${r.tag}`, what_we_did: `סיבה: ${r.reason}\nבעלים: ${r.owner}\nתנאי חזרה: ${r.ret || RET}\nמקור ההכרעה: ZURIEL אישר את חבילת הניקוי 2.12.2026 (CLEANUP_PACKAGE_337_20261202). השהיה אינה מחיקה: הענף וההיסטוריה נשארים.`, open_threads: "", assignment_scope: "השהיה מתועדת (שער הסגירה, PARKED_RECORDED)" }));
const ctx = { worklogOk: true, rows: built, required: [], mergedSupersedes: {}, openNumbers: new Set(board.filter(i => i.kind === "pr").map(i => i.number)) };
let ok = 0, bad = [];
for (const [k, r] of rows.entries()) for (const name of r.items) {
  const item = name.startsWith("#") ? board.find(i => i.number === Number(name.slice(1))) : board.find(i => i.branch === name);
  if (!item) { bad.push(`${name}: not on the board`); continue; }
  const c = classifyItem(item, ctx);
  if (c.cls === "PARKED_RECORDED") ok++; else bad.push(`${name}: ${c.cls} (${(c.reasons || [])[0] || ""})`);
}
console.log(`parked recognised: ${ok} items; not recognised: ${bad.length}`); bad.slice(0, 8).forEach(b => console.log("  " + b));
// #1637 after the plan: closed PRs leave the board, parked items stop blocking
const closed = new Set([1515, 1516, 1476]);   // #1595 is parked (superseded subject to #1637 being taken in), not closed
const after = board.filter(i => !(i.kind === "pr" && closed.has(i.number))).map(i => {
  const name = i.kind === "pr" ? `#${i.number}` : i.branch;
  const parked = rows.some(r => r.items.includes(name));
  return parked ? { ...i, cls: "PARKED_RECORDED" } : i;
});
const me = after.find(i => i.number === 1637);
const body = readFileSync("/tmp/claude-0/body1637.txt", "utf8");
console.log("#1637 gate BEFORE the plan:", JSON.stringify(prGate({ number: 1637, body, items: board, contains: () => false }).problems));
console.log("#1637 gate AFTER the plan :", JSON.stringify(prGate({ number: 1637, body, items: after, contains: () => false })));
