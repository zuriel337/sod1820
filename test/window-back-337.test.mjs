// On a phone, Back closes the open window or the menu before it leaves the page (src/lib/windowBack337.js), with the one entry of the story window.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { windowBack337 } from "../src/lib/windowBack337.js";

// A browser's joint history, small: traversal is asynchronous and tells the listeners in the order they were registered, a push drops what was ahead.
// The router is the first listener, as on the site: it learns the address of every step it hears.
function browser() {
  const listeners = [];
  let entries = [{ state: { key: "a", idx: 0 }, url: "/post/a" }], at = 0;
  const go = step => queueMicrotask(() => {
    if (!entries[at + step]) { if (step < 0) win.left = true; return; }
    at += step;
    let stopped = false;
    const event = { stopImmediatePropagation() { stopped = true; } };
    for (const listen of listeners) if (!stopped) listen(event);
  });
  const part = pick => new URL(entries[at].url, "https://local.invalid")[pick];
  const win = { left: false, router: "/post/a",
    location: { get pathname() { return part("pathname"); }, get search() { return part("search"); }, get hash() { return part("hash"); } },
    history: { get state() { return entries[at].state; }, back: () => go(-1), forward: () => go(1),
      replaceState(state, _, url = entries[at].url) { entries[at] = { state, url }; },
      pushState(state, _, url = entries[at].url) { entries = [...entries.slice(0, at + 1), { state, url }]; at += 1; } },
    addEventListener: (_, listen) => listeners.push(listen), removeEventListener: (_, listen) => listeners.splice(listeners.indexOf(listen), 1),
    route(key) { win.router = `/post/${key}`; win.history.pushState({ key, idx: entries[at].state.idx + 1 }, "", win.router); },
    get url() { return entries[at].url; }, get length() { return entries.length; }, get at() { return at; } };
  listeners.push(() => { win.router = win.url; win.render?.(); });
  return win;
}
const settle = async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); };
function page() {
  const win = browser(), steps = windowBack337(win), seen = [];
  const show = (open, close = () => { seen.push("closed"); show(false); }) => { win.render = () => steps.set(open, close, win.router); win.render(); };
  show(false);
  return { win, steps, show, seen };
}

test("Back closes the open window, stays on the page, and the next Back leaves it", async () => {
  const { win, show, seen } = page();
  show(true); show(true);
  assert.equal(win.length, 2, "one entry for one window");
  assert.deepEqual({ ...win.history.state }, { key: "a", idx: 0, sod29Window: true }, "the page's own entry, marked");
  win.history.back(); await settle();
  assert.deepEqual(seen, ["closed"]); assert.equal(win.at, 0); assert.equal(win.left, false);
  win.history.back(); await settle();
  assert.equal(win.left, true, "with nothing open, Back leaves as before");
});

test("closing by the button takes the entry away, so Back leaves at once", async () => {
  const { win, show, seen } = page();
  show(true); show(false); await settle();
  assert.equal(win.at, 0); assert.deepEqual(seen, []); assert.equal(win.left, false);
  show(true); show(false); show(true); await settle();   // opened again before the step back arrived
  assert.equal(win.history.state.sod29Window, true); assert.equal(win.at, 1);
  win.history.back(); await settle(); assert.deepEqual(seen, ["closed"]);
});

test("a link inside the window: Back returns to the page, and the step after it is not lost on the closed window", async () => {
  const { win, show, seen } = page();
  win.route("b"); show(false);
  show(true); win.route("c"); show(false); await settle();
  assert.equal(win.history.state.key, "c"); assert.equal(win.at, 3);
  win.history.back(); await settle(); show(false);
  assert.equal(win.history.state.key, "b"); assert.equal(win.at, 2);
  win.history.back(); await settle(); show(false);
  assert.equal(win.history.state.key, "a", "one press, one page"); assert.equal(win.at, 0);
  win.history.forward(); await settle(); show(false); assert.equal(win.history.state.key, "b");
  win.history.forward(); await settle(); assert.equal(win.history.state.key, "c", "forward passes the closed window");
  assert.deepEqual(seen, []);
});

test("a page change under a window that is still closing never adds an entry to the new page", async () => {
  const { win, show } = page();
  show(true); win.route("b"); show(true); assert.equal(win.length, 3);
  show(false); await settle(); assert.equal(win.history.state.key, "b"); assert.equal(win.length, 3);
});

test("a window that closes onto another one keeps Back for that one too", async () => {
  const { win, show } = page(), closed = [];
  show(true, () => { closed.push("report"); show(true, () => { closed.push("area"); show(false); }); });
  win.history.back(); await settle(); assert.equal(win.history.state.sod29Window, true);
  win.history.back(); await settle(); assert.deepEqual(closed, ["report", "area"]); assert.equal(win.left, false);
});

test("a story opened over a window is closed by its own step", async () => {
  const { win, show, seen } = page();
  show(true); win.history.pushState({ ...win.history.state, orGeulaStory: true }); show(true);
  win.history.back(); await settle(); assert.deepEqual(seen, []);
  win.history.back(); await settle(); assert.deepEqual(seen, ["closed"]);
});

test("the address a page wrote for its window stays, and the router's own address does not move", async () => {
  for (const leave of ["button", "back"]) {
    const { win, show, seen } = page();
    win.history.replaceState(win.history.state, "", "/post/a#word-3");   // the post names the opened number; the router is not told
    show(true); assert.equal(win.url, "/post/a#word-3");
    if (leave === "button") show(false); else win.history.back();
    await settle();
    assert.deepEqual(seen, leave === "back" ? ["closed"] : []);
    assert.equal(win.at, 0); assert.equal(win.url, "/post/a#word-3"); assert.equal(win.router, "/post/a", "the previous station stays a step away");
    show(true); assert.equal(win.length, 2); win.history.back(); await settle();
    assert.equal(win.at, 0); assert.equal(win.left, false); assert.equal(win.router, "/post/a");
  }
});

test("the frame gives every window and the menu to it, on a phone only", () => {
  const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), steps = read("src/lib/windowBack337.js");
  assert.match(steps, /Boolean\(narrow && \(transientKind \|\| navOpen\)\)/);
  assert.match(read("src/components/experience2029/SystemFrame2029.jsx"), /<Skin \{\.\.\.\{location,surface,narrow,navOpen,transientKind,closeGate,openNumber,closeTransient,closeMobileNav\}\}>/);
  assert.match(read("src/components/experience2029/RoyalMotion2029.jsx"), /^ useWindowBack337\(props\)$/m);
  assert.doesNotMatch(steps, /location\.(?:hash|href)\s*=[^=]|location\.assign|navigate\(/, "no route of its own");
});
