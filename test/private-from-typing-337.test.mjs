// Private research is remembered from the typing (journal 1db7b115 §1, package י13): private at any moment between typing and sending
// means neither the word nor the number reaches the search log or the trends. Typing or submitting it again while public lifts it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { JSDOM } from "jsdom";

const store = new Map();
globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const dom = new JSDOM("<!doctype html><body></body>", { url: "https://sod1820.co.il/" });
globalThis.window = dom.window; globalThis.document = dom.window.document;
document.cookie = "vb=browser";
globalThis.IS_REACT_ACT_ENVIRONMENT = false;

const sent = [];
globalThis.__rpc = async (name, args) => { sent.push(args.p_term); return {}; };
globalThis.__profile = async () => [];
const wait = ms => new Promise(done => setTimeout(done, ms));
const SETTLED = 2100; // the calculator's 240ms and the log's 1500ms

const stubs = {
  "supabase.js": "export const supabase = { rpc: (...a) => globalThis.__rpc(...a), from: () => ({ select: () => ({ eq: () => ({ eq: () => ({ eq: () => ({ limit: async () => ({ data: [] }) }) }) }) }) }) };",
  "siteActivity2029.js": "export const startSiteActivity = () => () => {}; export const recordSiteActivity = () => {};",
  "calculatorOutcome2029.js": "export const recordFirstCompute = () => {}; export const recordComputeFailed = () => {}; export const recordComputeEmpty = () => {};",
  "numberCoreProjection.js": "export const fetchNumberMethodProfile = phrase => globalThis.__profile(phrase);",
  "gematriaTrace.js": "export const fetchGematriaMethodTrace = async () => null;",
  "calculator2029FastPreview.js": "export const buildCalculator2029FastPreview = () => ({ methods: [] });",
  "calculator2029Input.js": "export const classifyCalculatorInput = v => { const e = String(v ?? '').trim(); return { expression: e, hebrewApplicable: !!e, englishApplicable: false }; }; export const filterProfileRowsForInput = r => r; export const isEnglishMethodKey = () => false;",
  "calculator2029English.js": "export const buildEnglishLaneRows = () => [];",
  "calculator2029Ledger.js": "export const ledgerFromFinding = () => null;",
  "calculator2029Model.js": "export const normalizeCalculatorMethods = r => r;",
  "siteSearch2029.js": "export const fetchSiteSearch2029 = async () => {}; export const SITE_SEARCH_GROUPS = []; export const siteSearchEligible = t => t.length > 1; export const siteSearchItems = () => []; export const siteSearchSeries = () => []; export const siteSearchTerm = q => String(q).trim();",
  "siteSearchPlaces2029.js": "export const siteSearchPlaces = () => [];",
  "destinations.js": "export const suggestions = () => [];",
  "closedAreas2029.js": "export const closedAreaFlag = () => null; export const publicReleaseLock = () => ({ enabled: false });",
  "publicReadingRelease2029.js": "export const PUBLIC_READING_PRODUCTION_ARTIFACT = false;",
  "AuthContext.jsx": "export const useAuth = () => ({ isAdmin: false });",
  "featureState.js": "export const useLiveLocks = () => ({});",
};
const out = await build({
  stdin: { resolveDir: new URL("..", import.meta.url).pathname, contents: `
    export { logSearch2029, recordResearchTrend } from "./src/lib/searchLog2029.js";
    export { setAnon } from "./src/lib/privacy.js";
    export { draftPrivacy, privacyStamp } from "./src/lib/privacyHold.js";
    export { useCalculatorRow } from "./src/lib/research/useCalculatorRow.js";
    export { useSiteSearch2029 } from "./src/components/experience2029/useSiteSearch2029.js";
    export { createElement } from "react"; export { createRoot } from "react-dom/client"; export { flushSync } from "react-dom";` },
  bundle: true, format: "esm", write: false, platform: "browser", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent",
  plugins: [{ name: "stubs", setup(b) { b.onLoad({ filter: /\.(js|jsx)$/ }, args => { if (args.path.includes("node_modules")) return undefined; const contents = stubs[args.path.split("/").pop()]; return contents ? { contents, loader: "js" } : undefined; }); } }],
});
const m = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

const log = async (term, since, during = () => {}) => {
  sent.length = 0;
  m.logSearch2029(term, 1, "gematria", { since, settleMs: 20, rpc: globalThis.__rpc, trend: async t => { sent.push("trend:" + t); } });
  during(); await wait(60);
  return [...sent];
};
const typed = text => { const field = m.draftPrivacy(); field.type(text); return field; };

