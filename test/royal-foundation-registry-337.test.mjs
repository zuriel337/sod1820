// ROYAL FOUNDATION · the registry stays true (package 16, 337). Run: node --test test/royal-foundation-registry-337.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { ACTIONS, BEHAVIOURS, COLOR_ROLES, FOUNDATION_FAMILIES, FOUNDATION_PARTS, ROOMS, STATES, WORLD_SYSTEMS } from "../src/components/experience2029/royalFoundationRegistry2029.js";
import { ROOM_OPENINGS } from "../public-reading-deploy/room-opening.js";
import { LEFT, NOT_YET, SEEN, WAITING, adoption, lost, readTree, stand } from "../scripts/lib/foundationAdoption2029.mjs";
import { DESIGN_V2_PALETTES } from "../src/lib/paletteTokens2029.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = file => readFileSync(join(root, file), "utf8");
const files = (dir, out = []) => { for (const item of readdirSync(join(root, dir), { withFileTypes: true })) item.isDirectory() ? files(join(dir, item.name), out) : /\.(jsx?|mjs|css)$/.test(item.name) && out.push(join(dir, item.name)); return out; };
const HOME = "src/components/foundation2029/", REGISTRY = "src/components/experience2029/royalFoundationRegistry2029.js", PAGE = `${HOME}RoyalFoundationLibrary2029.jsx`;
const BRANCH = /^(claude|codex)\/[\w.-]+$/;
const catalogue = [...read("src/components/experience2029/NavigationIcon2029.jsx").match(/ICON_CATALOG = Object\.freeze\(\[([\s\S]*?)\]\.map/)[1].matchAll(/\["([\w-]+)"/g)].map(match => match[1]);
const rgb = value => value.match(/[\da-f]{2}/gi).slice(0, 3).map(x => parseInt(x, 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const light = value => rgb(value).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

test("every part has one living owner, or names the branch that still builds it", () => {
  for (const item of [...FOUNDATION_PARTS, ...WORLD_SYSTEMS]) {
    if (item.owner == null) { assert.equal(item.on, null, item.id); continue; }
    if (item.on === "main") assert.ok(existsSync(join(root, item.owner)), `${item.id}: ${item.owner}`);
    else assert.match(item.on, BRANCH, item.id);
  }
  for (const room of ROOMS) assert.ok(room.on === "main" || BRANCH.test(room.on), room.id);
});

test("ids are unique, families are known, and every part says what it is for and how to extend it", () => {
  for (const list of [FOUNDATION_PARTS, WORLD_SYSTEMS, ROOMS, ACTIONS, STATES]) assert.equal(new Set(list.map(item => item.id)).size, list.length);
  const families = new Set(FOUNDATION_FAMILIES.map(item => item.id));
  for (const item of FOUNDATION_PARTS) {
    assert.ok(families.has(item.family), item.id); assert.ok(["shared", "room"].includes(item.kind), item.id);
    assert.ok(item.name && item.use && item.extend, item.id);
  }
});

test("one action has one name and one symbol, and every symbol is in the catalogue", () => {
  assert.equal(new Set(ACTIONS.map(item => item.name)).size, ACTIONS.length);
  assert.equal(new Set(ACTIONS.map(item => item.icon)).size, ACTIONS.length);
  for (const item of [...ACTIONS, ...WORLD_SYSTEMS]) assert.ok(catalogue.includes(item.icon), `${item.id}: ${item.icon}`);
});

test("colour roles that carry words are readable in all three themes, today and in the night proposal", () => {
  const proposal = Object.fromEntries([...read(`${HOME}nightProposal2029.js`).matchAll(/(\w+): "(#[\dA-F]{6})"/gi)].map(match => match.slice(1)));
  const themes = { ...DESIGN_V2_PALETTES, proposal: { ...DESIGN_V2_PALETTES.dark, ...proposal } };
  assert.ok(Object.keys(proposal).length >= 6);
  for (const [name, palette] of Object.entries(themes)) for (const role of COLOR_ROLES) {
    assert.ok(palette[role.key], `${name}.${role.key}`);
    if (role.text) for (const ground of ["pageBg", "card", "cardSoft"]) assert.ok(contrast(palette[role.key], palette[ground]) >= 4.5, `${name}.${role.key} on ${ground}`);
  }
});

test("the registry holds no colour value and no component", () => {
  const source = read(REGISTRY);
  assert.doesNotMatch(source, /#[\da-f]{3,8}\b/i); assert.doesNotMatch(source, /^\s*import\s/m);
});

test("the library draws every part, and no product file reaches it", () => {
  const page = read(PAGE);
  for (const item of FOUNDATION_PARTS) assert.ok(new RegExp(`["'\\[]${item.id}["'\\]]|PART\\.${item.id}\\b`).test(page), `not drawn: ${item.id}`);
  for (const file of [...files("src"), "vite.config.js", ...readdirSync(join(root, "scripts")).filter(name => /\.mjs$/.test(name) && name !== "royal-foundation-preview.vite.config.mjs").map(name => `scripts/${name}`)]) {
    if (file.startsWith(HOME) || file === REGISTRY) continue;
    assert.doesNotMatch(read(file), /foundation2029\/|royalFoundationRegistry2029|royal-foundation-preview/, relative(root, join(root, file)));
  }
});

test("the census is complete, neutral text: every part has a verdict and advice, and no private link or picture is in the repository", () => {
  const census = JSON.parse(read("docs/reviews/royal-foundation-library-337-20261223/census.json")), text = JSON.stringify(census);
  assert.ok(census.length >= 70); assert.equal(new Set(census.map(item => item.id)).size, census.length);
  for (const item of census) {
    assert.ok(["upgrade", "owner-choice", "keep", "retire-candidate"].includes(item.verdict), item.id); assert.ok(item.name && item.room && item.advice && item.group, item.id);
    if (item.verdict === "retire-candidate") assert.ok(item.keeps, `${item.id}: a retirement says what is kept`);
  }
  assert.doesNotMatch(text, /claude\.ai|https?:|"artifact"|@[\w-]+\.\w/);
  for (const name of ["RoyalCensus2029.jsx", "RoyalNight2029.jsx"]) assert.doesNotMatch(read(HOME + name), /artifact\/\w{20}/);
});

test("the engine steps shown beside the census add up to their own verified result", () => {
  for (const [key, item] of Object.entries(JSON.parse(read("docs/reviews/royal-foundation-library-337-20261223/engine-steps.json")))) {
    const step = item.steps, sum = item.trace_kind === "LETTER_LEDGER" ? step.reduce((total, row) => total + row.contribution, 0) : step.reduce((total, row) => total + (row.pairs ? row.pairs.reduce((a, pair) => a + pair.difference, 0) : row.steps.reduce((a, part) => a + part.prefix_subtotal, 0)), 0);
    assert.equal(sum, item.result, key); assert.equal(item.verification.parity, true, key);
  }
});

test("ten behaviours: each has a living owner or says there is none, three rules, room marks, and three forms that draw one hook", () => {
  const where = JSON.parse(read("docs/reviews/royal-foundation-library-337-20261223/behaviours.json")), page = read(`${HOME}RoyalBehaviours2029.jsx`), logic = read(`${HOME}royalBehaviourLogic2029.js`);
  const rooms = new Set(ROOMS.map(room => room.id));
  assert.equal(BEHAVIOURS.length, 10); assert.equal(new Set(BEHAVIOURS.map(item => item.id)).size, 10); assert.equal(new Set(BEHAVIOURS.map(item => item.icon)).size, 10);
  for (const item of BEHAVIOURS) {
    assert.ok(catalogue.includes(item.icon), item.id); assert.equal(item.same.length, 3, item.id); assert.ok(item.name && item.does, item.id);
    if (item.owner) assert.ok(existsSync(join(root, item.owner)), item.owner);
    for (const [room, mark] of Object.entries(where[item.id].rooms)) { assert.ok(rooms.has(room), `${item.id}: ${room}`); assert.ok(["one", "own", "none"].includes(mark)); if (!item.owner) assert.notEqual(mark, "one", `${item.id}: no shared owner, so no room can use it`); }
    const demo = page.match(new RegExp(`\\n  ${item.id}: \\[(use\\w+), \\[(.+)\\]\\],`));
    assert.ok(demo, item.id); assert.ok(logic.includes(`export function ${demo[1]}`) || logic.includes(`export const ${demo[1]}`), demo[1]); assert.equal(demo[2].match(/\["/g).length, 3, item.id);
  }
  // The rule of direction, in one place: on is left, back is right.
  assert.match(logic, /ArrowLeft: 1/); assert.match(logic, /ArrowRight: -1/);
  assert.doesNotMatch(page + logic, /fetch\(|supabase|usePersonalSave2029\(|personalSaveIndicator/, "a demo writes nothing and asks no server");
});

test("no shared part stays in the library: every one is used in the site, or its reason is written", () => {
  const tree = readTree(null, root), all = adoption({ tree, parts: FOUNDATION_PARTS, rooms: ROOM_OPENINGS });
  assert.deepEqual(all.missing, [], "a room of the table has no page");
  for (const row of all.table) {
    const waits = stand(row, { tree }) === "waiting";
    assert.equal(waits, Boolean(WAITING[row.id]), waits ? `${row.id}: no room uses it. Connect it, or write why it waits` : `${row.id}: it is used now, take it off WAITING`);
  }
  for (const id of Object.keys(SEEN)) assert.ok([...FOUNDATION_PARTS, ...BEHAVIOURS].some(item => item.id === id), id);
  for (const item of NOT_YET) for (const key of ["name", "state", "where", "closes"]) assert.ok(item[key]?.trim(), `${item.id}: ${key}`);
  for (const line of LEFT) assert.ok(line.length === 4 && line.every(Boolean), String(line));
});

test("a part is told apart: planned, waiting, merged, deployed, seen live; and a room does not lose one in silence", () => {
  const file = (path, text) => [path, text], owner = "src/components/Part.jsx", page = "src/pages/Room2029Page.jsx", frame = "src/components/experience2029/Sod2029Shell.jsx";
  const parts = [{ id: "part", kind: "shared", name: "חלק", owner }], rooms = [{ name: "room", page }];
  const site = body => new Map([file(owner, "export default 1"), file(frame, ""), file(page, body)]), table = tree => adoption({ tree, parts, rooms });
  const using = site('import Part from "../components/Part";'), without = site('// import Part from "../components/Part"\n'), [row] = table(using).table;
  assert.deepEqual(row.rooms, ["room"]); assert.equal(stand(row, { tree: using }), "merged"); assert.equal(stand(row, { tree: using, deployed: without }), "merged, an earlier form is deployed");
  assert.equal(stand(row, { tree: using, deployed: using }), "deployed"); assert.equal(stand(row, { tree: using, deployed: using, review: [{ parts: { part: 2 } }] }), "seen live");
  assert.equal(stand(table(without).table[0], { tree: without }), "waiting", "an import in a comment is not a use");
  assert.equal(stand({ ...row, owner: "src/none.jsx" }, { tree: using }), "planned");
  assert.deepEqual(lost(table(using), table(without)).map(item => `${item.part}·${item.room}`), ["part·room"]); assert.deepEqual(lost(table(without), table(using)), []);
  assert.deepEqual(lost(table(using), table(without), [["part", "room", "the room was closed", "3d99741b"]]), []);
});
