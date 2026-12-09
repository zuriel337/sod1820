// E1 (ZURIEL 8.12.2026, finding d72738c6): a click on a stated gematria value made before the app adopts the article-first document is
// remembered by one inline script and replayed ONCE after adoption. Checks: what is captured, what is never captured, the replay guards
// (age, place, visibility, dialog, node/occurrence), single consumption (no double activation), and that the wiring adds no import to the
// shell, no network and no storage.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { JSDOM } from "jsdom";
import { earlyArticleClickScript2029 } from "../public-reading-deploy/early-click.js";
import { takeEarlyArticleClick2029, replayEarlyArticleClick2029, EARLY_CLICK_MAX_AGE_MS } from "../src/lib/research/earlyArticleClick2029.js";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const scriptText = earlyArticleClickScript2029();
const body = scriptText.replace(/^<script>/, "").replace(/<\/script>$/, "");

const ARTICLE = `<div id="sod29-ssr-article" data-ssr-post="1"><div data-ssr-body="true">
  <p><button type="button" id="a" data-gem="1820" class="sod29-gematria-value">1820</button> <button type="button" id="b" data-gem="613" role="button">613</button></p>
  <p><button type="button" id="c" data-gem="1820">1820</button> <button type="button" id="d" data-gem="שלום">שלום</button> <a id="e" href="/number/26" data-gem="26">26</a> <span id="f" data-gem="26">26</span></p>
</div></div><section id="live"></section>`;

// A document with the inline script installed. The shipped script refuses untrusted events (isTrusted); jsdom cannot make trusted ones, so the
// behaviour is run on a copy with exactly that one guard removed, and the shipped text is checked to contain it.
function page({ url = "https://sod1820.co.il/post/1" } = {}) {
  const dom = new JSDOM(`<!doctype html><body>${ARTICLE}</body>`, { url, runScripts: "outside-only" });
  dom.window.eval(body.replace("!e.isTrusted||", ""));
  return dom;
}
const click = (dom, id, init = {}) => dom.window.document.getElementById(id).dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));