test("the four starts and ends: only public from typing to sending is recorded, once", async () => {
  m.setAnon(false);
  assert.deepEqual(await log("פתוח", typed("פתוח").stamp), ["trend:פתוח", "פתוח"]);
  m.setAnon(true); let field = typed("שלום"); m.setAnon(false);
  assert.deepEqual(await log("שלום", field.stamp), [], "typed in private, switched off before the answer");
  field = typed("אמת"); m.setAnon(true);
  assert.deepEqual(await log("אמת", field.stamp), [], "typed in public, private at sending");
  field = typed("נסתר");
  assert.deepEqual(await log("נסתר", field.stamp), [], "private from start to end");
  m.setAnon(false);
});
test("private in the middle counts, and a word typed in part before it stays out", async () => {
  m.setAnon(false);
  const field = typed("של"); m.setAnon(true); field.type("שלו"); m.setAnon(false); field.type("שלום");
  assert.deepEqual(await log("שלום", field.stamp), []);
  field.type(""); field.type("ברכה");
  assert.deepEqual(await log("ברכה", field.stamp), ["trend:ברכה", "ברכה"], "a new word in the same field is recorded again");
  assert.deepEqual(await log("חסד", undefined, () => { m.setAnon(true); m.setAnon(false); }), [], "on and off while the log waits");
});
test("the trends are not joined when private came on while the word was looked up", async () => {
  m.setAnon(false);
  const since = m.privacyStamp(); let joined = false;
  const done = await m.recordResearchTrend("אור", 207, { since, find: async () => { m.setAnon(true); m.setAnon(false); return null; }, send: () => { joined = true; } });
  assert.equal(done, false); assert.equal(joined, false);
});

async function mount(hook, args = []) {
  const box = document.createElement("div"), root = m.createRoot(box), api = {};
  const Probe = ({ list }) => { api.value = hook(...list); return null; };
  const render = list => m.flushSync(() => root.render(m.createElement(Probe, { list })));
  render(args); await wait(20);
  return { api, render, close: () => root.unmount() };
}
const rows = [{ methodKey: "רגיל", computedValue: 376 }];
const calculator = async (word, { startPrivate = false, endPrivate = false, middle = false, cached = false } = {}) => {
  let answer; globalThis.__profile = () => new Promise(done => { answer = done; });
  const h = await mount(m.useCalculatorRow, [""]);
  if (cached) { // the word is already known from an earlier public search in this page
    globalThis.__profile = async () => rows;
    m.setAnon(false); h.api.value.setDraft(word); await wait(SETTLED); h.api.value.setDraft(""); await wait(20);
  }
  sent.length = 0;
  m.setAnon(startPrivate); h.api.value.setDraft(word);
  if (middle) { m.setAnon(true); m.setAnon(false); }
  m.setAnon(endPrivate);
  await wait(320); answer?.(rows); await wait(SETTLED - 320);
  h.close(); m.setAnon(false);
  return sent.filter(Boolean);
};
test("calculator, answer still loading: the choice made while typing holds", async () => {
  assert.deepEqual(await calculator("טוב"), ["טוב"]);
  assert.deepEqual(await calculator("צדק", { startPrivate: true }), []);
  assert.deepEqual(await calculator("רוח", { endPrivate: true }), []);
  assert.deepEqual(await calculator("נפש", { startPrivate: true, endPrivate: true }), []);
  assert.deepEqual(await calculator("חיים", { middle: true }), []);
});
test("calculator, answer from the cache: a private typing sends nothing after the switch goes off", async () => {
  assert.deepEqual(await calculator("זכות", { startPrivate: true, cached: true }), []);
});

