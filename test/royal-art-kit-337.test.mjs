// THE ART KIT AND ITS CONNECTION POINTS (ZURIEL 26.12.2026, journal e0926fe2). Run: node --test test/royal-art-kit-337.test.mjs
// Two promises: the art can be replaced in one place, and until a room is approved the site looks exactly as it did.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROYAL_ART_KITS_2029, dressRoyalFrame2029, royalArtVars2029, withArt } from "../src/lib/royalArtKit2029.js";
import { ROYAL_ART_CONNECTED_2029, royalArtFor2029 } from "../src/lib/royalArtRooms2029.js";
const root = fileURLToPath(new URL("..", import.meta.url)), read = file => readFileSync(join(root, file), "utf8"), slots = JSON.parse(read("scripts/royal-art/slots.json"));
const files = (dir, out = []) => { for (const name of readdirSync(join(root, dir))) { const at = `${dir}/${name}`; if (statSync(join(root, at)).isDirectory()) files(at, out); else if (/\.(css|jsx?|mjs)$/.test(name)) out.push(at); } return out; };
const source = files("src"), [royal, plain] = ROYAL_ART_KITS_2029, X = "src/components/experience2029/", LAYER = `${X}royalArt2029.css`, layer = read(LAYER);
const postcss = createRequire(import.meta.url)("postcss");

