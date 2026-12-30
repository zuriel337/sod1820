// Foundation 3 (337, 26.12.2026): the number page, the Hall, the books and the verses name a finding with the one existing identity,
// so two people who found the same thing in different rooms hold the same finding.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { DEPTH_METHODS, METHODS } from "../src/lib/gematria.js";
import { buildCalculatorSavedEntity as calculator, matchingSavedCalculatorPhrase as match } from "../src/lib/research/calculatorSavedEntity2029.js";
import { composedFindingId, gematriaFindingIdentity, localMethodVersion, readGematriaFindingId } from "../src/lib/research/gematriaFindingIdentity.js";
import { numberCutCode, numberCutOrdinals } from "../src/lib/research/numberCutAddress2029.js";
import { createResearchContext } from "../src/lib/research/researchContext.js";
import { continueResearchPathContext, sameResearchPathStep } from "../src/lib/research/researchPathRuntime.js";
import { researchPathStepsForSave } from "../src/lib/research/researchPathSave2029.js";
import { stationFindingId, withMethodVersion } from "../src/lib/research/stationFinding.js";
import { setHouse, setStationStyle } from "../src/lib/journeys2029/journeyModel2029.js";
import { stationTrace } from "../src/lib/journeys2029/journeyPath2029.js";
import { applyResearchOps, emptyResearchState, makeResearchOp } from "../src/lib/research/researchSyncState.js";
import { entityForList, sameItem } from "../src/lib/research/itemIdentity2029.js";
import { recentKept } from "../src/lib/research/savedStrip2029.js";

const live = JSON.parse(readFileSync(new URL("./fixtures/method-versions-20261226.json", import.meta.url), "utf8"));
const bundle = async contents => import(`data:text/javascript;base64,${Buffer.from((await build({ stdin: { contents, resolveDir: new URL("..", import.meta.url).pathname, loader: "jsx" }, bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic",
  plugins: [{ name: "alone", setup(b) { // the row of actions itself, with only its surroundings replaced
    const plain = { "AuthContext.jsx": "export const useAuth=()=>({user:{id:'u'}})", "ResearchProvider.jsx": "export const useResearch=()=>globalThis.research", "Sod2029Shell.jsx": "export const use2029Shell=()=>({})", "publicLaunch2029.js": "export const personalActionsLocked=()=>false",
      "PersonalSaveButton2029.jsx": "export default ({entity})=>{globalThis.kept=entity;return null}", "NavigationIcon2029.jsx": "export default ()=>null", "FindingShare2029.jsx": "export default ()=>null" };
    b.onResolve({ filter: /\.jsx?$/ }, a => { const file = a.path.split("/").at(-1); return /ResearchActions2029\.jsx$/.test(a.importer) && plain[file] ? { path: file, namespace: "plain" } : null; });
    b.onLoad({ filter: /.*/, namespace: "plain" }, a => ({ contents: plain[a.path], loader: "jsx" })); } }], define: { "import.meta.env": "{}" }, banner: { js: "import{createRequire}from'node:module';const require=createRequire(process.cwd()+'/x.js');" } })).outputFiles[0].text).toString("base64")}`);
const hall = await bundle(`export * from "./src/components/heichal/methods/kept.js"; export { renderToStaticMarkup } from "react-dom/server"; export { createElement } from "react"; export { default as Actions } from "./src/components/experience2029/ResearchActions2029.jsx";`);
// What the row of actions of the number page and of the Hall hands to the one save button.
const room = (props, saved = [], cart = [], pinned = []) => { globalThis.research = { saved, cart, pinned, isPinned: id => pinned.some(row => row.id === id) }; const html = hall.renderToStaticMarkup(hall.createElement(hall.Actions, props)); return { item: globalThis.kept, html }; };
const word = { expression: "משיח", method: "רגיל", label: "רגיל", result: 358 };
const pick = (methodKey, resultValue, more) => ({ expression: "משיח", methodKey, methodVersion: localMethodVersion(methodKey), methodLabel: methodKey, resultValue, ...more });

test("the browser's engine states the version of every method exactly as the live registry does, and none for a retired table", () => {
  for (const { key } of [...METHODS, ...DEPTH_METHODS]) assert.equal(localMethodVersion(key), live.second.includes(key) ? 2 : live.first.includes(key) ? 1 : undefined, key);
  for (const key of [...live.retired, "", null, "x"]) assert.equal(localMethodVersion(key), null, String(key));
});

test("the same finding from the calculator, the number page and the Hall is one finding, and the value never names it", () => {
  const theirs = calculator(pick("רגיל", 358)), here = room({ ...word, root: 358 }).item, inHall = room({ ...word, link: "/heichal?lab=methods&w=x" }).item;
  assert.ok(theirs.metadata.findingId); assert.equal(here.metadata.findingId, theirs.metadata.findingId); assert.equal(inHall.metadata.findingId, theirs.metadata.findingId);
  assert.deepEqual([here.id, here.type, here.metadata.root, here.metadata.method], ["phrase:משיח", "phrase", 358, "רגיל"], "an item that is saved today keeps its name");
  assert.equal(inHall.link, "/heichal?lab=methods&w=x", "the way back is the room it was found in");
  // the second reader began with another method, so the same finding sits in another kind of row
  const other = calculator(pick("מסתתר", 1358)), second = room(word, [other]).item;
  assert.notEqual(second.id, other.id); assert.equal(second.metadata.findingId, theirs.metadata.findingId);
});

