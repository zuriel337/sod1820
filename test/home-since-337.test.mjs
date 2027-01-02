import test from "node:test";
import assert from "node:assert/strict";
import { aboutOf, awakeOf, followedAs, groupNews, homeNews, nextVisit, subjectsOf, readPosts, keepRead, lastPlace, visitKey, withUnit, writerOf } from "../src/lib/homeSince.js";
const NOW = Date.parse("2026-12-28T20:00:00Z"), H = 3600000, iso = h => new Date(NOW - h * H).toISOString();
const row = (id, sourceKind, h, more = {}) => ({ id, at: iso(h), follow: more.follow, shelf: more.shelf, item: { sourceKind, sourcePublishedAt: iso(h), ...more.item }, row: more.row || {} });
const edit = (id, h) => row(id, "post", h, { item: { sourcePublishedAt: iso(3000) }, row: { edited: true } });
const doc = (id, h, primaryValue, relatedValues = [primaryValue]) => ({ id, sourceKind: "gallery_update", label: "תיעוד", fullText: "", streamAddedAt: iso(h), primaryValue, relatedValues });
const news = (rows, since = null, more) => homeNews(rows, { since, now: NOW, ...more });

test("a visit ends after half an hour; a refresh or Back keeps the same boundary", () => {
  assert.deepEqual(nextVisit(null, NOW), { since: null, at: NOW, known: false });
  assert.deepEqual(nextVisit({ since: null, at: NOW - 40 * H }, NOW), { since: NOW - 40 * H, at: NOW, known: true });
  assert.deepEqual(nextVisit({ since: NOW - 40 * H, at: NOW - H / 4 }, NOW), { since: NOW - 40 * H, at: NOW, known: true });
  assert.equal(nextVisit({ since: 5, at: NOW + H }, NOW).since, null, "a clock from the future is not believed");
});
test("every account has its own memory on a shared device, and the key does not name the account", () => {
  const a = visitKey("11111111-aaaa"), b = visitKey("22222222-bbbb");
  assert.equal(new Set([a, b, visitKey(null)]).size, 3); assert.ok(!a.includes("11111111"));
});
const unit = (id, h, more = {}) => row(id, "post", 1, { item: { sourcePublishedAt: iso(more.born ?? 3000) }, row: { edited: true, proven: { at: iso(h), entryHref: `/${id}#unit`, label: "תחנה חדשה" } }, ...more });
const ids = list => list.map(x => x.model.id);
test("a technical edit is not news and does not make an old Post the newest. A unit with a proof is told, by its own name and place", () => {
  const x = news([edit("e", 1), row("p", "post", 9)], NOW - 30 * H);
  assert.equal(x.count, 1); assert.equal(x.post.model.id, "p"); assert.equal(x.unit, null);
  const y = news([unit("u", 4), row("p", "post", 9)], NOW - 30 * H);
  assert.equal(y.post.model.id, "p"); assert.equal(y.unit.kind, "grown"); assert.equal(y.unit.added, "תחנה חדשה"); assert.equal(y.unit.href, "/u#unit"); assert.equal(y.count, 2);
});
test("a Post that was published now and touched up a minute later is new, at the time it was published", () => {
  const x = news([row("p", "post", 1, { item: { sourcePublishedAt: iso(2) }, row: { edited: true } })], NOW - 30 * H);
  assert.equal(x.post.kind, "post"); assert.equal(x.post.at, iso(2));
});
test("the newest Post and the newest unit are always there: after a visit, when both were read, for a follower, under a new book and in a quiet month", () => {
  const rows = [row("b", "book", 1), row("mine", "gallery_update", 1, { follow: "זרם המציאות" }), row("old", "post", 60, { follow: "אלון לוי" }), row("p", "post", 50), unit("u", 500)];
  for (const [since, read] of [[null, {}], [NOW - H, {}], [NOW - 30 * H, { p: NOW, u: NOW }], [NOW - 30 * 24 * H, null]]) {
    const x = news(rows, since, { read }); assert.equal(x.post.model.id, "p"); assert.equal(x.unit.model.id, "u");
  }
  const quiet = news([row("p", "post", 900), unit("u", 1000)]); assert.equal(quiet.mode, "latest"); assert.equal(quiet.count, 0); assert.equal(quiet.post.model.id, "p"); assert.equal(quiet.unit.model.id, "u");
});
test("what was not opened waits under its own name through every visit, up to three, the follows first, until it is opened", () => {
  const rows = [1, 2, 3, 4, 5].map(n => row(`post:${n}`, "post", n * 24, n === 5 ? { follow: "אלון לוי" } : {}));
  // The two newest Posts already stand in front with their pictures, so they are not told a second time below.
  for (const since of [null, NOW - H, NOW - 40 * H]) assert.deepEqual(ids(news(rows, since, { read: {} }).unread), ["post:5", "post:3", "post:4"]);
  assert.deepEqual(ids(news(rows, NOW - H, { read: { "post:2": NOW, "post:5": NOW } }).unread), ["post:3", "post:4"]);
  const all = news(rows, NOW - H, { read: Object.fromEntries(rows.map(x => [x.id, NOW])) }); assert.deepEqual(all.unread, []); assert.deepEqual(ids(all.before), ["post:3", "post:4"]);
  assert.deepEqual(news([row("post:1", "post", 1), row("post:9", "post", 24 * 20)], null, { read: {} }).unread, [], "two weeks");
});
test("a unit that was added after the Post was opened is not read; a Post stands once", () => {
  const rows = [row("post:1", "post", 1), unit("post:7", 5), unit("post:8", 30), unit("post:9", 40, { born: 100 })], x = read => news(rows, null, { read }).unread.map(one => [one.model.id, one.kind]);
  assert.equal(news(rows, null, { read: {} }).second.model.id, "post:9", "the Post before the newest one stands in front");
  assert.deepEqual(x({}), [["post:8", "grown"]]);
  assert.deepEqual(x({ "post:8": NOW - 60 * H, "post:9": NOW - 60 * H }), [["post:8", "grown"]]);
  assert.deepEqual(x({ "post:8": NOW, "post:9": NOW }), []);
});
test("private research says nothing about what was read", () => {
  const x = news([row("post:1", "post", 1), row("post:2", "post", 2), row("post:3", "post", 3)], null, { read: null }); assert.deepEqual(x.unread, []); assert.equal(x.second.model.id, "post:2"); assert.deepEqual(ids(x.before), ["post:3"]);
});
test("two Posts of one day both stand in front, newest first, and an older unit does not keep the second place: it waits at the end", () => {
  const today = [row("early", "post", 2), row("late", "post", 1), row("older", "post", 30), unit("u", 96)];
  const x = news(today, NOW - 5 * H);
  assert.deepEqual(ids(x.front), ["late", "early"]); assert.equal(x.foot.model.id, "u", "told at the end, not dropped"); assert.equal(x.unit.model.id, "u");
  assert.deepEqual(ids(news([row("p1", "post", 10), row("p2", "post", 40), unit("u", 20)]).front), ["p1", "u", "p2"], "a unit between the two stands at its time");
  const fresh = news([row("p1", "post", 10), row("p2", "post", 40), unit("u", 1)]); assert.deepEqual(ids(fresh.front), ["u", "p1", "p2"]); assert.equal(fresh.foot, null); assert.equal(fresh.post.model.id, "p1");
  const one = news([row("p", "post", 10)]); assert.deepEqual(ids(one.front), ["p"]); assert.equal(one.second, null); assert.equal(one.foot, null);
});
test("reading is remembered in this browser apart for every account, only for Posts, and does not grow without end", () => {
  const saved = new Map(); globalThis.window = { localStorage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) } };
  try {
    keepRead("post:5", "acc-a", 10); keepRead("gallery:1", "acc-a", 11); keepRead("post:6", null, 12);
    assert.deepEqual(readPosts("acc-a"), { "post:5": 10 }); assert.deepEqual(readPosts("acc-b"), {}); assert.deepEqual(readPosts(null), { "post:6": 12 });
    assert.ok([...saved.keys()].every(key => !key.includes("acc-")));
    for (let n = 1; n <= 200; n++) keepRead(`post:${n}`, null, 100 + n); assert.equal(Object.keys(readPosts(null)).length, 80); assert.equal(readPosts(null)["post:200"], 300);
    saved.set([...saved.keys()].at(-1), "{broken"); assert.deepEqual(readPosts(null), {});
  } finally { delete globalThis.window; }
});
test("the other rooms are second: one line for a kind from the week, never a Post among them, and a number that woke up is told by itself", () => {
  const docs = [doc("g1", 10, 16, [16, 67]), doc("g2", 290, 16), doc("g3", 340, 16), doc("g4", 12, 750)], awake = awakeOf(docs, NOW);
  assert.deepEqual(awake.get(16), { n: 16, days: 3, span: 30 }); assert.equal(awake.has(67), false); assert.equal(awake.has(750), false);
  const rows = [row("p", "post", 1), row("p2", "post", 2), row("b", "book", 90), row("c", "public_cipher", 3), row("c2", "public_cipher", 4), ...docs.map((item, i) => ({ ...row(item.id, "gallery_update", [10, 290, 340, 12][i]), item }))];
  const x = news(rows, NOW - 5 * H, { awake }); assert.equal(x.woke.model.id, "g1"); assert.equal(x.woke.proof.n, 16);
  assert.deepEqual(x.others.map(line => [line.kind, ids(line.items).join()]), [["book", "b"], ["gallery_update", "g4"], ["public_cipher", "c,c2"]]); assert.equal(news(rows, null).woke, null);
});
test("follow subjects speak the engine's own topics, the nearest first, with the old aliases", () => {
  const post = { sourceKind: "post", author: "הרב לוי סודרי", categories: ["מימד חמש", "וידאו"], tags: ["1335", "נבואה"] };
  const subjects = subjectsOf(post, [{ key: "dimension-five", label: "מימד חמש" }]);
  assert.equal(followedAs(["series:dimension-five"], subjects), "מימד חמש"); assert.equal(followedAs(["category:מימד חמש"], subjects), "מימד חמש");
  assert.equal(followedAs(["author:הרב לוי סודרי", "cat:וידאו"], subjects), "הרב לוי סודרי"); assert.equal(followedAs(["num_1335"], subjects), "המספר 1335");
  assert.equal(followedAs(["els"], subjectsOf({ sourceKind: "public_cipher" })), "צפנים חדשים"); assert.equal(followedAs([], subjects), null);
  assert.ok(!subjectsOf({ ...post, author: "zuriel337" }).some(([topic]) => topic.startsWith("author:")), "a name the site does not show is not told");
});
test("nothing new says so and tells the week; a first visit and a long absence tell the week; a quiet week tells the latest", () => {
  const rows = [row("p1", "post", 50), row("p2", "post", 400)];
  assert.equal(news(rows, NOW - 10 * H).mode, "seen"); assert.equal(news(rows, NOW - 30 * H * 2).mode, "since"); assert.equal(news(rows).mode, "week"); assert.equal(news(rows, NOW - 30 * 24 * H).mode, "week");
  assert.equal(news([row("p2", "post", 400)]).mode, "latest"); assert.equal(news([]).post, null);
});
test("the groups are one line: only messages the public reader placed in a named group, inside the window", () => {
  const m = (h, key = "torat-haremez") => ({ sourceKind: "group_message", at: iso(h), sourceGroup: { key, label: key } });
  assert.deepEqual(groupNews([m(1), m(2, "gilui-yomi"), m(3, null), m(99)], NOW - 30 * H, NOW), { count: 2, more: false, names: ["torat-haremez", "gilui-yomi"] });
  assert.equal(groupNews([m(99)], NOW - 30 * H, NOW), null); assert.equal(groupNews(null, 1, NOW), null);
});
test("the writer of a Post keeps the credit, and a name the site does not show is not told", () => {
  assert.equal(writerOf({ sourceKind: "post", author: "דנה לוי" }), "דנה לוי"); assert.equal(writerOf({ sourceKind: "post", author: "zuriel337" }), null);
});
test("a new video of a series with its own shelf waits first for its follower, and never takes the place of the newest Post", () => {
  const x = news([row("d5", "post", 1, { shelf: true, follow: "מימד חמש" }), row("p", "post", 20), row("p2", "post", 30)], null, { read: {} });
  assert.equal(x.post.model.id, "p"); assert.equal(x.second.model.id, "p2"); assert.deepEqual(ids(x.unread), ["d5"]);
  const mine = { shelf: true, follow: "מימד חמש" }, y = news([row("d1", "post", 1, mine), row("d2", "post", 2, mine), row("d3", "post", 3, mine), ...[20, 30, 40].map(h => row(`p${h}`, "post", h))], null, { read: {} });
  assert.equal(y.second.model.id, "p30"); assert.deepEqual(ids(y.unread), ["d1", "p40"], "several videos of one day do not hide the Posts"); assert.deepEqual(y.others.map(one => [one.kind, ids(one.items).join()]), [["series", "d2,d3"]]);
});
test("whoever does not follow the series is told in one line, until it was opened, and the Posts keep their places", () => {
  const rows = [row("d5", "post", 1, { shelf: true }), row("d6", "post", 24 * 9, { shelf: true }), row("d7", "post", 24 * 20, { shelf: true }), row("p", "post", 20), row("b", "book", 2)];
  const line = read => { const x = news(rows, null, { read }); assert.equal(x.post.model.id, "p"); assert.deepEqual([...x.unread, ...x.before], []); return x.others.map(one => [one.kind, ids(one.items).join()]); };
  assert.deepEqual(line({}), [["series", "d5,d6"], ["book", "b"]]); assert.deepEqual(line({ d5: NOW }), [["series", "d6"], ["book", "b"]]);
  assert.deepEqual(line({ d5: NOW, d6: NOW }), [["book", "b"]]); assert.deepEqual(line(null), [["series", "d5"], ["book", "b"]]);
  assert.deepEqual(news([row("d5", "post", 1, { shelf: true, follow: "מימד חמש" }), rows[3]], null, { read: {} }).others, []);
});

