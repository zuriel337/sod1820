// Name analysis in the calculators — client side and wiring (PR #1660). The server contract, evidence, lock and content boundary are
// proven against the real handler in name-reading-server-2029.test.mjs; the browser behaviour (four lenses, handshake, mobile) is proven
// in the acceptance run (docs/reviews/name-reading-20261204/).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const code = (src) => src.replace(/\/\/.*$/gm, "");
const comp = read("src/components/gematria2029/CalculatorNameAnalysis2029.jsx");
const page = read("src/pages/CalculatorPro2029Page.jsx");
const community = read("src/pages/CommunityCalculator2029Page.jsx");
const edge = read("supabase/functions/ai-analyze/index.ts");
const api = read("src/lib/aiAnalysis.js");
const apiBase = read("src/lib/supabaseApi2029.js");

test("one list, four lenses: word=name_lab, destiny=name_destiny, love/work=name_domain; Pro and community show all four from the same list", () => {
  assert.match(comp, /kind: "name_lab"/);
  assert.match(comp, /kind: "name_destiny"/);
  assert.equal([...comp.matchAll(/kind: "name_domain"/g)].length, 2);
  assert.match(comp, /export const NAME_ANALYSIS_LENSES = Object\.freeze\(Object\.keys\(LENSES\)\)/);
  assert.match(comp, /lenses = NAME_ANALYSIS_LENSES/);
  assert.doesNotMatch(community, /NAME_READING_LENSES|lenses=/, "no second list in the community page");
  assert.doesNotMatch(page, /lenses=/);
  for (const title of ["ניתוח השם", "אופי וייעוד", "זוגיות", "דרך ופרנסה"]) assert.ok(comp.includes(`button: "${title}"`), title);
});

test("the old client-side pack/evidence modules are gone: the server is the only builder of facts (no parallel mechanism)", () => {
  assert.equal(existsSync(new URL("../src/lib/research/nameAnalysisFactPack2029.js", import.meta.url)), false);
  assert.equal(existsSync(new URL("../src/lib/research/nameAnalysisEvidence2029.js", import.meta.url)), false);
  assert.doesNotMatch(comp, /nameAnalysisFactPack|nameAnalysisEvidence|buildNameAnalysisFactPack|loadNameAnalysisEvidence/);
  assert.doesNotMatch(code(comp), /facts:|buildAiFacts/, "no facts leave the client for a name reading");
});

