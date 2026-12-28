#!/usr/bin/env node
// Royal opening shell contract: the static twin in 2029.html and the React fallback (Opening2029.jsx) are the same markup, share one stylesheet,
// copy the real System Frame's closed-bar dimensions and keep the document's native controls outside the app root.
// Run:  node --test scripts/test-2029-opening-shell.mjs   (needs `esbuild` and `react-dom` from node_modules; no browser, no network)
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { resolve2029Palette } from "../src/lib/paletteTokens2029.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const html = read("2029.html");
const css = read("src/components/experience2029/opening2029.css");
const frameCss = read("src/components/experience2029/systemFrame2029-topbar-crown.css");

// --- React twin, rendered to static markup ----------------------------------------------------------------------------------
async function renderReactTwin() {
  const dir = join(ROOT, "node_modules", ".cache", "opening-shell-test");
  mkdirSync(dir, { recursive: true });
  const outfile = join(dir, `opening-${process.pid}.mjs`);
  await build({
    stdin: { contents: `import React from "react"; import { renderToStaticMarkup } from "react-dom/server"; import Opening2029 from "./src/components/experience2029/Opening2029.jsx"; export default () => renderToStaticMarkup(React.createElement(Opening2029));`, resolveDir: ROOT, loader: "js" },
    bundle: true, format: "esm", platform: "node", outfile, loader: { ".css": "empty", ".jsx": "jsx" }, jsx: "transform", packages: "external", logLevel: "silent",
  });
  try { return (await import(pathToFileURL(outfile).href + "?t=" + Date.now())).default(); } finally { rmSync(outfile, { force: true }); }
}
// react-dom/server (19) prepends a `<link rel="preload" as="image">` hint for an <img>; the browser-side render emits none, so it is not part of the twin.
const normalize = markup => markup.replace(/<link rel="preload"[^>]*>/g, "").replace(/<!--.*?-->/g, "").replace(/\s*\/>/g, ">").replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();
function staticTwin() {
  const start = html.indexOf('<div id="root">');
  const end = html.indexOf('<div class="sod29-opening-actions"');
  assert.ok(start > 0 && end > start, "2029.html keeps its #root and the native controls after it");
  const block = html.slice(start + '<div id="root">'.length, end).trim().replace(/<\/div>$/, "").trim(); // drop the #root closing tag
  return block;
}
const closeEmpty = markup => markup.replace(/<(path|img)([^>]*)><\/\1>/g, "<$1$2>"); // `<path ...></path>` and `<img ...>` compare equal

test("static HTML twin and React fallback render the same markup", async () => {
  const react = normalize(closeEmpty(await renderReactTwin()));
  const stat = normalize(closeEmpty(staticTwin()));
  assert.equal(stat, react);
});

test("contract: class, aria-busy, status and crown link", () => {
  const stat = normalize(staticTwin());
  assert.match(stat, /^<div class="sod29-opening" dir="rtl" aria-busy="true">/);
  assert.match(stat, /<span class="sod29-opening-status" role="status">פותח את העמוד<\/span>/);
  assert.match(stat, /<a href="\/2029" class="sod29-opening-crown" aria-label="סוד 1820 כי לה׳ המלוכה · בית">/);
  assert.equal((stat.match(/<img /g) || []).length, 1, "the crown is the only image");
  assert.match(stat, /<img src="\/brand\/2029\/canonical-lockup-128\.webp" width="128" height="128" alt="">/);
});

