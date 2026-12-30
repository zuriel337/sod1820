// ZURIEL 24.12.2026: the Hall shows only tools that work, each one explains what can be done in it, and one state decides for the Hall, for its branch
// in the menu, for the gates on the home page, for the site search and for the site map ("בהכנה").
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { ALL_PRODUCT_REGISTRATIONS } from "../src/data/bookRegistrations2029.js";
import { projectProducts } from "../src/lib/productLifecycle2029.js";
import { siteLinkById } from "../supabase/functions/_shared/siteLinkRegistry.js";

const root = fileURLToPath(new URL("..", import.meta.url)), read = path => readFileSync(join(root, path), "utf8");
const load = async env => {
  const out = await build({ stdin: { resolveDir: root, loader: "js", contents: `export * from "./src/components/heichal/royal20/destinations.js"; export { wings, allRooms } from "./src/components/heichal/royal20/map.js"; export { HALL_ROOMS } from "./src/data/hallRegistrations2029.js";` },
    bundle: true, write: false, format: "esm", platform: "node", define: { "import.meta.env": JSON.stringify(env), __SOD_2029_BUILD__: "true", __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__: "true" } });
  const file = join(mkdtempSync(join(tmpdir(), "hall-tools-")), "hall.mjs"); writeFileSync(file, out.outputFiles[0].text); return import(pathToFileURL(file).href);
};
const hall = await load({ VITE_PUBLIC_READING_RELEASE: "public-reading-20261101" }), ids = open => open.map(wing => [wing.id, wing.items.map(room => room.id)]);
const closed = { enabled: true, mode: "all", message: null, updated_at: "2027-01-05T00:00:00Z" };