test("a second method of a saved expression is added beside it and never writes over it", () => {
  const first = room(word).item, second = room({ expression: "משיח", method: "אטבח_רבנו_חנאל", label: "אטב״ח", result: 352 }, [first]);
  assert.equal(second.item.type, "finding"); assert.equal(second.item.id, second.item.metadata.findingId);
  assert.equal(readGematriaFindingId(second.item.id).methodVersion, 2);
  assert.doesNotMatch(second.html, /לא אומתה בשמירה/);
  assert.match(room(word, [], [first]).html, /במחקר/);
});

// Journal 1db7b115, cases 2 and 4 (30.12.2026): each list knows a finding by the finding, never by the words alone.
const PAIR = { expression: "משיח", method: "אטבח_רבנו_חנאל", label: "אטב״ח", result: 352 };
const put = (list, entity) => applyResearchOps({ ...emptyResearchState(), cart: list }, [makeResearchOp("item_upsert", { bucket: "cart", entity: entityForList(list, entity) })]).cart;

test("a finding in the research or among the pins marks itself only, whether or not anything was saved before", () => {
  const first = room(word).item;
  for (const saved of [[], [first]]) {
    const itself = room(word, saved, [first], [first]).html, other = room(PAIR, saved, [first], [first]).html;
    assert.match(itself, /במחקר/); assert.match(itself, /מוצמד/);
    assert.doesNotMatch(other, /במחקר/); assert.doesNotMatch(other, /מוצמד/); assert.doesNotMatch(other, /disabled/);
  }
});

test("a second method enters a list beside the first, and only the one that was chosen leaves it", () => {
  const first = room(word).item, second = room(PAIR).item;   // a list of its own is not the library: nothing here was saved
  assert.equal(sameItem(first, second), false);
  const both = put(put([], first), second);
  assert.equal(both.length, 2); assert.deepEqual(both[0], first); assert.equal(both[1].id, second.metadata.findingId); assert.equal(both[1].metadata.expression, "משיח");
  assert.deepEqual([both[0].metadata.value, both[1].metadata.value], [358, 352]);
  assert.equal(put(both, second).length, 2, "the same press again adds nothing");
  assert.deepEqual(both.filter(row => !sameItem(row, second)), [first]);
  assert.match(room(PAIR, [], both, both).html, /במחקר/);
  assert.equal(recentKept({ pinned: [second], saved: [first] }).total, 2, "one method pinned and the other saved are two rows");
});

test("the same finding written with points is the item that is already kept: its words and notes stay, and no second copy is offered", () => {
  const plain = { ...calculator(pick("רגיל", 358)), title: "שלי", note: "הערה", coll: "c1" }, pointed = pick("רגיל", 358, { expression: "מָשִׁיחַ" });
  assert.equal(match(pointed, [plain]), plain);
  const again = calculator(pointed, match(pointed, [plain]));
  assert.deepEqual([again.id, again.ref, again.title, again.note, again.coll, again.link], [plain.id, "משיח", "שלי", "הערה", "c1", plain.link]);
  assert.equal(put([plain], again).length, 1);
  assert.equal(put([plain], calculator(pointed)).length, 1, "also when the item was built without knowing the list");
  assert.equal(put([plain], calculator(pointed))[0].note, "הערה");
  // both spellings kept before this rule: nothing is removed, and each is its own row
  const older = calculator(pointed); assert.equal(match(pointed, [plain, older]), older); assert.equal(match(pick("רגיל", 358), [older, plain]), plain);
  // another method, another version or a cut of the pointed word is still another finding
  for (const other of [{ ...pointed, methodKey: "מסתתר" }, { ...pointed, methodVersion: 2 }, { ...pointed, cut: [0, 1], cellCount: 4 }]) assert.notEqual(calculator(other, match(other, [plain])).metadata.findingId, plain.metadata.findingId);
  // a row whose method is replaced by one without a version does not keep the old finding's name
  assert.equal(calculator(pick("אטבח", 202), plain).metadata.findingId, undefined);
});

test("a chosen cut is a finding of its own, and the whole expression is not marked by it", () => {
  const cells = Array.from({ length: 22 }, (_, id) => ({ id })), code = numberCutCode([3, 4, 5, 8], cells);
  assert.deepEqual(numberCutOrdinals(code), { cut: [3, 4, 5, 8], cellCount: 22 });
  for (const bad of [null, "", "22", "22.30", "x"]) assert.equal(numberCutOrdinals(bad), null);
  const whole = room(word).item, cut = room({ ...word, link: `/number/358?focus=x&cut=${code}#rf-parts` }, [whole]).item;
  assert.equal(cut.type, "finding"); assert.deepEqual(readGematriaFindingId(cut.id).cut, [3, 4, 5, 8]); assert.match(cut.title, /חתך$/);
  assert.equal(match(pick("רגיל", 358), [cut]), null); assert.equal(room(word, [cut]).item.id, "phrase:משיח");
});

