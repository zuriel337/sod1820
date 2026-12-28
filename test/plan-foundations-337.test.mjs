// The reminder of the canonical plan: what still blocks is shown at the start of every session, from the plan itself.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { PLAN_FILE, guidanceNotice, planFoundations, planNotice, planProblems } from "../scripts/lib/planFoundations2029.mjs";

const plan = (rows, date = "2026-12-26") => `text\n<!-- foundations-checked: ${date} · main 0000000000 -->\n\n| סימן | יסוד | חבילות | סיווג | תלוי ב | מה ייבנה פעמיים | נסגר כאשר |\n|---|---|---|---|---|---|---|\n${rows.join("\n")}\n\n#### הסדר\n| י9 | לא מהרשימה | 1 | חוסם | — | x | y |\n`;
const A = "| י1 | זהות אחת: ביטוי ושיטה | 12 | חוסם | — | מיפוי לאחור | מזהה אחד |", B = "| י2 | מדריך | 8 | אחר כך | י1 | — | צעד לפי מזהה |";

test("what blocks is named with its package, and the rest is only counted", () => {
  const [head, list, ...rest] = planNotice(plan([A, B]), Date.parse("2026-12-27"));
  assert.match(head, /\(2, מהם 1 חוסמים/); assert.match(list, /י1 זהות אחת \(12\)/); assert.doesNotMatch(list, /מדריך/); assert.deepEqual(rest, []);
});

test("a list nobody checked for two weeks says so", () => {
  assert.match(planNotice(plan([A]), Date.parse("2027-01-20")).join("\n"), /לא נבדקה 25 ימים/);
});

test("a plan without the list prints nothing", () => { assert.deepEqual(planNotice("# plan"), []); assert.deepEqual(planNotice(""), []); });

test("a broken row is found: class, double mark, missing reason, unknown dependency", () => {
  assert.deepEqual(planProblems(planFoundations(plan([A, B]))), []);
  const bad = planProblems(planFoundations(plan([A, "| י1 | שני | 3 | אולי | י7 |  |  |"])));
  assert.equal(bad.length, 5, bad.join("\n"));
});

test("the list of the canonical plan is whole", t => {
  const now = planFoundations(fs.readFileSync(PLAN_FILE, "utf8"));
  if (!now) { t.skip("the list is not in this branch yet"); return; }
  assert.deepEqual(planProblems(now), []);
});

test("a session on an older branch is told that its instructions are old, and how to read today's", () => {
  const [line, ...rest] = guidanceNotice(["src/pages/Home.jsx", "docs/agent-workflows/royal-design.md", "AGENTS.md"]);
  assert.match(line, /royal-design\.md, AGENTS\.md/); assert.match(line, /git merge origin\/main/); assert.doesNotMatch(line, /Home/); assert.deepEqual(rest, []);
  assert.deepEqual(guidanceNotice(["src/pages/Home.jsx", "docs/agent-workflows-old.md"]), []); assert.deepEqual(guidanceNotice([]), []);
});
