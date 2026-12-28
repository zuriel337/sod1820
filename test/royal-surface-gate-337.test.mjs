// THE PALACE'S OWN GATE, INSIDE THE EXISTING DESIGN SCAN (ZURIEL 26.12.2026; Design V2 §14.19): a new screen is royal, an existing one never becomes more generic, and art is free.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { approvedDesigns, judgeActions, judgeChange, judgeCss, judgeJsx } from "../scripts/lib/royalSurfaceRules2029.mjs";
import { designImpact } from "../scripts/closure-gate-2029.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), fixture = name => read(`test/fixtures/royal-surface/${name}`);
const asNew = names => names.map(name => ({ path: `src/pages/${name}`, before: null, after: fixture(name) }));
const rules = list => [...new Set(list.map(item => item.rule))].sort();

test("a new page of plain elements, shared components and its own art passes without one remark", () => {
  assert.deepEqual(judgeChange(asNew(["RoyalTrialPage2029.jsx", "royalTrialPage2029.css"])), { refused: [], noted: [] });
});

test("the same page written like any kit is refused, and each fault is named", () => {
  const { refused } = judgeChange(asNew(["GenericTrialPage2029.jsx", "genericTrialPage2029.css"]));
  assert.deepEqual(rules(refused), ["action without an identity", "box without a role", "browser dialog", "colour outside the palette", "font", "own button", "own dialog", "own error", "own field", "own loading", "private copy of a shared part", "stock colour"]);
  assert.ok(refused.every(item => item.items[0].what), "every refusal says what to do instead");
});

test("art stays free: light, glass, gradients, motion and 3D ask for no permission", () => {
  for (const css of [
    ".hall .r29-scenery{background:radial-gradient(circle,#5b3fa8,#050b1d 70%);filter:blur(2px);animation:drift 20s infinite}",
    ".gate [data-art]{background:linear-gradient(#ffd98a,#8a5a2e);border-radius:40px;box-shadow:0 0 60px #ffd98a}",
    ".hall{--room-sea:#0b6fae;--art-pearl:#fff4d8}", ".hall h1{color:var(--room-sea);text-shadow:0 2px 12px rgba(0,0,0,.5)}",
    ".hall .orb{border-radius:50%;background:var(--art-pearl);box-shadow:0 0 30px var(--room-sea);border:1px solid var(--s29-line)}",
    ".pool{backdrop-filter:blur(14px);background:color-mix(in srgb,var(--s29-page) 60%,transparent)}",
  ]) assert.deepEqual(judgeCss(css), [], css);
  assert.deepEqual(judgeJsx('<svg viewBox="0 0 9 9"><path fill="#ffd98a" d="M0 0"/></svg>'), []);
  assert.deepEqual(judgeJsx('<button type="button" data-art="gate" className="gate-door" onClick={open}><GateArt /></button>'), [], "a drawn door is a door");
});

test("a box is welcome once it says its role", () => {
  const box = "{background:var(--s29-panel);border:1px solid var(--s29-line);border-radius:14px}";
  assert.deepEqual(rules(judgeCss(`.result-card${box}`)), ["box without a role"]);
  for (const role of ['.answers [data-box="data"]', ".answers button", ".answers a.row", ".answers label"]) assert.deepEqual(judgeCss(role + box), [], role);
});

test("a new control brings its identity, wherever its handler stands in the tag, and an old one is left alone", () => {
  const path = "src/pages/Old2029Page.jsx", old = '<button onClick={() => a > b && open("x>y")}>ישן</button>', named = '<button onClick={() => { if (a > b) open(`>`); }} data-action-id="room.open">חדש</button>';
  const change = after => rules(judgeChange([{ path, before: old, after }]).refused);
  assert.equal(judgeActions(old).length, 1); assert.deepEqual(judgeActions(named), []); assert.deepEqual(judgeActions('<button data-action-id={id} type="button">x</button>'), []);
  assert.deepEqual(change(old.replace("ישן", "ניסוח אחר")), [], "a new wording asks for nothing"); assert.deepEqual(change(old + named), []); assert.deepEqual(change(named), []);
  assert.deepEqual(change(`${old}<button data-retry="true">שוב</button>`), ["action without an identity"]);
  assert.deepEqual(judgeActions("{/* <button> */}"), []);
});

test("an existing file may keep what it has, may not add to it, and may always lose it", () => {
  const old = ".a{color:#123456}.b{color:#234567}", path = "src/pages/old.css";
  const change = after => rules(judgeChange([{ path, before: old, after }]).refused);
  assert.deepEqual(change(`${old}.c{display:grid}`), []); assert.deepEqual(change(".a{color:#123456}"), []);
  assert.deepEqual(change(`${old}.c{color:#345678}`), ["colour outside the palette"]);
  const { refused: [found] } = judgeChange([{ path, before: old, after: `${old}.c{color:#345678}` }]);
  assert.equal(found.items.length, 1); assert.match(found.items[0].where, /^\.c$/, "it points at the new line and not at the old ones");
});