test("the unit the Post shows as its last one leads the older registered one, and is counted; the registered row of the same unit stays", () => {
  const models = [unit("post:5", 500), row("post:6", "post", 5)], glance = { postId: 5, id: "new-1", at: iso(3), href: "/p5?unit=new-1", title: null, equations: [{ phrase: "יעקב אשר", value: 683 }] };
  const told = news(withUnit(models, glance), NOW - 20 * H);
  assert.deepEqual([told.unit.href, told.unit.added, told.unit.unitId, told.count], ["/p5?unit=new-1", "יעקב אשר = 683", "new-1", 2]);
  assert.equal(withUnit(models, { ...glance, at: iso(900) })[0], models[0], "an older one changes nothing");
  assert.equal(withUnit(models, null), models);
  assert.equal(withUnit([row("post:5", "gallery_update", 5)], glance)[0].row.proven, undefined);
});
test("the words under a Post do not repeat its name", () => {
  assert.equal(aboutOf({ label: "האם אליהו מוסר לנו? | מה קורה", summary: "האם אליהו מוסר לנו? אלון לוי קורא את השמות." }), "אלון לוי קורא את השמות.");
  assert.equal(aboutOf({ label: "האם אליהו מוסר לנו?", summary: "האם אליהו מוסר לנו? כן." }), "האם אליהו מוסר לנו? כן.");
  assert.equal(aboutOf({ label: "שם" }), null);
});