test("only the tools that work are shown, and every room of the Hall keeps its content and its state", () => {
  assert.deepEqual(ids(hall.openWings()), [["calc", ["calculator", "gematria", "gatam", "math"]], ["labs", ["methods", "cross", "cipher"]], ["sources", ["tanakh", "yetzirah", "ahavat", "zvi", "families"]], ["personal", ["me"]], ["trials", ["trials"]]]);
  assert.equal(hall.allRooms.length, 25, "a room that is not shown was deleted instead of kept");
  for (const room of hall.allRooms) assert.ok(hall.HALL_ROOMS[room.id] && room.title && room.summary && room.parts.length, room.id);
});
test("every shown tool says what is done in it and has a way in", () => {
  for (const room of hall.openWings().flatMap(wing => wing.items)) {
    assert.ok(room.summary.length > 25 && room.parts.length >= 2, room.id);
    assert.ok(hall.roomLive(room)?.to || (room.cta && (hall.labOpen(room.id) || room.action === "journey")), room.id);
    assert.doesNotMatch([room.summary, ...room.parts, room.note].join(" "), /בתכנון|בבנייה|בקרוב|אינם פעילים/, room.id);
  }
});
test("one change, whole site: closing the cipher or the library takes its room out of every place, and the state of the book decides for its room", () => {
  const has = (flags, id) => [hall.openWings(flags).some(wing => wing.items.some(room => room.id === id)), hall.findRooms(hall.HALL_ROOMS[id].title, flags).some(room => room.id === id), hall.suggestions(hall.HALL_ROOMS[id].title, flags).some(item => item.id === `heichal-${id}`)];
  for (const [flag, id] of [["lock_els", "cipher"], ["lock_books", "families"], ["lock_book_ahavat_torah", "ahavat"]]) {
    assert.deepEqual(has(null, id), [true, true, true], id); assert.deepEqual(has({ [flag]: closed }, id), [false, false, false], id);
  }
});
test("a tool in preparation is told on the site map and has one record; a room that is another product adds none", () => {
  const seen = projectProducts(ALL_PRODUCT_REGISTRATIONS, {}, siteLinkById), under = seen.shelves["product:heichal"];
  assert.deepEqual(under.filter(item => !item.open && item.id.startsWith("product:hall:")).map(item => item.id.slice(13)), ["journeys", "mirrors", "builder", "automatic", "intelligence", "atlas", "treasury", "library", "life", "return"]);
  for (const [id, room] of Object.entries(hall.HALL_ROOMS)) assert.equal(ALL_PRODUCT_REGISTRATIONS.filter(item => item.surfaceId === (room.follows || `product:hall:${id}`)).length, 1, id);
  for (const item of under) assert.equal(item.open, item.id.startsWith("product:hall:") ? hall.roomOpen(item.id.slice(13)) : item.open, item.id);
});
test("the Hall, its branch in the menu and the home gates read the same open rooms, and none of them keeps a status or a list", () => {
  for (const file of ["Palace.jsx"]) assert.doesNotMatch(read(`src/components/heichal/royal20/${file}`), /openWings|allRooms|זמין|בבנייה|בקרוב|ניסיוני"/, file);
  for (const file of ["Hall.jsx", "Tree.jsx", "HomeEntrance.jsx"]) { const text = read(`src/components/heichal/royal20/${file}`); assert.match(text, /(openWings|menuWings)\((useLiveLocks\(\)|locks)\)/, file); assert.doesNotMatch(text, /זמין|בבנייה|בקרוב|wings\.map\(/, file); }
  assert.match(read("src/components/experience2029/useSiteSearch2029.js"), /suggestions\(term, locks\)/);
});
test("the laboratory of discovery opens the laboratories for every visitor, and the question of the Hall leads into it in two ways", async () => {
  assert.equal(hall.openWings().find(w => w.lab).items[0].id, "methods"); assert.ok(hall.labOpen("methods"));
  const ask = read("src/components/heichal/royal20/Discovery.jsx"); assert.match(ask, /askHref=.*labHref\("methods",base\).*v=one/); assert.match(ask, /walkHref=.*labHref\("methods",base\).*v=walk/);
});
test("the branch of the Hall in the menu holds the Hall's own tools, and what has a row of its own in the menu is not repeated there", () => {
  const ids = hall.menuWings().flatMap(w => w.items.map(r => r.id)), all = hall.openWings().flatMap(w => w.items.map(r => r.id));
  for (const id of ["calculator", "cipher", "families", "ahavat", "me"]) { assert.ok(all.includes(id), id); assert.ok(!ids.includes(id), id); }
  assert.deepEqual(ids, all.filter(id => !["calculator", "cipher", "families", "ahavat", "me", "trials"].includes(id)));
});
test("five families in order: the royal calculators with two under a crown, the laboratories, the sources, the personal space, and the experimental methods of the book last and apart", () => {
  const open = hall.openWings(), royal = open.filter(w => w.royal), trial = open.filter(w => w.trial), room = id => hall.allRooms.find(r => r.id === id);
  assert.deepEqual(open.map(w => [w.id, w.title]), [["calc", "המחשבונים המלכותיים"], ["labs", "מעבדות המחקר"], ["sources", "שערי המקורות"], ["personal", "המרחב האישי"], ["trials", "שיטות ניסיוניות מאהבת תורה"]]);
  assert.deepEqual(royal.concat(open.filter(w => w.lab)).map(w => w.items.map(r => r.id)), [["calculator", "gematria", "gatam", "math"], ["methods", "cross", "cipher"]]); assert.equal(open[0], royal[0]); assert.equal(open.at(-1), trial[0]);
  assert.deepEqual(royal[0].items.filter(r => r.crown).map(r => r.id), ["calculator", "gatam"]); assert.ok(royal[0].items.every(r => r.hint && !/ניסיוני/.test(r.badge || "")));
  assert.equal(room("trials").badge, "ניסיוני"); assert.match(room("trials").note, /מועמדת לבדיקה, ואינה כלל של האתר/);
  // an arch opens the tool itself, and the way of the experimental methods follows the entry of the visit
  assert.deepEqual(["calculator", "gatam", "gematria", "cipher", "trials"].map(id => hall.enterHref(room(id), "/heichal")), ["/gematria", "/heichal?lab=gatam", "/heichal?lab=gematria", "/code", "/heichal?lab=methods&v=cards"]);
  assert.match(hall.enterHref(room("trials"), "/?royal-room=heichal"), /^\/\?royal-room=heichal&lab=methods&v=cards$/);
  // the calculator follows its own state, and the methods follow the laboratory they live in
  assert.ok(!hall.roomOpen("calculator", { lock_gematria: closed })); assert.equal(hall.HALL_ROOMS.trials.follows, "product:hall:methods"); assert.equal(hall.HALL_ROOMS.trials.availability, hall.HALL_ROOMS.methods.availability);
  const page = read("src/components/heichal/royal20/Hall.jsx"), at = ["<RoyalTools ", "<Portals open", "<TrialTools "].map(x => page.indexOf(x)); assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2]);
  assert.match(read("src/components/heichal/royal20/HomeEntrance.jsx"), /!w\.personal&&!w\.trial/);
  // a tool that is entered from the façade opens at its head, and only the way back keeps the place
  assert.match(read("src/pages/Heichal2029Page.jsx"), /if\(id20 && moved==="PUSH" && !location\.state\?\.returned\)window\.scrollTo\(\{top:0,behavior:"instant"\}\);\s*\},\[id20\]\)/);
});
test("the home page has one entrance to the Hall: the open rooms, the plain way and the walk with the sign of the journey", () => {
  const home = read("src/components/heichal/royal20/HomeEntrance.jsx");
  assert.match(read("src/components/heichal/royal20/Hall.jsx"), /export \{default as HomeGates\} from "\.\/HomeEntrance\.jsx"/);
  assert.match(home, /to=\{gate\}>להיכנס להיכל</); assert.match(home, /to=\{walkHref\("",gate\)\}><Icon name="journey"/);
  // The home page is not a room of the Hall: the shared gold and ground come with the entrance, its images are freed from the rule of the home page, and the
  // place that is kept before it arrives has its height.
  const css = read("src/components/heichal/royal20/homeEntrance.css"), kept = read("src/components/experience2029/royalHome337.css");
  assert.match(home, /royalRoomVars\(use2029Palette\(\)\)/); assert.match(css, /max-inline-size:none/);
  for (const height of ["min-block-size:726px", "min-block-size:calc(clamp(340px,102vw,480px) + 230px)"]) { assert.ok(css.includes(height), height); assert.match(kept, new RegExp(`gates-loading337 \\{[^}]*${height.replace(/[()+]/g, "\\$&")}`)); }
  assert.match(home, /prefersReducedMotion\(\)/); assert.doesNotMatch(home, /from "three"/);
});
test("back stands first and points right, forward stands last and points left, and both say where they lead", () => {
  const steps = read("src/components/heichal/Steps2029.jsx");
  assert.ok(steps.indexOf('data-step="back"') < steps.indexOf('data-step="next"')); assert.match(steps, /event\.key === "ArrowRight" \? now\.current\.back : now\.current\.next/);
  assert.match(steps, /אחורה, אל/); assert.match(steps, /קדימה, אל/);
  for (const file of ["src/components/heichal/methods/One.jsx", "src/components/heichal/methods/Entrance.jsx", "src/components/heichal/royal20/Hall.jsx", "src/pages/Heichal2029Page.jsx"]) assert.match(read(file), /<Steps2029 label=/, file);
});
test("what was calculated can be kept from the plain way and from the walk, with the actions of the site and an exact way back", () => {
  const keep = read("src/components/heichal/methods/Keep.jsx"); assert.match(keep, /<HallKeep2029 /); assert.match(read("src/components/heichal/HallKeep2029.jsx"), /<ResearchActions2029 /); assert.match(keep, /link=\{link\}/);
  for (const file of ["One.jsx", "Entrance.jsx"]) assert.match(read(`src/components/heichal/methods/${file}`), /<Keep /, file);
});