test("a room ZURIEL has approved keeps its own colours by naming the decision; a private button or a stock colour is still refused", () => {
  const css = "/* approved-design: 2d5450cb */\n.scroll{background:#123456;border:1px solid #234567;border-radius:12px}.x{color:#3b82f6}", { refused, noted } = judgeChange([{ path: "src/pages/scroll.css", before: null, after: css }]);
  assert.deepEqual(rules(noted), ["box without a role", "colour outside the palette"]); assert.deepEqual(rules(refused), ["stock colour"]);
  assert.deepEqual(approvedDesigns([{ after: css }]), ["2d5450cb"]);
});

test("the pull request says which tools were used and what was really checked", () => {
  const line = values => `text\nDESIGN_2029 ${JSON.stringify({ library: "r29-btn, FrameState", tools: "Product Design audit; Playwright", states: "loading, empty, error", checked: "390, 1440, day, parchment, night", look: "day, parchment and night: words clear on the picture, gold calm", decision: "Design V2 14.19", ...values })}`;
  const page = ["src/pages/New2029Page.jsx"];
  assert.equal(designImpact(["docs/a.md", "src/lib/x.js"], ""), "no-design");
  assert.throws(() => designImpact(["src/a.css"], ""), /missing library/); assert.throws(() => designImpact(["src/a.css"], line({ tools: "…" })), /missing tools/);
  assert.throws(() => designImpact(["src/a.css"], line({ look: undefined })), /missing look/); assert.throws(() => designImpact(["src/a.css"], line({ look: "good in the dark" })), /light, parchment and dark/); assert.ok(designImpact(["src/a.css"], line({ look: "not looked: a comment only" })));
  assert.throws(() => designImpact(["src/a.css"], line({ checked: "looks good" })), /widths/); assert.ok(designImpact(["src/a.css"], line({ checked: "לא נבדק בדפדפן: שינוי הערה בלבד" })));
  assert.ok(designImpact(page, line(), { added: page })); assert.throws(() => designImpact(page, line({ tools: "Playwright" }), { added: page }), /design tool/);
  assert.throws(() => designImpact(page, line({ states: "loading" }), { added: page }), /empty state/);
  assert.throws(() => designImpact(["src/a.css"], line(), { approved: ["2d5450cb"] }), /2d5450cb/); assert.ok(designImpact(["src/a.css"], line({ decision: "2d5450cb" }), { approved: ["2d5450cb"] }));
});

test("the gate is the existing one: the design scan checks the change, the live contracts run it, and every agent is led to one skill", () => {
  const flow = read(".github/workflows/live-contracts-2029.yml");
  assert.match(flow, /report-design-families-2029\.mjs --check --base=/); assert.match(flow, /designImpact\(files, pr\.body/);
  assert.equal(read(".claude/skills/royal-design/SKILL.md"), read(".agents/skills/royal-design/SKILL.md"), "Claude and Codex open the same skill");
  for (const file of ["CLAUDE.md", "AGENTS.md", "docs/agent-workflows/prompt-master.md", "docs/agent-workflows/shared-skills.md", "SOD1820_DESIGN_CONTRACT_V2.md"]) assert.match(read(file), /royal-design\.md/, `${file} leads to it`);
  const skill = read("docs/agent-workflows/royal-design.md");
  // The proof of continuity (ZURIEL 26.12.2026, journal a87f708b): every environment has its line, and one that was not tried says so.
  const proof = read("docs/agent-workflows/shared-skills.md").split("### הוכחת ההמשכיות")[1] || "";
  for (const place of ["Claude", "Codex", "Work", "GPT"]) assert.match(proof.split("\n").find(line => line.startsWith(`| **${place}`)) || "", /אומת|טרם אומתה/, `${place} has a line in the proof of continuity`);
  for (const word of ["Product Design", "Creative Production", "frontend-design", "taste-critique", "threejs-scene", "exploded-view", "Playwright", "DESIGN_2029", "UNVERIFIED"]) assert.ok(skill.includes(word), word);
  for (const [, path] of skill.matchAll(/`(\.claude\/skills\/[a-z-]+\/SKILL\.md|scripts\/[\w/.-]+\.mjs|test\/[\w.-]+\.mjs|src\/[\w/.-]+\.js)`/g)) assert.ok(read(path).length, path);
});