const place = (subject, dimensions = {}, h = 1) => lastPlace({ subject, dimensions, updatedAt: iso(h) }, NOW);
test("the last place is the exact address, with its phrase and method, under the name the reader knows", () => {
  const focus = "/number/358?focus=%D7%9E%D7%A9%D7%99%D7%97&method=%D7%A8%D7%92%D7%99%D7%9C";
  assert.deepEqual(place({ id: "358", type: "number", label: "358", href: focus }), { href: focus, name: "משיח", kind: "דף המספר 358" });
  assert.deepEqual(place({ id: "358", type: "number", label: "358", href: "/number/358" }), { href: "/number/358", name: "358", kind: "דף המספר" });
  assert.equal(place({ id: "9", type: "post", label: "פוסט", href: "/a#part" }, { surfaceContextHref: "/a?view=map" }).href, "/a?view=map#part", "the same page with more in its address, and the anchor kept");
  assert.equal(place({ id: "x", type: "phrase", label: "משיח" }, { surfaceContextHref: "/a" }).href, "/a", "a phrase without an address of its own returns to the page it was read in");
});
test("the last place never borrows the address of another room, and is not offered when there is none", () => {
  assert.equal(place({ id: "7", type: "number", label: "7", href: "/world" }, { surfaceContextHref: "/number/358?focus=x" }).href, "/world");
  for (const href of [undefined, "", "/", "/?a=1", "//evil.example", "https://evil.example/a", "javascript:alert(1)", "/2029/me/research", "/2029/control", "/admin", "/2029/journey", "/life-journey"])
    assert.equal(place({ id: "1", type: "post", label: "x", href }), null, String(href));
  assert.equal(lastPlace(null, NOW), null); assert.equal(place(null), null);
  assert.equal(place({ id: "1", type: "post", label: "x", href: "/a" }, {}, 24 * 31), null, "after a month it is no longer the place one stopped at");
  assert.equal(lastPlace({ subject: { id: "1", type: "post", label: "x", href: "/a" } }, NOW), null, "a place with no time is not told");
});
test("the line of the last place: only outside private research, inside the updates, and not beside the same Post", async () => {
  const { readFileSync } = await import("node:fs"), source = readFileSync(new URL("../src/components/experience2029/HomeSince.jsx", import.meta.url), "utf8");
  assert.match(source, /\{keeps \? <Resume lead=\{post\?\.model\.href\} \/> : null\}/);
  assert.match(source, /keeps = known && !hidden/);
  assert.doesNotMatch(source, /להמשיך מהמקום האחרון[^\n]*(recordSiteActivity|track)/);
});