test("the walk can always go on, and no station of it is empty: the steps stand with the picture before the search, any station can be chosen, and an example holds the room", () => {
  const walk = read("src/components/heichal/methods/Entrance.jsx"), css = read("src/components/heichal/methods/methods.css");
  const steps = walk.indexOf('<Steps2029 label="תחנות המעבר"'); assert.ok(steps > walk.indexOf('className="en-stage"') && steps < walk.indexOf('className="en-say"')); assert.equal(walk.split("<Steps2029 ").length, 2);
  assert.match(walk, /<select value=\{stop\}/); assert.match(walk, /const EXAMPLE = "[א-ת]+"/); assert.match(walk, /דוגמה: <b>\{EXAMPLE\}/); assert.match(walk, /said && asked \? <Keep/);
  assert.match(css, /\.hm \.r29-btn\.is-primary:not\(:disabled\)\{color:var\(--g-on-gold\)\}/);
  assert.match(css, /\.en\[data-live\]>\.hall-steps\{position:sticky/);
});

test("one royal line to write on in every room of the Hall, brighter than its ground, and a room of a word stands open on an example that is said to be one", () => {
  const css = read("src/components/heichal/writing.css"), doc = read("public/royal337/heichal-v20.html"), page = read("src/pages/Heichal2029Page.jsx"), frame = read("src/components/heichal/methods/LabFrame.jsx");
  for (const file of ["methods/One.jsx", "methods/Topic.jsx", "methods/Palace.jsx", "methods/MethodsLab2029.jsx", "methods/runs.jsx", "royal20/Discovery.jsx", "royal20/Hall.jsx"]) assert.match(read(`src/components/heichal/${file}`), /write337/, file);
  assert.match(css, /--w-lit:color-mix\(in srgb,#fff 82%/); assert.match(css, /\[data-frame-theme-preset=dark\]/);
  // the document of the laboratories receives the same sheet, and holds no greeting of its own
  assert.match(page, /foundation:foundation\+writing/); assert.match(frame, /foundation: foundation \+ writing/); assert.match(doc, /<div class="write337"><input id="word8"/);
  const spoken = text => [...text].map(c => (c === " " ? c : `\\u${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`)).join("");
  for (const words of ["שלום עולם", spoken("שלום עולם")]) assert.ok(!doc.includes(words));
  assert.ok(doc.includes(`placeholder="${spoken("הקישו כאן מילה")}"`));
  // the calculator is seen on entry, without typing (ZURIEL, 25.12.2026): an example stands in it, opened exactly as a typed word is, and is called an example;
  // it is told to the page as one, so it is never handed over as the reader's own result
  assert.doesNotMatch(doc, /html\[data-ask\][^{}]*:not\(#wordForm8/); assert.match(doc, /subject\(\{word:"אהבה",space,alone:true,quiet:true\}\)/); assert.match(doc, /example337=\(\)=>\{if\(document\.documentElement\.dataset\.ask\)tell\(\)\}/);
  assert.match(read("src/components/heichal/methods/One.jsx"), /<Tries ask=\{ask\} now=\{shown\} \/>/); assert.match(read("src/components/heichal/methods/One.jsx"), /still=\{sample\}/);
  // one page and one scroll: the room says how tall it is, the page gives it that height, and the message is taken from the frame alone
  const size = read("src/components/heichal/useRoomSize.js"); assert.match(size, /event\.source !== el\.contentWindow \|\| event\.origin !== "null"/); assert.match(size, /n <= 60000/);
  assert.match(page, /useRoomSize\(frame,/); assert.match(frame, /useRoomSize\(frame,/); assert.match(doc, /kind:"hall-height",height/); assert.doesNotMatch(read("src/components/heichal/methods/methods.css"), /\.on-lab iframe\{[^}]*height:\d/);
  assert.match(doc, /if\(queued\|\|document\.documentElement\.dataset\.ask\)return/);
  assert.match(doc, /\['royal-subject','royal-seed','v14-restore'\]\.includes\(e\.data\?\.kind\)\)delete document\.documentElement\.dataset\.ask/);
});
test("the way in as a walk opens at the gate with one clear step on, keeps the station on a refresh, and reads from the top down", () => {
  const walk = read("src/components/heichal/methods/Entrance.jsx"), scene = read("src/components/books2029/royal/walk/walkScene.js"), bodies = read("src/components/heichal/methods/labBodies.js");
  assert.match(read("src/components/heichal/royal20/Discovery.jsx"), /walkHref=.*:"1"\)/); assert.match(read("src/components/heichal/methods/One.jsx"), /v=walk&walk=1/);
  assert.match(walk, /stop < 2 && stage !== "loading" && <button[^\n]*en-in/); assert.match(walk, /one\.go\(at, at > 2\)/); assert.match(walk, /ground: resolve2029Palette\(light\)\.royalGround/);
  assert.match(scene, /own && s\.t === s\.goal && s\.t < AT/); assert.match(bodies, /\[\.\.\.letters\]\.reverse\(\)/);
});
test("the wing of the sources leads into the walk of the books, and says about every book what the library says", () => {
  const sources = hall.openWings().find(wing => wing.id === "sources"), room = id => hall.allRooms.find(item => item.id === id), shut = { lock_books: closed };
  assert.match(hall.portalHref(sources, "/heichal"), /wing=sources&walk=0$/); assert.doesNotMatch(hall.portalHref(hall.openWings()[0], "/heichal"), /walk=/);
  assert.equal(hall.straight(room("ahavat"), "/heichal"), "/book/ahavat-torah"); assert.match(hall.straight(room("families"), "/heichal"), /wing=sources$/); assert.equal(hall.straight(room("tanakh"), "/heichal"), null);
  assert.deepEqual(hall.listed(sources).map(item => item.id), ["tanakh", "yetzirah", "zvi"], "a book is told twice in one wing");
  // The library that was closed takes its walk with it, and the wing keeps the tools that work.
  assert.doesNotMatch(hall.portalHref(hall.openWings(shut).find(wing => wing.id === "sources"), "/heichal", shut), /walk=/); assert.equal(hall.straight(room("ahavat"), "/heichal", { lock_book_ahavat_torah: closed }), null);
  const page = read("src/components/heichal/royal20/Sources.jsx"), code = page.replace(/^\s*\/\/.*$/gm, "");
  assert.match(code, /useProducts2029\(ALL_PRODUCT_REGISTRATIONS,\{books:true\}\)/); assert.match(code, /<BookOnShelf [^>]*product=\{of\(book\.slug\)\} waiting=\{loading\}/); assert.match(read("src/components/books2029/royal/library/BookOnShelf.jsx"), /progressWords\(product, waiting, manage\)/); assert.match(code, /<RoyalGate2029 /); assert.doesNotMatch(code, /\d+%|בהכנה/);
  assert.match(read("src/components/heichal/royal20/Hall.jsx"), /React\.lazy\(\(\)=>import\("\.\/Sources\.jsx"\)\)/);
});
test("one gold for every main action and one royal blue for every choice, on the page and inside the laboratories, and what stands in a filled button is read in its ink", () => {
  const sheet = read("src/components/heichal/writing.css"), lab = read("public/royal337/heichal-v20.html"), methods = read("src/components/heichal/methods/methods.css"), museum = read("src/components/books2029/royal/royalMuseum2029.css");
  assert.match(sheet, /--hall-gilt:linear-gradient/); assert.match(sheet, /\.enter21,\.hm \.r29-btn\.is-primary,\.arb29 \.r29-btn\.is-primary/);
  assert.match(sheet, /--hall-pick:var\(--s29-accent\);--hall-pick-ink:var\(--s29-on-accent\)/); assert.match(sheet, /\[aria-pressed=true\]\{background:var\(--hall-pick\)!important;color:var\(--hall-pick-ink\)!important/);
  // a gold number on a gold plate cannot be read (ZURIEL, 25.12.2026): a choice is never gold, and a number inside a button takes the ink of the button
  assert.match(sheet, /:is\(b,small,span,i,em\)\{color:inherit!important\}/); assert.doesNotMatch(methods, /\[aria-pressed=true\][^{}]*\{[^}]*background:var\(--g-gold\)/); assert.doesNotMatch(museum, /--arb-pick:var\(--royal-gold\)/);
  assert.equal(lab.match(/background:var\(--hall-gilt,var\(--room-gold\)\)!important/g).length, 1); assert.match(lab, /var\(--room-pick,/); assert.match(lab, /var\(--room-on-pick,/);
});
test("sharing takes no line of its own: beside the main action or the way back, and one of the five actions where something can be kept", () => {
  const row = read("src/components/heichal/HallRow2029.jsx"), sheet = read("src/components/heichal/writing.css");
  assert.match(row, /import\("\.\.\/ShareActions\.jsx"\)/, "sharing is the site's own"); assert.match(row, /\$\{pathname\}\$\{search\}/); assert.match(sheet, /\.hall-row\{display:inline-flex;/); assert.doesNotMatch(sheet, /^\.hall-row\{[^}]*width:100%/m);
  for (const file of ["components/heichal/royal20/Hall.jsx", "components/heichal/royal20/Sources.jsx", "components/heichal/methods/MethodsLab2029.jsx", "components/heichal/methods/Entrance.jsx", "components/heichal/HallKeep2029.jsx", "pages/RoyalLibrary2029Page.jsx", "pages/AhavatEntrance2029Page.jsx", "pages/AhavatPart2029Page.jsx"]) assert.match(read(`src/${file}`), /<HallRow2029 /, file);
  // the laboratory, its chapters and the museum hold the same row with what is open in it (test/hall-keep-337.test.mjs)
  for (const file of ["components/heichal/methods/MethodsLab2029.jsx", "components/heichal/methods/Chamber.jsx", "components/heichal/methods/Keep.jsx", "pages/Heichal2029Page.jsx", "pages/AhavatRoyalBook2029Page.jsx"]) assert.match(read(`src/${file}`), /<HallKeep2029 /, file);
  // with a result the same action is the middle one of the five
  assert.match(sheet, /\.research337>button:nth-of-type\(2\)\{order:1\}/); assert.match(read("src/components/heichal/methods/One.jsx"), /<Keep [^]*<Arcade/);
});
test("the Tanakh is entered through the palace of 929 windows, a window opens into verses, words and letters, and every mechanism says which page of the book it comes from", () => {
  assert.equal(hall.palaceHref("/heichal"), "/heichal?lab=methods&v=palace"); assert.match(read("src/components/heichal/royal20/Hall.jsx"), /action==='tanakh'&&roomOpen\('methods',locks\)\)return go\(palaceHref\(base\)/);
  const palace = read("src/components/heichal/methods/Palace.jsx"), chamber = read("src/components/heichal/methods/Chamber.jsx"), lab = read("src/components/heichal/methods/MethodsLab2029.jsx"), from = read("src/components/heichal/methods/FromBook.jsx");
  assert.match(palace, /lazy\(\(\) => import\("\.\/Chamber\.jsx"\)\)/); assert.match(palace, /labHref\("tanakh"/, "the picker by verse and value stays one step away"); assert.match(lab, /replace: !how\.push/);
  // the divine name is never opened into letters, and the chapter is whole as text with or without 3D
  assert.match(chamber, /sealed = one && NAME\.test/); assert.match(chamber, /<details className="ch-all" open=\{fault \|\| undefined\}>/); assert.doesNotMatch(chamber, /from "\.\/Palace\.jsx"/, "a circle between the palace and its chamber");
  assert.match(from, /\/book\/ahavat-torah\?page=/); for (const file of ["Palace", "Topic", "MethodsLab2029"]) assert.match(read(`src/components/heichal/methods/${file}.jsx`), /<FromBook /, file);
});

test("every room of the Hall has one heading on the page itself, and the room is named by it", () => {
  const page = read("src/pages/Heichal2029Page.jsx");
  assert.match(page, /aria-labelledby="hall-lab-title"[\s\S]{0,260}<h1 id="hall-lab-title" className="hall-lab-title">\{labTitle\}<\/h1>/);
  assert.equal(page.match(/id="hall-lab-title"/g).length, 1);
  assert.match(read("src/components/heichal/lab.css"), /\.hall-lab-title\{position:absolute;[^}]*clip-path:inset\(50%\)/);
});

test("the Hall and its laboratories carry the shared ground and gold on themselves, and nothing lies over the row of sharing", async () => {
  const { hallVars } = await import("../src/components/heichal/roomColours.js");
  for (const light of ["dark", "light", "parchment"]) for (const name of ["--royal-ground", "--royal-gold", "--royal-on-gold"]) assert.match(hallVars(light)[name] || "", /^#[0-9A-F]{6}$/i, `${light} ${name}`);
  assert.match(read("src/pages/Heichal2029Page.jsx"), /page\.style\.setProperty\("--royal-ground",hallVars\(light\)\["--royal-ground"\]\)/, "the page around the Hall stands on the same ground"); assert.match(read("src/components/heichal/lab.css"), /\.sod29-root\.surface-heichal\{background:var\(--royal-ground\)!important\}/);
  assert.match(read("src/components/heichal/royal20/Hall.jsx"), /<section id="hall21" dir="rtl" style=\{hallVars\(light\)\}>/); assert.match(read("src/pages/Heichal2029Page.jsx"), /className="r29 hall-lab"[^>]*\{\.\.\.hallVars\(light\)/);
  assert.match(read("src/components/heichal/royal20/gates.css"), /\.ask21::after\{content:"";pointer-events:none;/); assert.match(read("src/components/heichal/royal20/gates.css"), /#hall21 \.hall-row\{position:relative\}/);
});
