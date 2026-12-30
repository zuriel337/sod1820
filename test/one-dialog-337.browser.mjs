// One behaviour for every dialog (Design V2 §14.13, foundation 15): the real components in a real browser, with nothing leaving this computer.
// Focus moves in, stays in and returns to the opener; Escape closes the newest dialog only; the page behind is held; a parent that draws again does not
// move the focus. Run: node --test test/one-dialog-337.browser.mjs
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { LOCAL_ONLY } from "./helpers/localNetworkOnly.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
// The page around the dialogs is a stand-in; the dialogs are the site's own files.
const STUBS = { "supabase.js": "export const supabase={}", "AuthContext.jsx": "export const useAuth=()=>({user:null})",
  "tracking.js": "export const getVisitorId=()=>'';export const track=()=>{};export const trackShare=()=>{}",
  "community.js": "export const submitCommunityHint=async()=>({ok:true})", "measurementNav2029.js": "export const galleryOpen=()=>{}",
  "ShareActions.jsx": "import React from 'react';export const SquareSharePreview=()=>null;export default ()=>React.createElement('button',{type:'button'},'שיתוף')" };
const ENTRY = `
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import RoyalSheet2029 from "./src/components/experience2029/RoyalSheet2029.jsx";
import Lightbox from "./src/components/Lightbox.jsx";
import ReportHint from "./src/components/ReportHint.jsx";
import CurationMark2029 from "./src/components/experience2029/CurationMark2029.jsx";
import FindingShareSheet2029 from "./src/components/experience2029/FindingShareSheet2029.jsx";
function App() {
  const [open, setOpen] = useState(""), [tick, setTick] = useState(0), [inner, setInner] = useState(false), share = useRef(null);
  useEffect(() => { const timer = setInterval(() => setTick(n => n + 1), 60); return () => clearInterval(timer); }, []);
  return <main style={{ minHeight: 3000 }} data-tick={tick}>
    <button id="sheet" onClick={() => setOpen("sheet")}>sheet</button>
    <button id="lightbox" onClick={() => setOpen("lightbox")}>lightbox</button>
    <button id="share" ref={share} onClick={() => setOpen("share")}>share</button>
    <span id="hint"><ReportHint /></span>
    <span id="mark"><CurationMark2029 item={{ kind: "gold_core", label: "לדוגמה", reason: "לדוגמה" }} catalog={{}} /></span>
    {open === "sheet" ? <RoyalSheet2029 titleId="t" onClose={() => setOpen("")}><h3 id="t">חלונית</h3><button>א</button><input aria-label="שדה" />
      <button id="inner" onClick={() => setInner(true)}>עוד</button></RoyalSheet2029> : null}
    {inner ? <RoyalSheet2029 titleId="t2" data-sheet="inner" onClose={() => setInner(false)}><h3 id="t2">פנימית</h3><button>ב</button></RoyalSheet2029> : null}
    {open === "lightbox" ? <Lightbox images={[{ name: "ראשונה" }, { name: "שנייה" }]} onClose={() => setOpen("")} /> : null}
    {open === "share" ? <FindingShareSheet2029 kind="calc" url="https://sod1820.co.il/" expression="אור" value={207} method="רגיל" buttonRef={share} onClose={() => setOpen("")} /> : null}
  </main>;
}
createRoot(document.getElementById("app")).render(<MemoryRouter><App /></MemoryRouter>);`;

