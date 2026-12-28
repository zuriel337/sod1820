// Foundation 13 (ZURIEL 27.12.2026): in private research nothing that was researched leaves through a side door: the marketing senders, the log of the answers,
// and a browser that declares itself automatic is never counted as a person. Real functions, a stand-in for the network.
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const store = new Map(), sent = [], calls = [];
globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.document = { cookie: "vb=browser", referrer: "", title: "" };
globalThis.location = { origin: "https://site.test", pathname: "/number/משיח", href: "https://site.test/number/משיח", hostname: "site.test" };
globalThis.window = globalThis;
globalThis.gtag = (...a) => calls.push(["ga", ...a]);
globalThis.fbq = (...a) => calls.push(["fb", ...a]);
globalThis.fetch = async (url, init) => { sent.push({ url: String(url), body: String(init?.body || "") }); return new Response("{}", { status: 200, headers: { "content-type": "application/json" } }); };
const load = async contents => {
  const out = await build({ stdin: { contents, resolveDir: new URL("..", import.meta.url).pathname }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
    define: { "import.meta.env": JSON.stringify({ VITE_META_PIXEL_ID: "1", MODE: "production" }) },
    plugins: [{ name: "client", setup(b) { b.onResolve({ filter: /\/supabase\.js$/ }, () => ({ path: "client", namespace: "client" })); b.onLoad({ filter: /.*/, namespace: "client" }, () => ({ loader: "js",
      contents: 'export const supabase = globalThis.__client; export default supabase; export const SUPABASE_URL = "https://db.test", SUPABASE_ANON = "k"; export const logActivity = async () => {}, subscribeEmail = async () => {}, getSiteFlags = async () => ({}), logView = async () => {};' })); } }] });
  return import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
};
const rpcs = [];
let duringAnswer = () => {};
globalThis.__client = { rpc: async (name, args) => { rpcs.push([name, args]); return { data: "log-1" }; }, functions: { invoke: async () => { duringAnswer(); return { data: { analysis: "תשובה על משיח", style_key: "s" } }; } }, from: () => ({}) };

const { trackConversion, trackMarketingPageview, setAnon } = await load('export { trackConversion, trackMarketingPageview } from "./src/lib/marketing.js"; export { setAnon } from "./src/lib/privacy.js";');
const run = action => { calls.length = 0; sent.length = 0; action(); return { calls: [...calls], sent: [...sent] }; };

test("a conversion in public research goes everywhere as before; in private research it is counted without a word, an address or Meta", () => {
  const open = run(() => trackConversion("follow", { topic: "number:358" }));
  assert.deepEqual(open.calls[0], ["ga", "event", "follow", { topic: "number:358" }]);
  assert.equal(open.calls[1][0], "fb"); assert.equal(open.sent.length, 1);
  setAnon(true);
  const hidden = run(() => { trackConversion("follow", { topic: "number:358" }); trackMarketingPageview(); });
  setAnon(false);
  assert.deepEqual(hidden, { calls: [["ga", "event", "follow", { page_location: "https://site.test", page_path: "/", page_title: "SOD1820" }]], sent: [] });
  assert.doesNotMatch(JSON.stringify(hidden), /358|משיח/);
});

test("Meta's own script reads the address by itself: it is not loaded in private research, and is silenced when a visit turns private", async () => {
  const scripts = [], first = { parentNode: { insertBefore: script => scripts.push(script.src) } }, stub = globalThis.fbq;
  Object.assign(globalThis.document, { createElement: () => ({}), getElementsByTagName: () => [first] });
  delete globalThis.fbq;
  const { initMarketing, setAnon: set } = await load('export { initMarketing } from "./src/lib/marketing.js"; export { setAnon } from "./src/lib/privacy.js";');
  set(true); initMarketing();
  assert.deepEqual([scripts, globalThis.fbq], [[], undefined], "private from the start: no script and no queue");
  set(false); initMarketing(); initMarketing();
  assert.deepEqual(scripts, ["https://connect.facebook.net/en_US/fbevents.js"], "public again: loaded once");
  const told = () => globalThis.fbq.queue.map(args => [...args]);
  assert.deepEqual([told(), globalThis.fbq.disablePushState], [[["init", "1"]], undefined], "public research is measured as before");
  set(true);
  assert.deepEqual([told().at(-1), globalThis.fbq.disablePushState], [["consent", "revoke"], true]);
  set(false);
  assert.ok(!told().some(([, word]) => word === "grant"), "nothing that was held is released in the same page");
  globalThis.fbq = stub;
});

test("the log of answers keeps a public question, and never one asked in private, whenever the switch moved", async () => {
  const { getAiAnalysis, askRaziel, setAnon: set } = await load('export { getAiAnalysis, askRaziel } from "./src/lib/supabaseApi2029.js"; export { setAnon } from "./src/lib/privacy.js";');
  const logged = async (start, during) => {
    rpcs.length = 0; const answers = [];
    for (const ask of [() => getAiAnalysis({ kind: "word", subject: "משיח", facts: "358" }), () => askRaziel({ subject: "משיח", facts: "358" })]) { set(start); duringAnswer = () => set(during); answers.push(await ask()); }
    set(false); duringAnswer = () => {};
    assert.ok(answers.every(Boolean), "the answer itself arrives as always");
    return rpcs.filter(([name]) => name === "ai_log_analysis").length;
  };
  assert.equal(await logged(false, false), 2, "public");
  assert.equal(await logged(true, true), 0, "private");
  assert.equal(await logged(true, false), 0, "private when it was asked");
  assert.equal(await logged(false, true), 0, "private when the answer came");
});

test("a browser that declares itself automatic is not a person, even with an ordinary name; a person stays a person", async () => {
  const { isBot } = await load('export { isBot } from "./src/lib/botVerdict.js";');
  const as = (webdriver, cookie, userAgent = "Mozilla/5.0 (iPhone) Safari/605.1") => { Object.defineProperty(globalThis, "navigator", { value: { userAgent, webdriver }, configurable: true, writable: true }); document.cookie = cookie; return isBot(); };
  assert.equal(as(true, "vb=browser"), true); assert.equal(as(true, ""), true);
  assert.equal(as(false, "vb=browser"), false); assert.equal(as(undefined, "vb=browser"), false); assert.equal(as(false, ""), false);
  assert.equal(as(false, "vb=bot"), true); assert.equal(as(false, "", "Googlebot/2.1"), true);
});