const siteSearch = async (word, { startPrivate = false, endPrivate = false, middle = false } = {}) => {
  m.setAnon(false);
  const h = await mount(m.useSiteSearch2029, [""]);
  sent.length = 0;
  m.setAnon(startPrivate); h.render([word]); await wait(100);
  if (middle) { m.setAnon(true); m.setAnon(false); }
  m.setAnon(endPrivate); h.render([word]);
  await wait(1700);
  h.close(); m.setAnon(false);
  return [...sent];
};
test("site search: the same four starts and ends, and the middle", async () => {
  assert.deepEqual(await siteSearch("גאולה"), ["גאולה"]);
  assert.deepEqual(await siteSearch("משיח", { startPrivate: true }), []);
  assert.deepEqual(await siteSearch("ישראל", { endPrivate: true }), []);
  assert.deepEqual(await siteSearch("ציון", { startPrivate: true, endPrivate: true }), []);
  assert.deepEqual(await siteSearch("ירושלים", { middle: true }), []);
});
test("the three other screens pass the choice made while typing", () => {
  const read = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.match(read("src/pages/Calculator2029Page.jsx"), /logSearch\(phrase, regularValueOfRows\(rows\), "gematria", \{ since \}\)/);
  // The community page has one call, after an action on the result, for both of its fields and with the stamp of each.
  assert.match(read("src/pages/CommunityCalculator2029Page.jsx"), /\[field1, state\.name1, [\s\S]{0,120}\[field2, state\.name2, [\s\S]{0,400}logSearch\(name, result\.value, "gematria", \{ since: field\.stamp \}\)/);
  assert.match(read("src/pages/Number2029Page.jsx"), /logSearch\(raw, [^\n]*"gematria", \{ since \}\)/);
  assert.match(read("src/components/number2029/FusionNumberStage2029.jsx"), /onSearch\(q\.trim\(\),\{since:\w+\.stamp\}\)/);
});

test("an edit of a privately typed word stays private: a letter before, in the middle, after, or a paste around it", async () => {
  for (const [first, edited] of [["מלך", "המלך"], ["376", "1376"], ["מלך", "מלאך"], ["מלך", "מלכות"], ["מלך", "והמלכה"]]) {
    m.setAnon(true); const field = typed(first); m.setAnon(false); field.type(edited);
    assert.deepEqual(await log(edited, field.stamp), [], `${first} -> ${edited}`);
  }
});
test("a cleared field, or a word that shares neither end, is a new public word", async () => {
  m.setAnon(true); const field = typed("מלך"); m.setAnon(false);
  field.type(""); field.type("המלך");
  assert.deepEqual(await log("המלך", field.stamp), ["trend:המלך", "המלך"], "cleared first");
  m.setAnon(true); field.type(""); field.type("מלך"); m.setAnon(false); field.type("דוד");
  assert.deepEqual(await log("דוד", field.stamp), ["trend:דוד", "דוד"], "replaced by another word");
});
test("a paste that drops, adds or swaps separators, nikud or invisible marks inside a private name keeps it private", async () => {
  const cases = [["אבנר שלום", "מר אבנרשלום לוי"], ["ג׳וזף", "מר גוזף לוי"], ["אבנר בן־דוד", "מר בנדוד כהן"], ["אבנרשלום", "מר אבנר שלום לוי"], ["אבנר שלום", "מר אבנר\u200f\u00a0שלום לוי"],
    ["אבנר שלום", "מר אַבְנֵר_שָׁלוֹם לוי"], ["שלום", "מר \ufb2aלום לוי"], ["Abner", "mr. AB-NER levi"], ["אבנר שלום", "מר אב.נר ש.לום לוי"]];
  for (const [first, pasted] of cases) {
    m.setAnon(true); const field = typed(first); m.setAnon(false); field.type(pasted);
    assert.deepEqual(await log(pasted, field.stamp), [], `${first} -> ${pasted}`);
  }
  m.setAnon(true); const field = typed("אבנר שלום"); m.setAnon(false); field.type("יד חזקה");
  assert.deepEqual(await log("יד חזקה", field.stamp), ["trend:יד חזקה", "יד חזקה"], "an unrelated text is still a new public word");
});
test("words that return whole to a rebuilt page keep the choice they were typed under", async () => {
  m.setAnon(true); typed("יונתן חסוי"); m.setAnon(false);
  let field = m.draftPrivacy(); field.type(""); field.type("יונתן חסוי");
  assert.deepEqual(await log("יונתן חסוי", field.stamp), []);
  field.type("יונתן חסויי");
  assert.deepEqual(await log("יונתן חסויי", field.stamp), [], "and so do their edits");
  field.type(""); field.type("יונתן חסוי");
  assert.deepEqual(await log("יונתן חסוי", field.stamp), ["trend:יונתן חסוי", "יונתן חסוי"], "a cleared field is a new start");
  typed("גלוי לגמרי"); field = typed("גלוי לגמרי");
  assert.deepEqual(await log("גלוי לגמרי", field.stamp), ["trend:גלוי לגמרי", "גלוי לגמרי"], "a public word stays public");
});