let browser, script, style;
before(async () => {
  const out = await build({ stdin: { contents: ENTRY, resolveDir: root, loader: "jsx" }, bundle: true, write: false, outdir: "/", format: "iife", jsx: "automatic", logLevel: "error",
    define: { "import.meta.env": "{}", "process.env.NODE_ENV": '"production"' }, loader: { ".woff2": "empty", ".webp": "empty", ".png": "empty", ".svg": "empty" }, external: ["/fonts/*", "/royal/*"],
    plugins: [{ name: "stand-ins", setup(at) { at.onLoad({ filter: /[\\/]src[\\/].*\.jsx?$/ }, ({ path }) => { const name = path.split(/[\\/]/).at(-1); return STUBS[name] ? { contents: STUBS[name], loader: "jsx", resolveDir: root } : null; }); } }] });
  script = out.outputFiles.find(file => file.path.endsWith(".js")).text; style = out.outputFiles.find(file => file.path.endsWith(".css"))?.text || "";
  let playwright; try { playwright = await import("playwright"); } catch { playwright = createRequire("/")("playwright"); }
  browser = await (playwright.chromium || playwright.default.chromium).launch({ ...LOCAL_ONLY, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
});
after(() => browser?.close());

async function page(width) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, locale: "he-IL" }), at = await context.newPage(), errors = [];
  at.on("pageerror", error => errors.push(error.message));
  await at.setContent('<html lang="he" dir="rtl"><body><div class="sod29-root"><div id="app"></div></div></body></html>');
  await at.addStyleTag({ content: style }); await at.addScriptTag({ content: script }); await at.waitForSelector("#sheet");
  return { at, errors, close: () => context.close() };
}
const inside = at => at.evaluate(() => document.querySelector('[aria-modal="true"]')?.contains(document.activeElement) === true);
const held = at => at.evaluate(() => getComputedStyle(document.documentElement).overflow === "hidden");
const count = at => at.locator('[aria-modal="true"]').count();

for (const width of [390, 1440]) test(`every dialog behaves the same way at ${width}px`, async () => {
  const { at, errors, close } = await page(width);
  for (const opener of ["#sheet", "#lightbox", "#share", "#hint button", "#mark button"]) {
    await at.locator(opener).focus(); await at.keyboard.press("Enter"); await at.waitForSelector('[aria-modal="true"]');
    const name = await at.locator('[aria-modal="true"]').evaluate(it => it.getAttribute("aria-label") || document.getElementById(it.getAttribute("aria-labelledby"))?.textContent);
    assert.ok(name, `${opener}: the dialog has a name`);
    assert.ok(await inside(at), `${opener}: the focus moves in`); assert.ok(await held(at), `${opener}: the page behind is held`);
    for (const key of ["Shift+Tab", ...Array(14).fill("Tab"), ...Array(4).fill("Shift+Tab")]) { await at.keyboard.press(key); assert.ok(await inside(at), `${opener}: ${key} stays inside`); }
    await at.keyboard.press("Escape"); await at.waitForFunction(() => !document.querySelector('[aria-modal="true"]'));
    assert.ok(await at.locator(opener).evaluate(it => it === document.activeElement), `${opener}: the focus returns to the opener`);
    assert.ok(!(await held(at)), `${opener}: the page scrolls again`);
  }
  assert.deepEqual(errors, []); await close();
});

test("a parent that draws again does not move the focus out of a field", async () => {
  const { at, close } = await page(390);
  await at.click("#sheet"); await at.getByLabel("שדה").focus();
  const from = Number(await at.locator("main").getAttribute("data-tick")); await at.waitForFunction(n => Number(document.querySelector("main").dataset.tick) > n + 5, from);
  await at.keyboard.type("אור"); assert.equal(await at.getByLabel("שדה").inputValue(), "אור"); await close();
});

test("with one dialog above another, Escape closes the upper one and returns into the lower one", async () => {
  const { at, close } = await page(1440);
  await at.click("#sheet"); await at.click("#inner"); assert.equal(await count(at), 2);
  await at.keyboard.press("Escape"); assert.equal(await count(at), 1);
  assert.ok(await at.locator("#inner").evaluate(it => it === document.activeElement)); assert.ok(await held(at));
  await at.keyboard.press("Escape"); assert.equal(await count(at), 0); assert.ok(!(await held(at))); await close();
});

test("a window above that has keys of its own is left alone", async () => {
  const { at, close } = await page(1440);
  await at.click("#sheet");
  await at.evaluate(() => { document.body.insertAdjacentHTML("beforeend", '<div role="dialog" aria-modal="true" id="other"><button>א</button><button>ב</button></div>'); document.querySelector("#other button").focus(); });
  await at.keyboard.press("Tab"); assert.equal(await at.evaluate(() => document.activeElement.textContent), "ב");
  await at.keyboard.press("Escape"); assert.equal(await at.locator(".r29-sheet").count(), 1); await close();
});

test("the arrows still turn the pictures", async () => {
  const { at, close } = await page(1440);
  await at.click("#lightbox"); await at.getByText("1 / 2").waitFor(); await at.keyboard.press("ArrowLeft"); await at.getByText("2 / 2").waitFor(); await close();
});