test("no provider call on render: one analyze call, only inside the click handler; effects never call it", () => {
  const body = code(comp);
  assert.equal([...body.matchAll(/analyze\(/g)].length, 1);
  assert.match(body, /const run = async/);
  for (const m of body.matchAll(/useEffect\(\(\) => \{[\s\S]*?\}, \[[^\]]*\]\);/g)) assert.doesNotMatch(m[0], /analyze\(|run\(|emit\(/);
  assert.doesNotMatch(body, /functions\.invoke|KIND_HINT|SYSTEM\s*=|api\.anthropic|generativelanguage|localStorage|sessionStorage|supabase/);
  assert.match(body, /onClick=\{\(\) => run\(lens\)\}/);
});

test("privacy: the name goes only through nameReading (no style log, no analytics props), the memo is per account and wiped on change", () => {
  assert.match(code(comp), /nameReading: \{ expression, methodKey, domain: LENSES\[lens\]\.domain \|\| "" \}/);
  assert.match(code(comp), /emit\("calculator_2029", "name_analysis_requested", \{ props: \{ surface, lens, again \} \}\)/, "the event carries no name");
  assert.match(comp, /useAuth\(\)/);
  assert.match(comp, /memoOwner !== owner\) sessionMemo\.clear\(\)/);
  assert.match(comp, /addEventListener\("pagehide", wipe\)/);
  assert.match(comp, /`\$\{owner\}\|\$\{lens\}\|\$\{expression\}\|\$\{methodKey\}`/);
  assert.match(comp, /MEMO_MAX/);
  // getNameReading never reaches the style-learning log and never sends facts.
  const fn = apiBase.slice(apiBase.indexOf("async function getNameReading"), apiBase.indexOf("export async function getAiAnalysis"));
  assert.doesNotMatch(fn, /logAiAnalysis|facts:|ref_name|user_ref/);
  assert.match(apiBase, /if \(nameReading\) return getNameReading\(/);
  assert.match(api, /if \(nameReading\) return getAiAnalysis\(\{ kind, again, surface, nameReading \}\);/);
});

test("version handshake: a name reading is accepted only with the same contract, kind and domain; every other answer is a refusal", () => {
  const fn = apiBase.slice(apiBase.indexOf("async function getNameReading"), apiBase.indexOf("export async function getAiAnalysis"));
  assert.match(apiBase, /export const NAME_READING_CONTRACT = 'name-reading-v1';/);
  assert.match(fn, /contract: NAME_READING_CONTRACT/);
  assert.match(fn, /data\?\.reading_contract === NAME_READING_CONTRACT && data\?\.reading_kind === kind/);
  assert.match(fn, /\(data\?\.reading_domain \|\| ''\) === domain/);
  assert.match(fn, /if \(!accepted\) return refuse\('contract'\)/);
  assert.doesNotMatch(fn, /return data\.analysis\b/, "the bare analysis string is never returned for a name reading");
  assert.match(comp, /contract: "הקריאה אינה זמינה כרגע — גרסת השרת עדיין אינה תואמת/);
});

test("engine facts and the symbolic reading are shown separately; failures say why", () => {
  assert.match(comp, /aria-label="עובדות מהמנוע"/);
  assert.match(comp, /קריאה סמלית · פרשנות, לא חישוב/);
  assert.match(comp, /<EngineFacts evidence=\{value\.evidence\} \/>/);
  for (const reason of ["quota", "no_material", "contract", "availability", "content_guard"]) assert.match(comp, new RegExp(`\\b${reason}:`));
  assert.match(comp, /aria-busy=\{busy === lens\}/);
  assert.match(comp, /setInterval\(\(\) => setSeconds/, "live elapsed seconds while a request runs");
  assert.match(comp, /role="status"/);
});

test("mounted once in the Pro calculator, lazy (Speed Law), behind the same action lock as the AI analysis", () => {
  assert.equal([...page.matchAll(/<CalculatorNameAnalysis2029 /g)].length, 1);
  assert.match(page, /const CalculatorNameAnalysis2029 = React\.lazy\(\(\) => import\("\.\.\/components\/gematria2029\/CalculatorNameAnalysis2029\.jsx"\)\);/);
  assert.doesNotMatch(page, /^import CalculatorNameAnalysis2029/m);
  assert.match(page, /canonicalSelection && !actionsLocked && info\.hebrewApplicable && !isNumeric/);
  assert.match(page, /selection=\{canonicalSelection\}/);
});

test("community calculator: lazy, single-name mode only, behind the same action lock as its AI, all four lenses", () => {
  assert.equal([...community.matchAll(/<CalculatorNameAnalysis2029 /g)].length, 1);
  assert.match(community, /const CalculatorNameAnalysis2029 = lazy\(\(\) => import\("\.\.\/components\/gematria2029\/CalculatorNameAnalysis2029\.jsx"\)\);/);
  assert.doesNotMatch(community, /^import CalculatorNameAnalysis2029/m);
  assert.match(community, /mode === "name" && !r2 && selected && !model\.actionsLocked/);
  assert.match(community, /variant="community"/);
});

test("ai-analyze prompts: name_destiny / name_domain keep their closed prompts; the shared SYSTEM is unchanged", () => {
  const destiny = edge.slice(edge.indexOf("const SYSTEM_NAME_DESTINY ="), edge.indexOf("const SYSTEM_GUIDE ="));
  assert.match(edge, /name_destiny: "/);
  assert.match(edge, /name_domain: "/);
  assert.match(edge, /const baseSystem = nameReq\?\.kind === "name_destiny" \? SYSTEM_NAME_DESTINY : nameDomain \? systemNameDomain\(nameDomain\) : SYSTEM;/);
  assert.match(destiny, /אל תחבר, תחסיר או תשווה מספרים/);
  assert.match(destiny, /אל תסיק תכונה מסוג השיטה או מגודל המספר/);
  assert.match(destiny, /אל תמציא ביטויים/);
  assert.match(destiny, /לא קביעה על אדם ולא ניבוי/);
  assert.match(destiny, /תאריכים או אירועים עתידיים/);
  assert.match(destiny, /אל תתייחס למבנה הקלט/);
  assert.match(destiny, /״החוט המשותף —״, ״אופי —״, ״ייעוד —״, ״מסר —״/);
  assert.match(destiny, /בלי בריאות, מחלות או גוף/);
  assert.match(destiny, /בלי ניבוי נישואין, גירושין/);
  assert.match(destiny, /אין עדיין בסיס בביטויים/);
  assert.match(edge, /name_lab: "מעבדת-שם:[^"]*לא כאל אדם/, "the existing name_lab word-only guard stays");
  assert.match(edge, /ואל תסיק מהן על אדם/);
});