test("no skeleton or spinner; the only motion is the delayed breathing line", () => {
  const stat = staticTwin();
  for (const retired of ["sod29-opening-header", "sod29-opening-identity", "sod29-opening-content", "sod29-opening-card", "sod29-opening-row"]) assert.equal(stat.includes(retired), false, retired);
  assert.doesNotMatch(stat.replace(/ aria-label="[^"]*"/g, ""), /סוד 1820|SOD1820/, "the opening paints no written name; the crown link only says it to a screen reader");
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(code, /transition\s*:|spinner|skeleton/i);
  // the only motion: the gold line + arc breathe (opacity) after a 1s delay, and never under reduced motion
  assert.deepEqual(code.match(/@keyframes\s+[\w-]+/g), ["@keyframes o-breathe"]);
  assert.match(code, /\.sod29-opening-bar::after,\.sod29-opening-dip \.line\{animation:o-breathe 2\.4s ease-in-out 1s infinite\}/);
  assert.match(code, /@keyframes o-breathe\{0%,100%\{opacity:1\}50%\{opacity:\.42\}\}/);
  assert.match(code, /prefers-reduced-motion:reduce\)\{\.sod29-opening-bar::after,\.sod29-opening-dip \.line\{animation:none\}/);
});

test("document actions use existing public navigation and catalogue search, with a focus-preserving handoff", () => {
  assert.doesNotMatch(staticTwin(), /opening-actions|opening-post-search/);
  assert.match(html, /<nav aria-label="ניווט בזמן פתיחת העמוד"><a href="\/2029">בית<\/a><a href="\/world">העולם<\/a><a href="\/2029\/posts">פוסטים<\/a>/);
  assert.match(html, /<form action="\/2029\/posts" role="search"[^>]*>[\s\S]*?type="search" name="q"/);
  assert.match(css, /\.sod29-opening-actions\{display:none;position:absolute/);
  assert.match(css, /body:has\(#root>\.sod29-opening\)>\.sod29-opening-actions,\.sod29-opening-actions:focus-within\{display:flex\}/);
});

test("React fallback keeps no theme hook or inline style: one stylesheet decides, so HTML and React cannot drift", () => {
  const jsx = read("src/components/experience2029/Opening2029.jsx");
  assert.doesNotMatch(jsx, /use2029Palette|style=\{/);
  assert.match(jsx, /import "\.\/opening2029\.css"/);
  assert.match(html, /<link rel="stylesheet" href="\/src\/components\/experience2029\/opening2029\.css" \/>/);
});

// --- dimensions are the System Frame's closed bar, per breakpoint -----------------------------------------------------------
const NAMES = [["bar", "bar-h", "bar"], ["crown", "crown-w", "crown"], ["top", "crown-top", "top"], ["slot", "crown-slot", "slot"], ["dipW", "dip-w", "dip-w"], ["dipH", "dip-h", "dip-h"]];
const readTokens = (block, prefix, short) => { const out = {}; for (const [key, frameName, openName] of NAMES) { const m = new RegExp(`${prefix}${short ? openName : frameName}:\\s*(\\d+)px`).exec(block); if (m) out[key] = Number(m[1]); } return out; };
const frameTokens = block => readTokens(block, "--s29-", false);
const openTokens = block => { const t = readTokens(block, "--o-", true); const r = /--o-reserve:\s*(\d+)px/.exec(block); if (r) t.reserve = Number(r[1]); return t; };
const grab = (source, re, what) => { const m = re.exec(source); assert.ok(m, what + " block found"); return m[1]; };
test("dimensions equal the real frame's tokens at desktop, <=980px and <=340px", () => {
  const frameSel = String.raw`\.sod29-root\.closed-shell\.native-frame\[data-frame-theme-preset\] \{([^}]*)\}`;
  const fD = frameTokens(grab(frameCss, new RegExp(frameSel), "frame desktop"));
  const f980 = frameTokens(grab(frameCss, new RegExp(String.raw`@media \(max-width: 980px\) \{\s*` + frameSel), "frame <=980"));
  const f340 = frameTokens(grab(frameCss, new RegExp(String.raw`@media \(max-width: 340px\) \{\s*` + frameSel), "frame <=340"));
  const oD = openTokens(grab(css, /\.sod29-opening\{([^}]*)\}/, "opening desktop"));
  const o980 = openTokens(grab(css, /@media\(max-width:980px\)\{\.sod29-opening\{([^}]*)\}\}/, "opening <=980"));
  const o340 = openTokens(grab(css, /@media\(max-width:340px\)\{\.sod29-opening\{([^}]*)\}\}/, "opening <=340"));
  const { reserve: reserveD, ...oDims } = oD;
  assert.deepEqual(oDims, fD, "desktop tokens");
  assert.equal(reserveD, fD.dipH + 6, "desktop: bar reserve = arc depth + 6");
  // narrower blocks override only what the frame overrides; everything else is inherited from the desktop block, exactly as in the frame
  const fm980 = { ...fD, ...f980 }, fm340 = { ...fm980, ...f340 };
  const strip = ({ reserve, ...dims }) => dims;
  assert.deepEqual(strip({ ...oDims, ...strip(o980) }), fm980, "<=980px tokens");
  assert.equal(o980.reserve, fm980.dipH + 4, "<=980px: bar reserve = arc depth + 4");
  assert.deepEqual(strip({ ...oDims, ...strip(o980), ...strip(o340) }), fm340, "<=340px tokens");
  assert.equal(o340.reserve, fm340.dipH + 4, "<=340px: bar reserve = arc depth + 4");
});

test("colours are the frame's: page, glass, gold, same arc and line geometry", () => {
  assert.match(css, /background-color:#050B1D/);                                   // --s29-page (dark)
  const rgb = resolve2029Palette("dark").frame.slice(1).match(/../g).map(hex => parseInt(hex, 16));
  assert.ok(css.includes(`--o-glass:rgb(${rgb.join(" ")} / .72)`), "the opening uses the selected night frame glass");
  assert.match(css, /--o-gold:#F9BA3F/);                                           // --s29-brand-gold
  assert.match(frameCss, /--s29-glass: color-mix\(in srgb, var\(--s29-frame\) 72%, transparent\)/);
  assert.ok(read("src/components/experience2029/SystemFrame2029.jsx").includes('d="M0 0C44 0 70 62 160 62S276 0 320 0"'), "the frame's line path");
  assert.ok(frameCss.includes("M0%200H320C276%200%20250%2062%20160%2062S44%200%200%200Z"), "the frame's arc glass mask path");
  assert.ok(html.includes('d="M0 0C44 0 70 62 160 62S276 0 320 0"'), "the opening draws the same line path");
  assert.ok(html.includes('d="M0 0H320C276 0 250 62 160 62S44 0 0 0Z"'), "the opening fills the same arc shape as the frame's glass mask");
});