test("a number alone, and a method this engine does not have, are kept as before and get no invented identity", () => {
  const number = room({ result: 358, root: 358 }).item; assert.deepEqual([number.id, number.metadata.findingId], ["number:358", undefined]);
  const retired = room({ ...word, method: "אטבח", result: 202 }).item; assert.deepEqual([retired.id, retired.metadata.findingId], ["phrase:משיח", undefined]);
});

test("a verse carries the site's one name of the verse from every room, and a run of verses carries none", () => {
  const verse = place => hall.verseThing({ place, words: ["x"], total: 1, link: "/heichal" }).metadata.findingId;
  assert.equal(verse("שמואל א ב, ג"), "verse:shmuel-a:2:3"); assert.equal(verse("בראשית א, א"), "verse:bereshit:1:1");
  assert.equal(hall.placeThing({ book: "שמואל א׳", chapter: 2, verse: 3, to: 3 }).metadata.findingId, "verse:shmuel-a:2:3");
  assert.equal(hall.placeThing({ book: "בראשית", chapter: 1, verse: 1, to: 5 }).metadata.findingId, undefined); assert.equal(verse("ספר יצירה א, א"), undefined);
});

test("a method with several inputs has a place: method, version and inputs in any order, and never a pasted text", () => {
  const run = address => hall.resultThing({ title: "הנפה", say: "a", address }).metadata.findingId;
  assert.ok(run({ m: "sieve", t: "torah", w: "מים" })); assert.equal(run({ m: "sieve", t: "torah", w: "מים" }), run({ w: "מים", v: "cards", lab: "methods", t: "torah", m: "sieve" }));
  assert.notEqual(run({ m: "sieve", t: "torah", w: "מים" }), run({ m: "sieve", t: "torah", w: "אש" })); assert.notEqual(run({ m: "sieve", w: "מים" }), run({ m: "column", w: "מים" }));
  assert.equal(run({ m: "sieve", t: "own", w: "מים" }), undefined);
  for (const bad of [{}, { methodKey: "x", methodVersion: 1 }, { methodKey: "x", inputs: { a: 1 } }, { methodKey: "x", methodVersion: 1, inputs: { a: "" } }]) assert.equal(composedFindingId(bad), null);
  assert.equal(readGematriaFindingId(composedFindingId({ methodKey: "x", methodVersion: 1, inputs: { a: 1 } })), null, "it is never read as a gematria finding");
  assert.ok(gematriaFindingIdentity({ expression: "מים", methodKey: "רגיל", methodVersion: 1 }));
});

test("a journey station names the finding exactly as the saved item does, from the moment it is saved", () => {
  const walk = (selection, href) => continueResearchPathContext(createResearchContext({ subject: { id: "358", type: "number", label: "358", href }, selection }), { href, surface: "number" }).context;
  const saved = (selection, href = "/number/358") => researchPathStepsForSave(walk(selection, href), { chosenOnly: true })[0];
  const whole = { expression: "משיח", method: "רגיל", resultValue: 358, focusKind: "expression" };
  const mine = saved(whole), id = calculator(pick("רגיל", 358)).metadata.findingId;
  assert.equal(stationFindingId(mine), id); assert.equal(stationTrace(mine).findingId, id); assert.equal(stationTrace(mine).methodVersion, "1");
  // the second definition of a method is another finding, and it is written as such
  const pair = METHODS.find(m => m.key === "אטבח_רבנו_חנאל").fn("משיח");
  assert.equal(readGematriaFindingId(stationFindingId(saved({ expression: "משיח", method: "אטבח_רבנו_חנאל", resultValue: pair }))).methodVersion, 2);
  // the chosen cut is in the address, so a part of the letters is never named as the whole
  assert.deepEqual(readGematriaFindingId(stationFindingId(saved(whole, "/number/358?cut=4.0-1"))).cut, [0, 1]);
  assert.equal(stationFindingId(saved(whole, "/number/358?cut=4.7-9")), null, "a cut that does not fit is not approximated");
  // never guessed: another number, an unknown method, or a station that was saved without its version
  assert.equal(stationFindingId(saved({ ...whole, resultValue: 359 })), null);
  assert.equal(stationFindingId(saved({ ...whole, method: "ragil" })), null);
  const old = walk(whole, "/number/358").journey.pendingSteps[0];
  assert.equal(stationFindingId(old), null);
  // the version stands beside the choice: the same place walked again is still the same station
  assert.equal(sameResearchPathStep(mine, old), true); assert.equal(withMethodVersion(mine), mine);
  assert.deepEqual(withMethodVersion({ ...old, representation: { verification: "experimental" } }).representation, { verification: "experimental", method_version: "1" });
  // a reader who changes the look of a station changes only its look
  const lab = { ...mine, representation: { ...mine.representation, verification: "experimental" } };
  const dressed = setStationStyle(setHouse([lab], "royal"), 0, { tone: "gold" })[0];
  assert.deepEqual([stationFindingId(dressed), dressed.representation.verification], [id, "experimental"]);
});