test("the shipped capture script is small, self-contained, trusted-only and touches no network or storage", () => {
  assert.match(scriptText, /^<script>\(function\(d,w\)/);
  assert.match(scriptText, /!e\.isTrusted/, "only a real user click is remembered");
  assert.doesNotMatch(body, /fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|eval\(|import\(|document\.cookie|innerHTML/);
  assert.ok(Buffer.byteLength(scriptText) < 1100, `inline script is ${Buffer.byteLength(scriptText)} bytes`);
  assert.ok(gzipSync(scriptText).length < 600);
});

test("capture: a numeric value button inside the first document's article is remembered; the last click wins; no modifier, no link, no word, no span", () => {
  const dom = page();
  const q = () => dom.window.__sodEarlyClick;
  assert.equal(q().c, null);
  click(dom, "d"); click(dom, "e"); click(dom, "f");
  assert.equal(q().c, null, "a word value, a link and a plain span are never captured");
  click(dom, "a", { ctrlKey: true }); click(dom, "a", { shiftKey: true }); click(dom, "a", { metaKey: true }); click(dom, "a", { altKey: true }); click(dom, "a", { button: 1 });
  assert.equal(q().c, null, "modified and non-primary clicks open nothing in a window, so nothing is replayed");
  click(dom, "a");
  assert.equal(q().c.g, "1820"); assert.equal(q().c.i, 0); assert.equal(q().c.p, "/post/1");
  click(dom, "c");
  assert.equal(q().c.g, "1820"); assert.equal(q().c.i, 1, "the occurrence number among the same value");
  click(dom, "b");
  assert.equal(q().c.g, "613", "the last click is the reader's intent");
});

test("capture ends when the page takes it: a later click is the page's own and is never recorded", () => {
  const dom = page(); const win = dom.window;
  click(dom, "a");
  const live = win.document.getElementById("live");
  live.append(...win.document.querySelector('[data-ssr-body="true"]').childNodes);
  assert.equal(takeEarlyArticleClick2029({ root: live, win }).id, "a");
  click(dom, "b");
  assert.equal(win.__sodEarlyClick.c, null);
  assert.equal(takeEarlyArticleClick2029({ root: live, win }), null, "taken once");
});

function adopted(options) {
  const dom = page(options), win = dom.window, live = win.document.getElementById("live");
  return { dom, win, live, adopt: () => live.append(...win.document.querySelector('[data-ssr-body="true"]').childNodes), count: id => win.__clicks[id] || 0 };
}
function listen(ctx) {
  ctx.win.__clicks = {};
  ctx.live.addEventListener("click", event => { const b = event.target.closest("[data-gem]"); if (b) ctx.win.__clicks[b.id] = (ctx.win.__clicks[b.id] || 0) + 1; });
}

test("replay: exactly one click on the same button, in a microtask, and a second replay does nothing", async () => {
  const ctx = adopted(); listen(ctx);
  click(ctx.dom, "a");
  ctx.adopt();
  let queued = null;
  assert.equal(replayEarlyArticleClick2029(ctx.live, { win: ctx.win, defer: fn => { queued = fn; } }), true);
  assert.equal(ctx.count("a"), 0, "nothing runs before the deferred step");
  queued();
  assert.equal(ctx.count("a"), 1, "one click, on the remembered button");
  assert.equal(replayEarlyArticleClick2029(ctx.live, { win: ctx.win, defer: fn => { queued = fn; } }), false, "a second replay finds nothing: the capture was closed when it was taken");
  click(ctx.dom, "a");
  assert.equal(ctx.win.__sodEarlyClick.c, null, "the reader's own next click is not recorded");
});

test("replay guards: stale, another address, hidden tab, open modal, removed node, wrong value are all dropped", () => {
  const cases = [
    ["stale", ctx => ({ now: () => Date.now() + EARLY_CLICK_MAX_AGE_MS + 1 })],
    ["clock went backwards", () => ({ now: () => Date.now() - 60000 })],
    ["other address", ctx => { ctx.win.history.pushState({}, "", "/post/2"); return {}; }],
    ["other search", ctx => { ctx.win.history.pushState({}, "", "/post/1?x=1"); return {}; }],
    ["hidden tab", ctx => { Object.defineProperty(ctx.win.document, "visibilityState", { value: "hidden", configurable: true }); return {}; }],
    ["modal open", ctx => { ctx.win.document.body.insertAdjacentHTML("beforeend", '<div role="dialog" aria-modal="true"></div>'); return {}; }],
    ["node removed and not replaced", ctx => { ctx.live.querySelector("#a").remove(); ctx.live.querySelector("#c").remove(); return {}; }],
    ["node disabled", ctx => { ctx.live.querySelector("#a").disabled = true; return {}; }],
    ["value changed", ctx => { ctx.live.querySelector("#a").setAttribute("data-gem", "1821"); return {}; }],
  ];
  for (const [name, arrange] of cases) {
    const ctx = adopted(); listen(ctx);
    click(ctx.dom, "a");
    ctx.adopt();
    const extra = arrange(ctx) || {};
    let ran = false;
    assert.equal(replayEarlyArticleClick2029(ctx.live, { win: ctx.win, defer: fn => { ran = true; fn(); }, ...extra }), false, name);
    assert.equal(ran, false, name);
    assert.equal(ctx.count("a") + ctx.count("c"), 0, name);
  }
});

test("replay when the page replaced the article: the same value, same text and same occurrence number is found", () => {
  const ctx = adopted(); listen(ctx);
  click(ctx.dom, "c");   // second 1820
  ctx.win.document.getElementById("sod29-ssr-article").remove();
  ctx.live.innerHTML = `<p><button id="x1" data-gem="1820">1820</button> <button id="x2" data-gem="1820">1820</button></p>`;
  let fn = null;
  assert.equal(replayEarlyArticleClick2029(ctx.live, { win: ctx.win, defer: f => { fn = f; } }), true);
  fn();
  assert.deepEqual(ctx.win.__clicks, { x2: 1 });
  const other = adopted(); listen(other);
  click(other.dom, "c");
  other.win.document.getElementById("sod29-ssr-article").remove();
  other.live.innerHTML = `<p><button id="y1" data-gem="1820">1820</button> <button id="y2" data-gem="1820">אלף</button></p>`;
  assert.equal(replayEarlyArticleClick2029(other.live, { win: other.win, defer: f => f() }), false, "a different text at that place is not guessed");
});

test("no capture script on the page: the replay is a no-op and marks nothing", () => {
  const dom = new JSDOM(`<!doctype html><body>${ARTICLE}</body>`, { url: "https://sod1820.co.il/post/1" });
  assert.equal(replayEarlyArticleClick2029(dom.window.document.getElementById("live"), { win: dom.window }), false);
  assert.equal(takeEarlyArticleClick2029({ root: null, win: null }), null);
});

test("wiring: the build puts the capture before the bootstrap; the Post page replays in both article effects; no new shell import", () => {
  const build = read("../scripts/build-public-reading-production.mjs");
  assert.match(build, /\$\{earlyArticleClickScript2029\(\)\}\$\{publicReadingBootstrap\(entry\[1\], sha\)\}/);
  const page = read("../src/pages/Post2029Page.jsx");
  assert.equal((page.match(/replayEarlyArticleClick2029\(target\)/g) || []).length, 2, "adopted and replaced");
  assert.match(page, /import \{ replayEarlyArticleClick2029 \} from "\.\.\/lib\/research\/earlyArticleClick2029\.js";/);
  for (const file of ["../src/lib/research/earlyArticleClick2029.js", "../public-reading-deploy/early-click.js"]) assert.doesNotMatch(read(file), /^import /m, `${file} imports nothing`);
  for (const file of ["../src/components/experience2029/Sod2029Shell.jsx", "../src/components/experience2029/SystemFrame2029.jsx"]) {
    try { assert.doesNotMatch(read(file), /earlyArticleClick2029|early-click/, `${file} is not touched`); } catch (error) { if (error.code === "ENOENT") continue; throw error; }
  }
});