// Journal 1db7b115, case 5 (30.12.2026): the order of the news is settled once, and the way to stop a follow does not depend on it.
test("a follow that is read late, or that stands beside no other news, can still be stopped from the Home", { timeout: 60000 }, async () => {
  const { build } = await import("esbuild"), { JSDOM } = await import("jsdom"), { readFileSync } = await import("node:fs");
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "https://sod1820.co.il/", pretendToBeVisual: true }), kept = {};
  for (const key of ["window", "document", "navigator", "localStorage", "sessionStorage", "HTMLElement", "Node"]) { kept[key] = Object.getOwnPropertyDescriptor(globalThis, key); Object.defineProperty(globalThis, key, { value: key === "window" ? dom.window : dom.window[key], configurable: true, writable: true }); }
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    const plain = { "AuthContext.jsx": "export const useAuth=()=>({user:null,loading:false})", "ResearchProvider.jsx": "export const useResearch=()=>({context:null})", "featureState.js": "export const useLiveLocks=()=>globalThis.none??={}",
      "visitorId.js": "export const getVisitorId=()=>'v'", "unitGlance2029.js": "export const keptUnitGlance=()=>null,newestProvenPostId=()=>null,readUnitGlance=async()=>null,registeredWords=()=>null", "bookNews2029.js": "export const bookNews=()=>[],journeyNews=async()=>[]",
      "worldGroupSource.js": "export const fetchGroupSourceArrivals=async()=>[]", "postFollowShared2029.js": "export const sharedFollowIO={read:()=>new Promise(done=>setTimeout(()=>done({topics:['number:358']}),globalThis.late))}",
      "HomeFront337.jsx": "export default()=>null", "HomeMapPost337.jsx": "export default()=>null", "WaitingLine.jsx": "export default()=>null", "KnowledgeFollow2029.jsx": "export default({topic})=><i data-follow={topic}/>" };
    const code = (await build({ stdin: { contents: `export { createElement } from "react"; export { createRoot } from "react-dom/client"; export { MemoryRouter } from "react-router-dom"; export { default as HomeSince } from "./src/components/experience2029/HomeSince.jsx"; export { visitKey } from "./src/lib/homeSince.js";`, resolveDir: new URL("..", import.meta.url).pathname, loader: "jsx" },
      bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic", loader: { ".css": "empty", ".webp": "empty" }, define: { "import.meta.env": "{}", "import.meta.url": "\"https://x.invalid/a.js\"", "process.env.NODE_ENV": "\"production\"" },
      plugins: [{ name: "alone", setup(b) { b.onResolve({ filter: /\.jsx?$/ }, a => { const file = a.path.split("/").at(-1); return /HomeSince\.jsx$/.test(a.importer) && plain[file] ? { path: file, namespace: "plain" } : null; }); b.onLoad({ filter: /.*/, namespace: "plain" }, a => ({ contents: plain[a.path], loader: "jsx", resolveDir: new URL("..", import.meta.url).pathname })); } }] })).outputFiles[0].text;
    const m = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`), wait = ms => new Promise(done => setTimeout(done, ms));
    const post = n => ({ id: `post:${n}`, href: `/post/${n}`, title: `פוסט ${n}`, at: new Date(Date.now() - n * H).toISOString(), subjects: [], item: { sourceKind: "post", sourcePublishedAt: new Date(Date.now() - n * H).toISOString() }, row: {} });
    const open = async (late, count) => {
      globalThis.late = late; dom.window.localStorage.clear(); dom.window.localStorage.setItem(m.visitKey(null), JSON.stringify({ since: Date.now() - 50 * H, last: Date.now() - 49 * H, at: Date.now() - 49 * H }));
      const box = dom.window.document.createElement("div"); dom.window.document.body.append(box); const root = m.createRoot(box);
      root.render(m.createElement(m.MemoryRouter, null, m.createElement(m.HomeSince, { models: Array.from({ length: count }, (_, i) => post(i + 1)), loading: false })));
      await wait(1700); const early = [...box.querySelectorAll("[data-home-update-item]")].map(x => x.dataset.homeUpdateItem), more = box.querySelector("[data-post-latest-more]");
      assert.ok(more, `${late}/${count}: there is a way in`); await wait(400);
      assert.deepEqual([...box.querySelectorAll("[data-home-update-item]")].map(x => x.dataset.homeUpdateItem), early, "a late answer moves nothing");
      box.querySelector("[data-post-latest-more]").click(); for (let i = 0; i < 40 && !box.querySelector("[data-follow]"); i++) await wait(50);   // the buttons are a part of their own, loaded on opening
      const follows = [...box.querySelectorAll("[data-follow]")].map(x => x.dataset.follow); root.unmount(); box.remove(); return follows;
    };
    for (const [late, count] of [[20, 12], [1850, 12], [20, 1], [1850, 1]]) assert.deepEqual(await open(late, count), ["codes:new", "number:358"], `answer after ${late}ms, ${count} posts`);
  } finally { for (const [key, was] of Object.entries(kept)) was ? Object.defineProperty(globalThis, key, was) : delete globalThis[key]; }
});

// Two lists of one length are not one list: a book in the place of a book, a journey in the place of a book, and a book that closes while it is on the screen.
test("the line of books and journeys follows what it tells and not how many, also when it changes under a reader", { timeout: 60000 }, async () => {
  const { build } = await import("esbuild"), { JSDOM } = await import("jsdom"), resolveDir = new URL("..", import.meta.url).pathname;
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "https://sod1820.co.il/", pretendToBeVisual: true }), kept = {}, heard = new Set(), fixture = { flags: null, books: [], journeys: async () => [] };
  for (const key of ["window", "document", "navigator", "localStorage", "sessionStorage", "HTMLElement", "Node"]) { kept[key] = Object.getOwnPropertyDescriptor(globalThis, key); Object.defineProperty(globalThis, key, { value: key === "window" ? dom.window : dom.window[key], configurable: true, writable: true }); }
  globalThis.__shelf = { fixture, hear: f => { heard.add(f); return () => heard.delete(f); } };
  try {
    const plain = { "AuthContext.jsx": "export const useAuth=()=>({user:null,loading:false})", "ResearchProvider.jsx": "export const useResearch=()=>({context:null})",
      "featureState.js": "import { useSyncExternalStore } from 'react'; export const useLiveLocks=()=>useSyncExternalStore(globalThis.__shelf.hear,()=>globalThis.__shelf.fixture.flags)",
      "visitorId.js": "export const getVisitorId=()=>'v'", "unitGlance2029.js": "export const keptUnitGlance=()=>null,newestProvenPostId=()=>null,readUnitGlance=async()=>null,registeredWords=()=>null",
      "bookNews2029.js": "const f=globalThis.__shelf.fixture; export const bookNews=()=>f.books,journeyNews=()=>f.journeys()", "worldGroupSource.js": "export const fetchGroupSourceArrivals=async()=>[]",
      "postFollowShared2029.js": "export const sharedFollowIO={read:async()=>({topics:[]})}", "HomeFront337.jsx": "export default()=>null", "HomeMapPost337.jsx": "export default()=>null", "WaitingLine.jsx": "export default()=>null", "KnowledgeFollow2029.jsx": "export default()=>null" };
    const code = (await build({ stdin: { contents: `export { createElement } from "react"; export { createRoot } from "react-dom/client"; export { MemoryRouter } from "react-router-dom"; export { default as HomeSince } from "./src/components/experience2029/HomeSince.jsx";`, resolveDir, loader: "jsx" },
      bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic", loader: { ".css": "empty", ".webp": "empty" }, define: { "import.meta.env": "{}", "import.meta.url": "\"https://x.invalid/b.js\"", "process.env.NODE_ENV": "\"production\"" },
      plugins: [{ name: "alone", setup(b) { b.onResolve({ filter: /\.jsx?$/ }, a => { const file = a.path.split("/").at(-1); return /HomeSince\.jsx$/.test(a.importer) && plain[file] ? { path: file, namespace: "plain" } : null; }); b.onLoad({ filter: /.*/, namespace: "plain" }, a => ({ contents: plain[a.path], loader: "jsx", resolveDir })); } }] })).outputFiles[0].text;
    const m = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`), wait = ms => new Promise(done => setTimeout(done, ms)), at = new Date(Date.now() - 2 * H).toISOString();
    const one = (kind, id, more) => ({ id: `${kind}:${id}`, title: id, at, href: kind === "book" ? `/book/${id}` : `/journeys/${id}`, line: null, cover: null, subjects: [], item: { sourceKind: kind }, row: {}, ...more });
    const posts = [1, 2].map(n => ({ id: `post:${n}`, href: `/post/${n}`, title: `פוסט ${n}`, at: new Date(Date.now() - n * H).toISOString(), subjects: [], item: { sourceKind: "post", sourcePublishedAt: new Date(Date.now() - n * H).toISOString() }, row: {} }));
    const box = dom.window.document.getElementById("root"), root = m.createRoot(box), told = () => [...box.querySelectorAll("[data-home-update-item]")].map(x => x.dataset.homeUpdateItem).filter(id => !id.startsWith("post:"));
    const change = async (books, journeys = async () => []) => { Object.assign(fixture, { books, journeys, flags: { turn: (fixture.flags?.turn || 0) + 1 } }); heard.forEach(f => f()); await wait(120); return told(); };
    fixture.books = [one("book", "a")]; root.render(m.createElement(m.MemoryRouter, null, m.createElement(m.HomeSince, { models: posts, loading: false }))); await wait(1800);
    assert.deepEqual(told(), ["book:a"]);
    const line = box.querySelector('[data-home-update-item="book:a"]'); assert.deepEqual(await change([one("book", "a")]), ["book:a"]); assert.equal(box.querySelector('[data-home-update-item="book:a"]'), line, "nothing changed: the line is the same line");
    assert.deepEqual(await change([one("book", "b")]), ["book:b"], "a book in the place of a book");
    assert.deepEqual(await change([], async () => [one("journey", "j")]), ["journey:j"], "a journey in the place of a book");
    assert.deepEqual(await change([one("book", "b")]), ["book:b"], "and back");
    await change([one("book", "b", { title: "שם חדש" })]); assert.match(box.querySelector('[data-home-update-item="book:b"]').textContent, /שם חדש/, "the same book with another name");
    assert.deepEqual(await change([], () => new Promise(() => {})), [], "a book that closed does not wait for an answer about the journeys that never comes");
    assert.deepEqual(await change([one("book", "b")], async () => { throw new Error("down"); }), ["book:b"], "a failed answer about the journeys holds no book back");
    assert.deepEqual(await change([]), [], "an approval that is taken back, or a lock that closes, while the Home stands open");
    root.unmount();
  } finally { delete globalThis.__shelf; for (const [key, was] of Object.entries(kept)) was ? Object.defineProperty(globalThis, key, was) : delete globalThis[key]; }
});
