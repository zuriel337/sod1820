import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROYAL_FIRST_FRAME_2029, royalBackdropDocument2029, royalPalaceDocument2029 } from "../scripts/lib/royal-backdrop-document.mjs";
import { publicLabDocument, PUBLIC_LAB_PATH } from "../scripts/lib/royal-lab-document.mjs";
import { also, live, openLabs } from "../src/components/heichal/royal20/live.js";
import { publicReadingPath } from "../src/lib/publicReadingRelease2029.js";
import { firstWordsHtml2029, withFirstWords2029 } from "../public-reading-deploy/first-words.js";
const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("the palace document paints the chosen light before any script or lazy stylesheet", () => {
  const source = read("2029.html");
  const palace = royalPalaceDocument2029(royalBackdropDocument2029(source));
  assert.match(palace, /<style data-royal-first-frame>/);
  assert.match(palace, /name="theme-color" content="#080f20"/);
  assert.doesNotMatch(palace, /<picture|<img[^>]*royal-connected/, "the old connected picture is not requested in the palace");
  for (const preset of ["light", "parchment"]) assert.ok(palace.includes(`html[data-theme-2029="${preset}"]{--rf-base:${ROYAL_FIRST_FRAME_2029[preset].base}`));
  assert.ok(palace.indexOf("data-royal-first-frame") < palace.indexOf("</head>"));
  assert.doesNotMatch(royalBackdropDocument2029(source), /data-royal-first-frame/, "the default document is unchanged");
});

test("the drawn frame leaves the public words, the metadata and their bytes exactly as the server writes them", () => {
  const plain = royalBackdropDocument2029(read("2029.html")), palace = royalPalaceDocument2029(plain);
  for (const facts of [{ kind: "home" }, { kind: "map" }, { kind: "community-chat" }, { kind: "number", value: 358, phrases: [{ phrase: "משיח" }], anchor: null, posts: [] }]) {
    const words = firstWordsHtml2029(facts), served = withFirstWords2029(palace, words);
    assert.equal(served.state, "served", facts.kind);
    assert.ok(served.html.includes(words), "every byte of the words is in the document");
    assert.equal(served.html.replace(words, ""), palace, "and nothing else changed");
    assert.equal((served.html.match(/<h1/g) || []).length, 1);
    assert.equal(withFirstWords2029(plain, words).state, "served");
  }
  // Title, description, robots, icons, preloads and every other head element: identical, except the browser bar's colour.
  const head = html => html.slice(0, html.indexOf("</head>")).replace(/<style data-royal-first-frame>[\s\S]*?<\/style>/, "").replace(/(name="theme-color" content=")[^"]*/, "$1");
  assert.equal(head(palace), head(plain));
  // One answer for every reader: nothing in the frame asks who is reading, and nothing hides the words.
  const added = palace.match(/<style data-royal-first-frame>[\s\S]*?<\/style>/)[0] + [...palace.matchAll(/<script>document\.currentScript[\s\S]*?<\/script>/g)].join("");
  assert.doesNotMatch(added, /userAgent|webdriver|navigator|googlebot|crawler/i);
  for (const rule of added.match(/[^{}]*sod29-first-words[^{}]*\{[^}]*\}/g)) if (!/::before/.test(rule)) assert.doesNotMatch(rule, /display:none|visibility|opacity:0|clip|text-indent|font-size:0/, rule);
});

test("the first-frame ground equals the palace ground of the frame", () => {
  const css = read("src/components/experience2029/royalHome337.css").toLowerCase();
  for (const { base } of Object.values(ROYAL_FIRST_FRAME_2029)) assert.ok(css.includes(`--q-base:${base}`), base);
});

test("the frame has no bare-text fallback of its own", () => {
  assert.doesNotMatch(read("src/components/experience2029/SystemFrame2029.jsx"), /role="status">פותח…/);
});

test("the Home front adds the letters lab and the Hall gates only for an open Hall, never on an administrator bypass", () => {
  const home = read("src/components/experience2029/HomeLiving2029.jsx");
  const block = home.slice(home.indexOf("className:'passages337'"), home.indexOf("doc.dataset.compare337==='yes'"));
  assert.match(block, /link\('\/number\/358/);
  assert.match(block, /link\('\/gematria'/);
  assert.match(block, /hallPublic!==false && link\(hallPublic\?'\/heichal\?lab=gematria':null/);
  assert.match(block, /hallPublic \? h\(HallGates337/);
  assert.doesNotMatch(home, /hallAdmitted/);
  const frame = read("src/components/experience2029/SystemFrame2029.jsx");
  assert.match(frame, /if \(ROYAL_SHELL_PREVIEW && !heichalFeature\.loading\) hallSeen = heichalFeature\.publicState === "open";\s+const hallPublic = hallSeen;/);
  assert.match(frame, /^let hallSeen = null;/m);
});

test("the public lab document keeps every room's content and stands only inside the Hall", () => {
  const owner = read("public/royal337/heichal-v20.html");
  const files = publicLabDocument(owner), lab = files.get(PUBLIC_LAB_PATH).toString();
  const archives = text => [...text.matchAll(/id="archive17-\d">([^<]+)</g)].map(match => match[1]);
  assert.deepEqual(archives(lab), archives(owner));
  assert.equal(archives(lab).length, 9);
  assert.match(lab, /if\(parent===window\)location\.replace\("\/heichal"\)/);
  assert.match(lab, /content="connect-src 'none'"/);
  assert.doesNotMatch(lab, /data:image\/webp;base64,[A-Za-z0-9+/=]{4000}/);
  for (const path of files.keys()) if (path !== PUBLIC_LAB_PATH) assert.ok(lab.includes("/" + path), path);
});

test("the open rooms are the working ones; the book that awaits its text check is not named open", () => {
  assert.deepEqual([...openLabs].sort(), ["cipher", "cross", "gatam", "gematria", "math", "tanakh", "yetzirah", "zvi"]);
  assert.match(read("src/components/heichal/royal20/map.js"), /room\('ahavat','אהבת תורה','study',partial/);
  assert.match(read("src/pages/Heichal2029Page.jsx"), /"\/royal337\/heichal-"\+\(OWNER_HALL \? "v20" : "lab"\)/);
  for (const page of Object.values(also)) assert.equal(publicReadingPath(page.to), "public", page.to);
});

test("Hall rooms connect only to surfaces every visitor can open", () => {
  const capabilities = read("src/components/heichal/royal20/map.js");
  for (const [id, room] of Object.entries(live)) {
    assert.ok(capabilities.includes(`'${id}'`), id);
    assert.equal(publicReadingPath(room.to), "public", room.to);
    assert.doesNotMatch(JSON.stringify(room), /heichal-v|royal337|\/research-viewer/);
  }
});

test("the palace keeps the control names the live guest check relies on", () => {
  const calculator = read("src/components/gematria2029/CalculatorDiamond2029.jsx");
  assert.match(calculator, /id=\{quick\?'quick-calculator-pro-input':'calculator-pro-input'\}.*aria-label="שם, מילה או ביטוי/);
  assert.match(calculator, /aria-label=\{label\+\(value\?' '\+fmt\(value\):''\)/, "a method is named by its visible text first");
  assert.match(read("src/components/experience2029/SystemFrame2029.jsx"), /"התחברות לאזור האישי"/);
  assert.match(read("src/components/experience2029/HomeLiving2029.jsx"), /'aria-label':T\.gates,'data-home-gates':'start-language'/);
});
