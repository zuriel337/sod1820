// Behavioural proof (real component, jsdom): an AI answer that arrives after the account changed is neither shown nor written back to memory,
// the disclosure is on screen before any request, and nothing is requested on mount. Bundled with esbuild; the account, the transport and
// the event bus are stubs (the real server contract is proven in name-reading-server-2029.test.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(new URL("..", import.meta.url).pathname);
const DISCLOSURE = "השם שהוזן יועבר לספק הבינה המלאכותית לצורך הקריאה. התוצאה היא פרשנות סמלית בלבד, ולא קביעה על האדם או תחזית עתידית.";

const stubs = {
  auth: `import { useSyncExternalStore } from "react";
    const s = globalThis.__auth;
    export const useAuth = () => ({ user: useSyncExternalStore(s.subscribe, s.get) });`,
  analyze: `export const analyze = (args) => globalThis.__analyze(args);`,
  events: `export const emit = () => {};`,
  api: `export const NAME_AI_DISCLOSURE = ${JSON.stringify(DISCLOSURE)};`,
};

async function loadComponent(dir) {
  const real = readFileSync(join(root, "src/lib/supabaseApi2029.js"), "utf8");
  const m = real.match(/export const NAME_AI_DISCLOSURE = '([^']+)';/);
  assert.ok(m && m[1] === DISCLOSURE, "the text in supabaseApi2029.js is exactly the approved disclosure");
  const out = join(dir, "bundle.mjs");
  await build({
    entryPoints: [join(root, "src/components/gematria2029/CalculatorNameAnalysis2029.jsx")],
    outfile: out, bundle: true, format: "esm", platform: "node", jsx: "automatic", logLevel: "silent", external: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
    loader: { ".css": "empty", ".jsx": "jsx" },
    define: { "process.env.NODE_ENV": '"development"' },
    plugins: [{
      name: "stubs",
      setup(b) {
        const map = [[/lib\/AuthContext\.jsx$/, "auth"], [/lib\/aiAnalysis\.js$/, "analyze"], [/lib\/events\.js$/, "events"], [/lib\/supabaseApi2029\.js$/, "api"]];
        b.onResolve({ filter: /.*/ }, (args) => {
          for (const [re, key] of map) if (re.test(args.path)) return { path: key, namespace: "stub" };
          return null;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (args) => ({ contents: stubs[args.path], loader: "js", resolveDir: root }));
      },
    }],
  });
  return import(pathToFileURL(out).href + `?t=${Date.now()}`);
}

const flush = () => new Promise((r) => setTimeout(r, 0));

test("account switch while a request runs: the late answer is dropped, not shown and not remembered; disclosure precedes the buttons", async () => {
  mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
  const dir = mkdtempSync(join(root, "node_modules/.cache/name-reading-switch-"));
  const dom = new JSDOM("<!doctype html><html><body><div id=root></div></body></html>", { url: "https://example.test/", pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
  let user = { id: "A" };
  const listeners = new Set();
  globalThis.__auth = { get: () => user, subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); } };
  const calls = [];
  globalThis.__analyze = (args) => new Promise((resolveCall) => { calls.push({ args, resolveCall }); });
  try {
    const mod = await loadComponent(dir);
    const React = (await import("react")).default;
    const { createRoot } = await import("react-dom/client");
    const { act } = await import("react");
    const host = document.getElementById("root");
    const root = createRoot(host);
    const element = React.createElement(mod.default, { expression: "דני ממן", selection: { methodKey: "רגיל" }, methods: [{ key: "רגיל" }], surface: "test", variant: "pro" });
    await act(async () => { root.render(element); });
    assert.equal(calls.length, 0, "nothing is requested on mount");
    const text = () => host.textContent;
    assert.ok(text().includes(DISCLOSURE), "the disclosure is shown before any action");
    assert.ok(host.innerHTML.indexOf("sod29-name-ai-disclosure") < host.innerHTML.indexOf("sod29-name-ai-actions"), "the disclosure sits above the buttons");
    const click = async (label) => {
      const b = [...host.querySelectorAll(".sod29-name-ai-actions > button")].find((x) => x.textContent.includes(label));
      assert.ok(b, label);
      await act(async () => { b.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); });
    };
    const ok = (analysis) => ({ ok: true, analysis, evidence: null });

    // 1) account A asks; the account switches to B while the request is still running; A's answer arrives late.
    await click("ניתוח השם");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].args.nameReading.isCurrent(), true, "current while the account is unchanged");
    user = { id: "B" };
    await act(async () => { listeners.forEach((fn) => fn()); });
    assert.equal(calls[0].args.nameReading.isCurrent(), false, "no longer current after the account changed");
    await act(async () => { calls[0].resolveCall(ok("החוט המשותף — קריאה של החשבון הקודם\nמסר — סוד של A")); await flush(); });
    assert.ok(!text().includes("סוד של A") && !text().includes("החשבון הקודם"), "the previous account's answer is not shown");
    assert.equal(host.querySelectorAll(".sod29-name-ai-result").length, 0);
    assert.equal(host.querySelector(".sod29-name-ai-actions > button[disabled]"), null, "the buttons are free again for the new account");

    // 2) account B asks for the same lens: nothing was remembered from A, so the server is asked again.
    await click("ניתוח השם");
    assert.equal(calls.length, 2, "A's late answer was not written into memory");
    await act(async () => { calls[1].resolveCall(ok("החוט המשותף — קריאה של B\nמסר — של B")); await flush(); });
    assert.ok(text().includes("של B"));

    // 3) back to A: B's reading is not shown to A, and A's dropped answer is not in memory either.
    user = { id: "A" };
    await act(async () => { listeners.forEach((fn) => fn()); });
    assert.ok(!text().includes("של B"), "another account's reading is never shown");
    await click("ניתוח השם");
    assert.equal(calls.length, 3, "every account change wipes the memory");
    await act(async () => { calls[2].resolveCall(ok("החוט המשותף — קריאה שנייה של A\nמסר — א")); await flush(); });
    assert.ok(text().includes("קריאה שנייה של A"));

    // 4) same account, normal flow: the memo serves a repeat without a request.
    await click("ניתוח השם");
    assert.equal(calls.length, 3, "a finished reading of the same account is served from memory");
    await act(async () => { root.unmount(); });
  } finally {
    rmSync(dir, { recursive: true, force: true });
    dom.window.close();
    for (const k of ["window", "document", "IS_REACT_ACT_ENVIRONMENT", "__auth", "__analyze"]) delete globalThis[k];
  }
});
