// One research through the Hall, its books and the pages around it (ZURIEL 25.12.2026): what is held, how it is handed on, and that a room that will be added
// later gets it by itself. The rules are pure functions over the one Research Context; there is no store here.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { continues, focusPatch, heldSubject, labFor, plain, toLab } from "../src/lib/research/hallFocus2029.js";
import { treeOf } from "../src/components/heichal/hallTree.js";
import { projectPublicResearchFinding } from "../src/lib/research/worldZviApprovedFindings2029.js";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), files = dir => readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true }).filter(f => /\.jsx?$/.test(f)).map(f => `${dir}/${f}`);
const LAB = "heichal/משיח מוצפן בתורה/0/3/1.4", value = { expression: "אור", method: "רגיל", resultValue: 207 }, stand = { href: "/heichal?lab=gatam", entry: "e2", room: "גת״ם" };

test("the word of a laboratory, its method and its exact place are held; a number alone is held as a number", () => {
  assert.deepEqual(heldSubject({ selection: { expression: "משיח מוצפן בתורה", method: "מילוי", resultValue: 1237, locator: LAB } }), { word: "משיח מוצפן בתורה", method: "מילוי", locator: LAB, value: 1237 });
  assert.equal(heldSubject({ selection: { expression: "אוֹר", resultValue: 207, locator: "בראשית א, ג" } }).locator, null, "a place of another page is not a place in a laboratory");
  assert.deepEqual(heldSubject({ selection: { resultValue: 1237 } }), { word: "", method: null, locator: null, value: 1237 });
  assert.equal(heldSubject({}), null); assert.equal(heldSubject({ selection: { resultValue: -4 } }), null);
});
test("a room continues a research that was sent on, that it held before a refresh, or that stood in the Hall; a fresh visit does not", () => {
  const old = { lens: "number", dimensions: { viewEntry: "e1" } };
  assert.equal(continues(old, { state: { sodResearchIntent: "continue" }, entry: "e9" }), true); assert.equal(continues(old, { entry: "e1" }), true);
  assert.equal(continues(old, { entry: "e9" }), false); assert.equal(continues({ lens: "heichal" }, { entry: "e9" }), true); assert.equal(continues(null, {}), false);
});
test("a room writes the line it shows, keeps an exact cut of the same word, and never drops the root that the visitor came from", () => {
  const topic = { type: "topic", id: "t", label: "נושא", href: "/topic/t" }, from = { subject: topic, selection: { expression: "אור", resultValue: 207, method: "מילוי", locator: "heichal/אור/2/3/1.2" }, returnTo: { subject: topic } };
  const same = focusPatch(from, { ...stand, value, carried: true }); assert.equal(same.selection, undefined); assert.equal(same.subject, undefined); assert.equal(same.dimensions.surfaceContextHref, stand.href);
  const other = focusPatch(from, { ...stand, value: { ...value, expression: "רז" }, carried: true }); assert.equal(other.selection.expression, "רז"); assert.equal(other.subject, undefined, "the topic stays the root");
  const counted = focusPatch({ subject: topic, selection: { expression: "אור", resultValue: 5, locator: "בראשית א" } }, { ...stand, value, carried: true }); assert.equal(counted.selection.resultValue, 207, "a count of a book is not the value of the word");
  const fresh = focusPatch(null, { ...stand, value, carried: false }); assert.deepEqual(fresh.subject, { type: "number", id: "207", label: "207", href: "/number/207" });
  const verse = focusPatch(from, { ...stand, thing: { id: "v", type: "verse", title: "בראשית א, ד", link: "/heichal?x" }, at: "tanakh:בראשית:1:4:4", carried: true }); assert.equal(verse.selection, undefined, "an open verse does not erase the word"); assert.equal(verse.dimensions.surfaceFocus.locator, "tanakh:בראשית:1:4:4");
  assert.equal(focusPatch(from, { ...stand, carried: false }), null, "a door that shows nothing writes nothing"); assert.deepEqual(Object.keys(focusPatch(from, { ...stand, carried: true })), ["lens", "dimensions"]);
});
test("every page hands its research to a laboratory in one way, with the exact way back, and private things stay out of the address", () => {
  assert.equal(labFor({ word: "אור", space: "cross" }), "/heichal?lab=methods&v=one&q=%D7%90%D7%95%D7%A8&in=cross"); assert.equal(labFor({ number: 1237 }), "/heichal?lab=methods&v=one&q=1237"); assert.equal(labFor({}), "");
  const book = { id: "book:ahavat-torah", type: "book", label: "אהבת תורה", href: "/book/ahavat-torah/bereshit#a" }, pass = toLab({ word: "פרו ורבו" }, { href: book.href, label: "אהבת תורה, בראשית", subject: book, lens: "book" }, { journey: { id: "j" } });
  assert.equal(pass.state.sodResearchIntent, "continue"); assert.equal(pass.patch.returnTo.href, book.href); assert.deepEqual(pass.patch.subject, book); assert.equal(pass.patch.returnTo.journey.id, "j"); assert.doesNotMatch(decodeURIComponent(pass.to), /אהבת|return|user/);
});
test("the one tree is shown in three separate kinds, and what the system wrote for itself is not a link", () => {
  const edge = (id, relationType, far) => ({ projection: { relations: [{ id, relationType, fromNodeId: "n", toNodeId: far.id, from: { id: "n", label: "1237", type: "number" }, to: far }] } });
  // The findings pass through the site's own projection, so a field that it does not give cannot stand here by mistake.
  const idOf = n => `00000000-0000-4000-8000-00000000000${n}`, finding = (n, statement, status, kind = "observation") => projectPublicResearchFinding({ id: idOf(n), statement, status, contributor: "חוקר", kind, privacy_scope: "public", meta: {}, created_at: "2026-12-25T00:00:00Z" }, { sourceRef: `posts:${n}` });
  const tree = treeOf(1237, { topics: [{ slug: "a b", title: "נושא" }, { slug: "gapfill-1237", title: "1237, 25 ביטויים", created_by: "מנוע · gap-fill" }], findings: [finding(1, "מאומת", "approved"), finding(2, "ממתין", "candidate"), finding(4, "ייתכן", "approved", "hypothesis"), finding(5, "לא נבדק", "approved", "relation"), { ...finding(6, "קשר שחושב", "approved", "relation"), storedEngineVerified: true }, { ...finding(3, "קישור זר", "candidate"), findingHref: "", href: "https://x.invalid" }],
    graph: [{ identity: { sourceIdentity: { nodeId: "n" } } }, edge("e1", "scale_x10", { id: "m", type: "number", label: "12370" }), edge("e2", "demand_signal", { id: "d", type: "system", label: "ביקוש" }), edge("e3", "mentions", { id: "s", type: "system", label: "מערכת" }), edge("e4", "equals", { id: "w", type: "entity", label: "מושיע" }), edge("e5", "related", { id: "w", type: "entity", label: "מושיע" })] });
  assert.deepEqual(tree.verified.map(x => x.href), ["/topic/a%20b", `/world?finding=${idOf(1)}`, `/world?finding=${idOf(6)}`]); assert.deepEqual([tree.verified[1].label, tree.verified[1].say], ["מאומת", "תצפית · חוקר"]); assert.equal(tree.verified[2].say, "חוקר");
  assert.deepEqual(tree.waiting.map(x => [x.label, x.href]), [["ממתין", `/world?finding=${idOf(2)}`], ["ייתכן", `/world?finding=${idOf(4)}`], ["לא נבדק", `/world?finding=${idOf(5)}`], ["קישור זר", null]]);
  assert.deepEqual(tree.recorded.map(x => [x.label, x.href, x.say]), [["1237, 25 ביטויים", "/topic/gapfill-1237", "נושא שנאסף אוטומטית"], ["12370", "/number/12370", "פי עשרה"], ["מושיע", null, "שוויון מתועד"]]);
  const far = label => treeOf(500, { graph: [{ identity: { sourceIdentity: { nodeId: "n" } } }, edge("e", "scale_x10", { id: "z", type: "number", label })] }).recorded[0].say; assert.deepEqual(["5", "50", "500000", "7"].map(far), ["פי מאה", "פי עשרה", "פי אלף", "אותן ספרות, עם אפסים"], "five and five hundred are not ten times");
  const view = read("src/components/heichal/HallTree2029.jsx"); for (const say of ["קשרים מאומתים", "הצעות קשר", "רישום של קשר אינו אימות שלו"]) assert.match(view, new RegExp(say)); assert.doesNotMatch(view, /\.insert\(|\.upsert\(|\.update\(|localStorage/);
  assert.match(view, /<WatchButton variant="2029" topic=\{`number:\$\{number\}`\}/, "the site's own follow, with nothing opened by itself");
});
test("a room that will be added gets the row, the research and the tree by itself: the row is the only door to them", () => {
  const row = read("src/components/heichal/HallKeep2029.jsx"), page = read("src/pages/Heichal2029Page.jsx"); assert.match(row, /useHallFocus\(\{ value, thing, at, room: place\.title, still \}\)/); assert.match(row, /<HallTreeLine number=\{value\.resultValue\} \/>/);
  const hall = [...files("src/components/heichal"), "src/pages/Heichal2029Page.jsx", "src/pages/AhavatRoyalBook2029Page.jsx", "src/pages/AhavatPart2029Page.jsx", "src/pages/AhavatEntrance2029Page.jsx"];
  // Nobody in the Hall or in its books keeps a second store of the research, or builds a second bar of back and forward.
  for (const file of hall) { const text = read(file); assert.doesNotMatch(text, /createContext\(.*[Rr]esearch|(?:local|session)Storage\.setItem/, file); if (!/Steps2029\.jsx$/.test(file)) assert.doesNotMatch(text, /className="hall-steps"/, file); }
  // A room that shows actions of a result shows them through the row; the page of the laboratories, which holds the exact cut, writes through the same function.
  for (const file of hall.filter(f => /<ResearchActions2029 /.test(read(f)))) assert.ok(["src/components/heichal/HallKeep2029.jsx", "src/pages/Heichal2029Page.jsx"].includes(file), file);
  assert.match(page, /focusPatch\(context\.current,/); assert.match(page, /kind:"royal-subject",alone:true/); assert.match(read("public/royal337/heichal-v20.html"), /async function lab337Verse\(/);
});
test("what one account left in the Hall is not shown to the next account in the same tab", () => {
  const lab = read("src/components/heichal/methods/MethodsLab2029.jsx"); assert.match(lab, /if \(LEFT\.who !== who\) \{ LEFT\.who = who; LEFT\.at\.clear\(\); LEFT\.journey = \[\]; \}/); assert.match(lab, /leftOf\(useAuth\(\)\.user\?\.id \|\| "guest"\)/);
});
test("the books stand on the same bar: the library, the gate of the book, its parts and the stations of its journeys", () => {
  for (const page of ["AhavatEntrance2029Page", "AhavatPart2029Page", "AhavatRoyalBook2029Page"]) assert.match(read(`src/pages/${page}.jsx`), /<Steps2029 label=/, page);
  const part = read("src/pages/AhavatPart2029Page.jsx"), museum = read("src/pages/AhavatRoyalBook2029Page.jsx"); for (const text of [part, museum]) assert.match(text, /toLab\(\{ word: /);
  assert.match(part, /useReturnPlace\(\{ ready: Boolean\(data\), entryKey: key \}\)/); assert.match(museum, /departEntry\(historyEntryKey\(\)/);
});
test("a word that is written with a gershayim stays one word, and a maqaf stands between two", () => {
  assert.deepEqual(['חכז״ל חשבו', 'תקכ"ג', "אור־גדול", "וַיֹּאמֶר, אֱלֹהִים"].map(plain), ["חכזל חשבו", "תקכג", "אור גדול", "ויאמר אלהים"]);
});

test("a word that was just written is what the page saves and shares, until a letter of it is chosen", () => {
  const html = readFileSync(new URL("../public/royal337/heichal-v20.html", import.meta.url), "utf8"), from = html.indexOf("function told337(){");
  const source = html.slice(from, html.indexOf("\nif(parent!==window){", from)), auto = "0.1.2.3";
  const d = { word8: "משיח", k8: 0, style8: 0, ids8: [0, 1, 2, 3], auto8: auto }, letter = { expression: "מםמם", method: "רגיל", resultValue: 160, entityId: "160", locator: "heichal/משיח/0/0/" + auto };
  const told = (dimensions, selection = letter) => new Function("m2", "qe", "ue", source + ";return told337()")(() => ({ dimensions, selection }), () => ({ whole: 1976 }), ["מילוי דמילוי"]).selection;
  assert.deepEqual(told(d), { expression: "משיח", method: "מילוי דמילוי", resultValue: 1976, entityId: "1976", locator: "heichal/משיח/0/0/all" });
  assert.equal(told({ ...d, auto8: "" }), letter, "a letter that was chosen is the letter");
  assert.equal(told({ ...d, ids8: [4, 5] }), letter, "another cut is its own choice");
  const other = { ...letter, expression: "נחש", resultValue: 358, locator: "selection" }; assert.equal(told(d, other), other, "a window of another word speaks for itself");
  assert.match(html, /pe\(\{auto8:"",manual8:!1/, "every touch of a letter or a cut is a choice");
});