// Size and transparency from the header of a WebP file.
function webp(file) {
  const b = readFileSync(join(root, "public/royal337", file)), kind = b.toString("latin1", 12, 16), kb = b.length / 1024;
  if (kind === "VP8X") return { kb, alpha: Boolean(b[20] & 16), w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return { kb, alpha: true, w: 1 + (n & 0x3fff), h: 1 + ((n >> 14) & 0x3fff) }; }
  return { kb, alpha: false, w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

// ---- where the art is worn ----
test("no approved room wears the art, and every connection names the approval that allowed it", () => {
  const { rooms, pages } = ROYAL_ART_CONNECTED_2029;
  for (const at of rooms) { assert.match(at.approved || "", /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, `${at.room}: the id of the approval in the journal`); assert.ok(at.parts.length && at.parts.every(part => ["material", "loading", "scene"].includes(part)), at.room); }
  assert.deepEqual([rooms, pages], [[], []], "a first connection changes this line together with the approval of ZURIEL");
  for (const [path, room] of [["/", "home"], ["/heichal", "heichal"], ["/world", "world"], ["/number/358", "number"], ["/calculator", "calculator"], ["/stats", "open"]]) assert.deepEqual(royalArtFor2029(path, room, false), { parts: "", kit: null }, path);
  assert.deepEqual(royalArtFor2029("/world", "world", "?art=plain"), { parts: "material loading", kit: "plain" }, "a private review build can look at a kit in any room"); assert.equal(royalArtFor2029("/world", "world", "?art=plain&scene=yes").parts, "material loading scene");
  const some = { rooms: [{ room: "world", parts: ["material"] }], pages: ["trial"] };
  assert.equal(royalArtFor2029("/world", "world", false, some).parts, "material"); assert.equal(royalArtFor2029("/trial/x", "open", false, some).parts, "material loading page"); assert.equal(royalArtFor2029("/", "home", false, some).parts, "");
  assert.equal(royalArtFor2029("/world", "world", false, { rooms: [{ room: "world", parts: ["material"], kit: "essence" }], pages: [] }).kit, "essence", "a line may name the approved kit");
});

// The first part of every address the palace had on 26.12.2026. They keep their own look; a page that is not here is new.
const TODAY = "2029 post verified number gallery gematria tag category community members forum or-geula contact codes privacy unsubscribe updates map melech-hamisparim early-access stats start beit-midrash world topic posts research timeline broadcasts archive reality cross languages login auth video books book code els findings heichal היכל researcher entity-hub-preview admin journey library lecture".split(" ");
const newAddresses = (app, pages) => [...new Set([...app.matchAll(/<Route[^>]*\spath="([^"]+)"/g)].map(at => at[1].replace(/^\//, "").split("/")[0]))].filter(first => first && first !== "*" && !first.startsWith(":") && !TODAY.includes(first) && !pages.includes(first));
test("a new address is royal from its first day: it has to be written in the list, and the trial page proves the guard", () => {
  assert.deepEqual(newAddresses(read("src/App2029.jsx"), ROYAL_ART_CONNECTED_2029.pages), [], "add the first part of the new address to ROYAL_ART_CONNECTED_2029.pages (src/lib/royalArtRooms2029.js)");
  // A new page has its own name, without 2029, in the address too (ZURIEL 26.12.2026, journal 558baaec). The rooms that already stand under /2029/ stay where they are.
  const under2029 = app => [...new Set([...app.matchAll(/<Route[^>]*\spath="\/?2029\/([^/"]+)/g)].map(at => at[1]))].filter(name => !"calculator control gematria home-preview journey kingdom me number posts preview".split(" ").includes(name));
  assert.deepEqual([...under2029(read("src/App2029.jsx")), ...ROYAL_ART_CONNECTED_2029.pages.filter(page => page.includes("2029"))], [], "give the new page an address without 2029");
  assert.deepEqual(under2029('<Route path="/2029/glossary" element={<Glossary />} />'), ["glossary"]);
  const more = '<Route path="/trial/:id" element={<Trial />} />'; assert.deepEqual(newAddresses(more, []), ["trial"]); assert.deepEqual(newAddresses(more, ["trial"]), []);
});

test("the layer can reach nothing but the content of a connected room", () => {
  const stray = [], check = rule => { if (rule.parent?.type === "atrule" && /keyframes/.test(rule.parent.name)) return; if (rule.parent?.type === "rule") return;
    for (const one of postcss.list.comma(rule.selector)) if (!/data-royal-art|data-art-(scene|day)|\.r29-art/.test(one)) stray.push(one); };
  postcss.parse(layer).walkRules(check); assert.deepEqual(stray, []);
  for (const line of layer.split("\n").filter(at => /data-royal-art/.test(at) && !/data-art-/.test(at))) assert.match(line, /\.sod29-content|\.r29-sheet-backdrop/, line.slice(0, 120));
  assert.doesNotMatch(layer, /\.(sod29-(topbar|rail|dock|frame-head|drawer)|rs-|palace-|ticker|crown)/, "the frame, its bars, the crown, the ticker and the windows are not in the layer");
});

// A room that stands today takes the finish: metal, enamel, glass, light, colour. What moves a line of a page belongs to a new page or to the library.
const MEASURE = /^(display|(inline|block|min|max)-?.*size|width|height|min-.*|max-.*|margin.*|padding.*|gap|(row|column)-gap|font(-size|-family|-weight)?|line-height|letter-spacing|flex.*|grid.*|order|justify.*|align.*|text-align|border(-width|-style|-radius)?|overflow.*|float|inset.*|position|transform|translate|scale)$/;
test("the material of an approved room is a finish: no rule of it changes a size, a gap, a type size or an order", () => {
  const moves = [];
  postcss.parse(layer).walkRules(rule => { if (rule.parent?.type === "atrule" && /keyframes/.test(rule.parent.name)) return;
    for (const one of postcss.list.comma(rule.selector)) { if (!/data-royal-art~=material/.test(one)) continue;
      if (/::(before|after)|:active |\[data-veil|\.r29-scene/.test(one) || /forced-colors/.test(rule.parent.params || "")) continue;   // the drawing around a medallion or a rule, a press, and the veil and scenery that a new surface asks for. A face or a letter inside a medallion is content: it keeps its size
      rule.each(at => { if (at.type === "decl" && MEASURE.test(at.prop) && !(/:is\(img,video\)$/.test(one) && at.value === "50%") && !/^(position: relative|overflow: visible|border: 0)$/.test(`${at.prop}: ${at.value}`)) moves.push(`${one.replace(/^:where\(.*?\.r29-art\) /, "")} { ${at.prop}: ${at.value} }`); }); } });
  assert.deepEqual(moves, []);
});

test("a medallion that a room already draws by itself is left alone: its ring, its gem and its sign stay where they are", () => {
  // The names that stand on one element together with r29-medal, and the rooms' own rules that draw a ring or a gem on them.
  const beside = new Set(["r29-medal"]), drawn = [];
  for (const file of source.filter(file => file.endsWith(".jsx"))) for (const [, names] of read(file).matchAll(/className=\{?["`']([^"`']*\br29-medal\b[^"`']*)/g)) for (const name of names.split(/\s+/)) if (/^[a-z][\w-]+$/.test(name)) beside.add(name);
  for (const file of source.filter(file => file.endsWith(".css") && file !== LAYER)) postcss.parse(read(file)).walkRules(rule => { if (!rule.nodes.some(at => at.prop === "content" && at.value !== "none")) return;
    for (const one of postcss.list.comma(rule.selector)) { const last = one.trim().split(/[\s>+~]+(?![^(]*\))/).at(-1); if (/::(before|after)$/.test(last) && [...beside].some(name => new RegExp(`\\.${name}(?![\\w-])`).test(last))) drawn.push([file.split("/").at(-1), one.trim()]); } });
  assert.ok(drawn.length >= 4, "the search still finds the rooms' own drawings");
  const own = layer.match(/\.r29-medal:not\(([^)]*)\)::before/)[1].split(",").map(at => at.replace(" *", "")), frame = /sod29-frame-panel-icon|sod29-frame/;   // the frame is not in the layer at all
  assert.deepEqual(drawn.filter(([, one]) => !frame.test(one) && !own.some(name => one.includes(name))), []);
  // and no finish of a medallion forgets one of them
  postcss.parse(layer).walkRules(rule => { for (const one of postcss.list.comma(rule.selector)) if (/data-royal-art~=material/.test(one) && /\.r29-medal(?![\w-])/.test(one.replace(/:has\([^)]*\)/g, ""))) assert.ok(one.includes(`:not(${layer.match(/\.r29-medal:not\(([^)]*)\)::before/)[1]}`), one.slice(-120)); });
});

test("what a room places inside a medallion stays itself: a sign on its own disc keeps its ink, and a face stays round", () => {
  // Every element a room places inside a medallion on a ground of its own: pale gold reads on the enamel and vanishes on a light disc.
  const beside = new Set(["r29-medal"]), discs = new Set();
  for (const file of source.filter(file => file.endsWith(".jsx"))) for (const [, names] of read(file).matchAll(/className=\{?["`']([^"`']*\br29-medal\b[^"`']*)/g)) for (const name of names.split(/\s+/)) if (/^[a-z][\w-]+$/.test(name)) beside.add(name);
  const own = layer.match(/\.r29-medal:not\(([^)]*)\)::before/)[1].split(",").map(at => at.replace(" *", ""));
  for (const file of source.filter(file => file.endsWith(".css") && file !== LAYER)) postcss.parse(read(file)).walkRules(rule => { if (!rule.nodes.some(at => /^background(-color)?$/.test(at.prop) && !/^(none|transparent|0)$/.test(at.value))) return;
    for (const one of postcss.list.comma(rule.selector)) { const parts = one.trim().split(/[\s>+~]+(?![^(]*\))/), last = parts.at(-1), up = parts.at(-2) || ""; if (/^[a-z]+$/.test(last) && !own.some(name => one.includes(name)) && [...beside].some(name => new RegExp(`\\.${name}(?![\\w-])`).test(up))) discs.add(last); } });
  assert.ok(discs.has("i"), "the search still finds the play sign of a story");
  const base = read("src/components/experience2029/royal2029.css").match(/\.r29-medal\{[^}]*?;\s*color:([^;]+);/)[1];
  for (const tag of discs) { const found = []; postcss.parse(layer).walkRules(rule => { if (postcss.list.comma(rule.selector).some(one => /data-royal-art~=material/.test(one) && new RegExp(`\\.r29-medal[^>]*>${tag}$`).test(one))) rule.walkDecls("color", at => found.push(at.value)); });
    assert.deepEqual(found, [base], `a <${tag}> on its own disc`); }
  // The ring reaches past the medallion, so the finish stops clipping it: a face has to be cut to the circle by itself.
  let open = 0; const round = []; postcss.parse(layer).walkRules(rule => { for (const one of postcss.list.comma(rule.selector)) if (/data-royal-art~=material/.test(one)) rule.each(at => { if (at.prop === "overflow" && at.value === "visible" && /\.r29-medal(:where\(.*\))?$/.test(one)) open++; if (at.prop === "border-radius" && at.value === "50%" && /\.r29-medal(:where\(.*\))? :is\(img,video\)$/.test(one)) round.push(one); }); });
  assert.equal(open, 1); assert.equal(round.length, 1);
  // A quiet button that holds a picture is a card its room drew (the row of a story): no thread is drawn under it.
  const threads = []; postcss.parse(layer).walkRules(rule => rule.walkDecls("background", at => { if (/--r29-foot/.test(at.value) && /\.is-quiet/.test(rule.selector)) threads.push(rule.selector); }));
  assert.equal(threads.length, 1); assert.match(threads[0], /:where\(:not\(:has\(\.r29-medal,img\)\)\)$/);
});

test("a chosen button gets the whole sapphire finish, also when its room marks it as the main action", () => {
  // The shared rule for a chosen main action weighs three classes: with less, the finish would take its line away and give nothing instead.
  const chosen = []; postcss.parse(layer).walkRules(rule => rule.walkDecls("background", at => { if (/enamel-azure/.test(at.value) && /aria-pressed=true/.test(rule.selector)) chosen.push(rule.selector); }));
  assert.equal(chosen.length, 1); const each = postcss.list.comma(chosen[0]).map(one => one.replace(/^:where\(.*?\.r29-art\) /, ""));
  // and it weighs three only there: inside one :is() it would lift every chosen chip over the drawing of its room
  assert.deepEqual(each.map(one => one.replace(/:is\(\[aria.*$/, "")), [":is(.r29-btn,.sod29-action,.r29-chip)", ".r29-btn.is-primary"]);
});

test("nothing loads until a room is connected: one lazy import, behind the list", () => {
  const motion = read(`${X}RoyalMotion2029.jsx`); assert.match(motion, /if\(!parts\)return\n[^\n]*import\("\.\/royalArt2029\.js"\)/);
  const users = source.filter(file => /from "[^"]*royalArt(Kit)?2029(\.js|\.css)"|import "[^"]*royalArt2029\.css"/.test(read(file)));
  assert.deepEqual(users.filter(file => !file.includes("foundation2029/")), [`${X}royalArt2029.js`], "the kit and the layer are reached only through the one on-demand module");
  assert.match(read(`${X}royalArt2029.js`), /import "\.\/royalArt2029\.css"/);
});

// ---- the kit ----
test("a part of the layer names a slot and never a file", () => {
  assert.doesNotMatch(layer, /url\((?!#)/); assert.doesNotMatch(read(`${X}royalArt2029.js`), /webp|url\(/);
});

test("every slot the layer reads is given by the kit or falls back to a drawn material, and nothing the kit gives is left unread", () => {
  const css = layer + source.filter(file => file.includes("foundation2029/")).map(read).join("\n"), given = new Set(Object.keys(ROYAL_ART_KITS_2029.reduce((all, kit) => ({ ...all, ...royalArtVars2029(kit, "community"), ...royalArtVars2029(kit) }), {}))), missing = new Set();
  for (const [, name, fallback] of css.matchAll(/var\((--art-[\w-]+)([),])/g)) if (!given.has(name) && fallback !== "," && !/^--art-(scene-|star)/.test(name)) missing.add(name);
  assert.deepEqual([...missing], []);
  assert.deepEqual([...given].filter(name => name.startsWith("--art-") && !css.includes(`var(${name}`)), []);
});

test("every picture of a kit has the size and the transparency of its slot and keeps its weight", () => {
  const own = slots.grandfathered;
  for (const kit of ROYAL_ART_KITS_2029) {
    for (const [id, stone] of Object.entries(kit.stones)) {
      for (const slot of ["ring", "ringGrand"]) if (stone[slot]) { const it = webp(stone[slot]), spec = slots.medal.ring; assert.deepEqual([it.w, it.h, it.alpha], [spec.sizes[slot], spec.sizes[slot], true], `${id} ${slot}`); assert.ok(it.kb <= spec.kb[slot], `${stone[slot]} weighs ${it.kb}`); }
      if (stone.rule) { const it = webp(stone.rule); assert.ok(it.alpha && Math.abs(it.w / it.h / slots.rule.ratio - 1) < .15, `${stone.rule} is ${it.w}x${it.h}`); assert.ok(it.kb <= slots.rule.kb.rule); }
    }
    if (kit.medal.active) { const it = webp(kit.medal.active), spec = slots.medal.active; assert.deepEqual([it.w, it.h, it.alpha], [spec.sizes.active, spec.sizes.active, true]); assert.ok(it.kb <= spec.kb.active); }
    for (const [id, file] of Object.entries(kit.faces)) if (file) assert.ok(webp(file).kb <= slots.face.kb.face, id);
    for (const [id, scene] of [...Object.entries(kit.scenes), ["entrance", { wide: kit.entrance }]]) for (const [key, file] of Object.entries(scene)) if (file) assert.ok(webp(file).kb <= (own[file] || slots.scene[key.startsWith("tall") ? "tall" : "wide"].kb), `${id} ${key} weighs ${webp(file).kb}`);
  }
});

test("the scenes and the light in the first kit are the ones the rooms have today, so connecting a scene moves nothing until a kit brings another picture", () => {
  const lines = read(`${X}royalShell2029.css`).split("@media(max-width:980px)")[0], block = selector => lines.match(new RegExp(`\\.royal-shell${selector}\\{([^}]*)\\}`))?.[1] || "";
  const pick = (name, ...from) => from.map(selector => block(selector).match(new RegExp(`${name}:([^;}]+)`))?.[1]).find(Boolean);
  for (const [room, at] of Object.entries(royal.rooms)) {
    const scene = { home: "", heichal: '\\[data-illumination="1"\\]', community: '\\[data-illumination="2"\\]', books: '\\[data-illumination="2"\\]', study: '\\[data-illumination="2"\\]' }[room] ?? '\\[data-illumination="3"\\]', own = `\\[data-room=${room}\\]`;
    for (const [key, name] of [["deep", "--ink-deep"], ["light", "--ink-light"], ["air", "--air"]]) assert.equal(at[key], room === "books" && key !== "air" ? royal.rooms.study[key] : pick(name, own, scene, ""), `${room} ${name}`);
    assert.equal(`url(/royal337/${royal.scenes[at.scene].wide})`, pick("--sky", scene, ""), `${room}: the picture`); assert.equal((at.tint || 0) + (at.dim || 0), 0, room);
  }
});

test("what already stands in its own place and is loved stays there: the entrance of the Hall is an approved exception with its original kept", () => {
  for (const at of slots.owned) for (const [file, hash] of Object.entries(at.originals)) assert.equal(createHash("sha256").update(readFileSync(join(root, file))).digest("hex").slice(0, 16), hash, `${file}: the original of "${at.name}" is replaced only after ZURIEL chose a new picture (then change slots.json with the approval)`);
  assert.equal(royal.entrance, null, "the drawing at the entrance of Home is the one of today");
});

test("a kit without pictures still gives a whole palace, and a kit names only what it changes", () => {
  const vars = royalArtVars2029(plain, "els"), full = royalArtVars2029(royal, "els");
  assert.equal(vars["--art-ring-ruby"], "none"); assert.equal(vars["--art-rule-ruby"], undefined, "the thread of gold drawn in CSS speaks"); assert.equal(vars["--s29-enamel-ruby"], full["--s29-enamel-ruby"]); assert.equal(vars["--art-sky"], full["--art-sky"]);
  const other = withArt(royal, { name: "x", stones: { ruby: { ring: "art/x/ring-ruby-144.webp" } } });
  assert.equal(royalArtVars2029(other)["--art-ring-ruby"], 'url("/royal337/art/x/ring-ruby-144.webp")'); assert.equal(royalArtVars2029(other)["--art-ring-teal"], full["--art-ring-teal"]); assert.equal(royal.stones.ruby.ring, "art/ring-ruby-144.webp", "the first kit is not changed");
});

test("undressing leaves exactly what was there before", () => {
  const props = new Map([["--mine", "1"], ["--s29-page", "#000"]]), style = { setProperty: (k, v) => props.set(k, v), removeProperty: k => props.delete(k), [Symbol.iterator]: () => [...props.keys()][Symbol.iterator]() }, frame = { style, dataset: { room: "study" } };
  const own = withArt(royal, { name: "own", scenes: { waves: { wideDay: "x.webp" } } });
  dressRoyalFrame2029(frame, "study", own); assert.equal(frame.dataset.artDay, "own"); assert.equal(props.get("--art-sky-day"), 'url("/royal337/x.webp")'); assert.equal(frame.dataset.royalArt, "material loading scene");
  dressRoyalFrame2029(frame, "els", royal, "material"); assert.equal(props.has("--art-sky"), false, "a room that did not take the scene keeps its own"); assert.equal(frame.dataset.artScene, undefined);
  dressRoyalFrame2029(frame, "els", royal, ""); assert.deepEqual([...props], [["--mine", "1"], ["--s29-page", "#000"]]); assert.deepEqual(frame.dataset, { room: "study" });
  dressRoyalFrame2029(null, "els");
});

// ---- a moment of discovery in a long wait (Royal Essence) ----
test("a long wait may carry one approved item: public, with its source and its credit, beside the status and never as progress", async () => {
  const { readingOrder, sourceStamp } = await import("../src/components/foundation2029/readingOrder2029.js"), { READING_EXAMPLES_2029: items } = await import("../src/components/foundation2029/readingExamples2029.js");
  const { canShowResult, knownUnits } = await import("../src/components/foundation2029/essenceMessages2029.js"), one = items[0];
  assert.equal(new Set(readingOrder(items, "1820").map(at => at.key)).size, items.length, "every item of the sample can be shown"); assert.equal(readingOrder(items, "1820")[0].type, "verse");
  assert.deepEqual([...new Set(items.map(at => at.credit))].sort(), ["סוד 1820", "תנ״ך"], "a person's name is never copied into a file: it is read live with the item");
  for (const broken of [{ public: false }, { approved: false }, { private: true }, { draft: true }, { removed: true }, { credit: "" }, { source: "" }, { event: "added", at: "2999-01-01T00:00:00Z" }]) assert.deepEqual(readingOrder([{ ...one, ...broken }]), [], JSON.stringify(broken));
  assert.equal(sourceStamp(one), "", "a verse has no date of activity");
  assert.equal(knownUnits({ measured: true, done: 999, total: 1000 }), null, "a job that is not finished is never rounded to 100%"); assert.equal(knownUnits({ done: 1, total: 2 }), null); assert.equal(canShowResult("saved", { confirmed: true, savePending: true }), false);
  const progress = read("src/components/CanonicalProgress.jsx"); assert.match(progress, /<\/section>\s*\{showEngagement && renderWaiting\?\.\(\{ tier \}\)\}/);
  assert.deepEqual(source.filter(file => /renderWaiting=/.test(read(file))), ["src/components/foundation2029/RoyalMaterial2029.jsx"], "no room of the site shows it before that room is approved");
});

test("the sign of the journey stands in the one button that already begins it, in both states", () => {
  const at = read("src/components/number2029/NumberPathContinuation2029.jsx"); assert.equal(at.split('name="journey"').length - 1, 1);
  assert.match(at, /onClick=\{onContinue\}><NavigationIcon2029 name="journey" size=\{18\} \/> \{active \? "הוסף את הבחירה למסע" : "התחל מסע מהבחירה"\}/);
});
