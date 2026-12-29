#!/usr/bin/env node
// Build step of the public document: renders the real rooms from the application's own source and writes one inert first-frame file per room.
//   node scripts/render-room-openings.mjs <built output with .vite/manifest.json> <directory for the files, beside the finished 2029.html> [vite define values as JSON]
// It runs in its own process (it needs a window). No network: every read stays open, as it is in the first moment of the real page, and only the public
// area switches answer "open". Nothing is drawn here by hand: change a room and its first frame changes with it on the next build.
import { readFile, writeFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { existsSync, readFileSync, rmSync, statSync } from "node:fs";
import { basename, resolve, extname } from "node:path";
import { gzipSync } from "node:zlib";
import { availableParallelism, tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { LIGHT_PICTURE_BYTES, ROOM_OPENINGS, roomOpeningFragment } from "../public-reading-deploy/room-opening.js";
import { openingMenuFragment, openingMenuScript2029, withOpeningMenu2029 } from "../public-reading-deploy/opening-menu.js";
import { drawOpeningMenu, slimMenu } from "./lib/opening-menu-render.mjs";
import { cleanTree, hideUnsettled, joinTheme, joinWidths, LATE } from "./lib/room-opening-tree.mjs";
import { roomCriticalCss } from "./lib/room-opening-css.mjs";
import { roomStandards } from "./lib/room-standards.mjs";

process.env.NODE_ENV = "production";
const root = resolve(import.meta.dirname, ".."), [output, target, defines = "{}"] = process.argv.slice(2);
if (!output || !target) throw new Error("usage: render-room-openings.mjs <output> <target> [defines]");
const MENU = "menu", menuOnly = process.env.ROOM_ONLY === MENU;
// The rooms are drawn side by side, one share for each processor: one after another they made every build two and a half minutes longer (27.12.2026).
if (!process.env.ROOM_ONLY) {
  await rm(target, { recursive: true, force: true }); await mkdir(target, { recursive: true });
  const shares = Array.from({ length: Math.min(4, availableParallelism()) }, () => []); ROOM_OPENINGS.forEach(({ name }, at) => shares[at % shares.length].push(name));
  shares.push([MENU]);   // the menu has a process of its own: there, and only there, the application starts with its menu open
  const ended = await Promise.all(shares.map(names => new Promise((done, fail) => spawn(process.execPath, [import.meta.filename, output, target, defines], { cwd: root, stdio: "inherit", env: { ...process.env, ROOM_ONLY: names.join() } }).on("error", fail).on("exit", done))));
  if (ended.some(code => code !== 0)) throw new Error(`room_openings_failed:${ended}`);
  for (const { name } of ROOM_OPENINGS) if (!existsSync(resolve(target, `${name}.html`))) throw new Error(`room_opening_missing:${name}`);
  // Every document carries the menu, so it goes into the finished document itself and nothing is added to a request.
  const menu = resolve(target, `${MENU}.html`), page = resolve(target, "../2029.html");
  await writeFile(page, withOpeningMenu2029(await readFile(page, "utf8"), await readFile(menu, "utf8"))); await rm(menu);
  process.exit(0);
}
const require = createRequire(resolve(root, "package.json")), { JSDOM } = require("jsdom");
const manifest = JSON.parse(await readFile(resolve(output, ".vite/manifest.json"), "utf8")), template = await readFile(resolve(target, "../2029.html"), "utf8");

const page = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { url: "https://sod1820.co.il/", pretendToBeVisual: true }), view = page.window;
const reader = { width: 390, theme: "dark", moment: 0 };
const media = query => { let known = false, ok = true; for (const [, side, size] of query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)) { known = true; ok = ok && (side === "min" ? reader.width >= Number(size) : reader.width <= Number(size)); } return known && ok; };
view.matchMedia = query => ({ matches: media(query), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
class Observer { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
view.ResizeObserver = view.IntersectionObserver = Observer;
for (const name of ["document", "localStorage", "sessionStorage", "location", "history", "HTMLElement", "Element", "Node", "MutationObserver", "CustomEvent", "Event", "DOMParser", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "matchMedia", "SVGElement", "Image", "FileReader"])
  Object.defineProperty(globalThis, name, { value: typeof view[name] === "function" && !/^[A-Z]/.test(name) ? view[name].bind(view) : view[name], configurable: true, writable: true });
Object.assign(globalThis, { window: view, ResizeObserver: Observer, IntersectionObserver: Observer, PerformanceObserver: Observer });
Object.defineProperty(globalThis, "navigator", { value: view.navigator, configurable: true });
Object.defineProperty(view, "innerWidth", { get: () => reader.width, configurable: true });
const FLAGS = ["lock_books", "lock_els", "lock_heichal", "lock_world", "lock_number", "lock_number_reading", "lock_name_reading", "lock_reality"].map(key => ({ key, enabled: false }));
globalThis.fetch = view.fetch = async url => String(url).includes("site_flags") ? new Response(JSON.stringify(FLAGS), { headers: { "content-type": "application/json" } }) : new Promise(() => {});
// Another moment is another day and another draw: whatever follows them is not the same in two renders.
const RealDate = Date, day = 86400000 * 41 + 7300000;
globalThis.Date = view.Date = class extends RealDate { constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + reader.moment * day); } static now() { return RealDate.now() + reader.moment * day; } };

// A server render reads a store's server value; the first frame needs what the reader's browser would read (the theme, the width).
const React = require("react"); React.useSyncExternalStore = (subscribe, read) => read();
// import.meta.env?.NAME is read from the environment, import.meta.env.NAME from the definitions: the room is rendered with the same values both ways.
const definitions = JSON.parse(defines);
for (const [name, value] of Object.entries(definitions)) { const key = /^import\.meta\.env\.(VITE_\w+)$/.exec(name)?.[1]; if (key) process.env[key] = JSON.parse(value); }
const { createServer } = await import("vite"), { prerender } = require("react-dom/static");
// The account answer of a visitor who is not signed in, instead of the moment before it: a room behind a public switch (the Hall) opens only after it.
const loaded = new Set();
const settledGuest = { name: "room-opening-settled-guest", enforce: "pre", transform(code, id) {
  loaded.add(basename(id.split("?")[0]).replace(/\.[a-z]+$/, ""));
  if (menuOnly && id.endsWith("/src/components/experience2029/SystemFrame2029.jsx")) {
    const closed = "const [navOpen, setNavOpen] = useState(false);", slim = 'return localStorage.getItem("sod-global-rail") !== "expanded";';
    if (!code.includes(closed) || !code.includes(slim)) throw new Error("opening_menu_state");
    return code.replace(closed, closed.replace("false", "true")).replace(slim, "return false;");
  }
  if (!id.endsWith("/src/lib/AuthContext.jsx")) return null;
  const line = "const [loading, setLoading] = useState(true);"; if (!code.includes(line)) throw new Error("room_opening_account_state");
  return code.replace(line, line.replace("true", "false"));
} };
// Each process keeps its own working files: side by side, two that prepared node_modules/.vite at the same moment stopped a build (27.12.2026).
const cacheDir = await mkdtemp(resolve(tmpdir(), "room-openings-")); process.on("exit", () => rmSync(cacheDir, { recursive: true, force: true }));
const server = await createServer({ root, cacheDir, plugins: [settledGuest], mode: "production", logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  define: { ...definitions, "import.meta.env.PROD": "true", "import.meta.env.DEV": "false" } });
// The draw is fixed only from here on: Vite names its temporary files by a random number, and processes that all drew the same one took each other's files.
let seed = 1; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const load = path => server.ssrLoadModule(path);
// Every room starts from an application that has opened no other room: `loaded` then names this room's own code, and a room does not ask for what an earlier one used.
let App, theme, placeName;
// Code that an earlier draw asked for can still be arriving; it must not be counted as the next room's.
async function quiet() { for (let size = -1; size !== loaded.size;) { size = loaded.size; await new Promise(next => setTimeout(next, 120)); } }
async function freshApplication() {
  await quiet();
  server.moduleGraph.invalidateAll(); loaded.clear();
  App = (await load("/src/App2029.jsx")).default; theme = await load("/src/lib/themePreset2029.js");
  const flags = Object.fromEntries(FLAGS.map(row => [row.key, row]));
  (await load("/src/lib/featureState.js")).learnSiteFlags(flags);
  const { buildKingdom, placeOf } = await load("/src/lib/palaceNav2029/palaceMap.js"), kingdom = buildKingdom({ flags });
  placeName = path => { const { node, path: way } = placeOf(kingdom, path); return !node || node.kind === "gate" ? "" : node.kind === "service" ? kingdom.gate.title : way[0].title; };
}

async function render(path, { width = 390, preset = "dark", moment = 0 } = {}) {
  Object.assign(reader, { width, moment }); seed = 7 + moment * 90001;
  page.reconfigure({ url: "https://sod1820.co.il" + encodeURI(path) }); theme.setThemePreset(preset);
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(new Error("late")), 6000), errors = [];
  try {
    const { prelude } = await prerender(React.createElement(App), { signal: stop.signal, progressiveChunkSize: 1e9, onError: error => errors.push(String(error?.message || error).slice(0, 160)) });
    const holder = view.document.createElement("div"); holder.innerHTML = await new Response(prelude).text();
    if (holder.querySelector('[hidden][id^="S:"]')) throw new Error(`room_opening_in_parts:${path}`);
    return { tree: cleanTree(holder), errors };
  } finally { clearTimeout(timer); }
}

// The server names an asset by its source path; the built page names it by its hashed file, or carries a small one inside itself.
const MIME = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".avif": "image/avif" };
function builtAddress(value) {
  return value.replace(/\/(?:src|public)\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g|svg|avif)/g, source => {
    const built = manifest[source.slice(1)]?.file; if (built) return "/" + built;
    const file = resolve(root, source.slice(1)); if (!existsSync(file)) throw new Error(`room_opening_asset:${source}`);
    return `data:${MIME[extname(source)]};base64,${readFileSync(file).toString("base64")}`;
  });
}

// The room is written in the letters the document already brings (Rubik's Hebrew file, with its digits and marks). Rubik's Latin file (35 KB) would come before the
// application's code for a word or two, so in the room those stand in the measured local fallback, and the live room brings the file.
const hebrewFace = (template.match(/@font-face\{[^}]*\}/g) || []).find(face => /font-family:"?Rubik"?;/.test(face) && face.includes("/fonts/Rubik-Hebrew-Common.woff2"));
if (!hebrewFace) throw new Error("room_opening_letters");
// A rule that names Rubik and then the device's own letters skips that fallback (every heading of the frame does); in the room it stands between the two.
const roomLetters = text => text.replace(/(?<!Sod )\bRubik\b(["']?)(?! Fallback)(?=\1\s*,\s*(?:sans-serif|Arial))/g, "Rubik Room$1,$1Sod Rubik Fallback").replace(/(?<!Sod )\bRubik\b(?! (?:Fallback|Room))/g, "Rubik Room");
const roomFace = hebrewFace.replace(/font-family:"?Rubik"?;/, 'font-family:"Rubik Room";');
// The fallback is sized for a line of text. The capitals of a name (ELS, SOD) came out up to 8% wider in it than in Rubik, so the name narrowed when the file arrived and what
// stands beside it moved. Each capital a room's name holds stands at its own width: the percentage Rubik takes of Arial Bold at the headings' weight, 620, measured 27.12.2026.
const CAPITALS = { A: 97.8, B: 96.4, C: 96.2, D: 98.5, E: 94.8, F: 100, G: 91.5, H: 102.3, I: 113, J: 119.2, K: 90, L: 96.6, M: 98.6, N: 98.9, O: 90.6, P: 100.3, Q: 90.6, R: 94.7, S: 98.1, T: 101.5, U: 99.7, V: 102.7, W: 87.3, X: 101.8, Y: 101.1, Z: 104.8 };
const capitalFaces = name => [...new Set(name.match(/[A-Z]/g) || [])].map(letter => { const size = CAPITALS[letter];
  return `@font-face{font-family:"Sod Rubik Fallback";src:local("Arial Bold"),local("Arial-BoldMT"),local("Liberation Sans Bold"),local("LiberationSans-Bold"),local("Arimo Bold"),local("Arimo-Bold");font-weight:550 649;unicode-range:U+${letter.charCodeAt(0).toString(16)};size-adjust:${size}%;ascent-override:${(9350 / size).toFixed(1)}%;descent-override:${(2500 / size).toFixed(1)}%;line-gap-override:0%}`; }).join("");

// The height the frame itself keeps under a room that has its own row of tools, read from the frame's rule.
const dockClearance = /\.has-tool-dock \{ --s29-island-clearance: (\d+px); \}/.exec(readFileSync(resolve(root, "src/components/experience2029/systemFrame2029-unified-bar.css"), "utf8"))?.[1];
if (!dockClearance) throw new Error("room_opening_dock_height");

await mkdir(target, { recursive: true });
const report = [];
// The first draw of a process also starts work that belongs to no room (a first visit's feed); it is thrown away, so every room is drawn in the same state.
await freshApplication(); await render("/contact");
if (menuOnly) {
  const { roomFor } = await load("/src/components/experience2029/RoyalMotion2029.jsx");
  const { html, views, rooms } = await drawOpeningMenu({ render, roomFor });
  await quiet();
  const { css, pictures } = roomCriticalCss({ manifest, output, page: "src/pages/PublicContinuity2029Page.jsx", views, loaded, JSDOM, template, touched: true });
  const script = (await require("esbuild").transform(`(${openingMenuScript2029})(document,window,${JSON.stringify(rooms)})`, { minify: true, target: "es2019" })).code.trim();
  const menu = openingMenuFragment({ css, html: builtAddress(slimMenu(html, css, JSDOM)), pictures, script });
  await writeFile(resolve(target, `${MENU}.html`), menu);
  console.log(`opening menu: ${gzipSync(menu).length} B gz (${css.length} B css, ${html.length} B markup)`);
}
for (const room of ROOM_OPENINGS.filter(({ name }) => process.env.ROOM_ONLY.split(",").includes(name))) {
  await freshApplication();
  const place = placeName(room.path); view.__sodPlace = { [room.path]: place };
  await render(room.path);   // the first render loads the room's code; module start-up must not take part in the comparison below
  const [first, again, wide, wideAgain, light, parchment] = [await render(room.path), await render(room.path, { moment: 1 }), await render(room.path, { width: 1440 }), await render(room.path, { width: 1440, moment: 1 }),
    await render(room.path, { preset: "light" }), await render(room.path, { preset: "parchment" })];
  const wideLight = await render(room.path, { width: 1440, preset: "light" }), wideParchment = await render(room.path, { width: 1440, preset: "parchment" });
  if (!first.tree.querySelector(".sod29-root")) throw new Error(`room_opening_without_frame:${room.path}:${first.errors[0] || ""}`);
  const missing = roomStandards(room.name, first.tree); if (missing.length) throw new Error(missing.join("\n"));
  if (room.dock) for (const { tree } of [first, again, wide, wideAgain, light, parchment, wideLight, wideParchment]) { const frame = tree.querySelector(".sod29-root"); frame.setAttribute("style", `${frame.getAttribute("style") || ""};--s29-island-clearance:${dockClearance}!important`.replace(/^;/, "")); }
  const views = [[first.tree, "dark"], [wide.tree, "dark"], [light.tree, "light"], [parchment.tree, "parchment"], [wideLight.tree, "light"], [wideParchment.tree, "parchment"]].map(([tree, preset]) => [tree.cloneNode(true), preset]);
  const late = hideUnsettled(first.tree, again.tree); hideUnsettled(wide.tree, wideAgain.tree);
  const broken = joinTheme(first.tree, light.tree, "light") + joinTheme(first.tree, parchment.tree, "parchment");
  if (broken) throw new Error(`room_opening_theme_structure:${room.path}:${broken}`);
  if (room.ground) for (const tree of [first.tree, wide.tree]) tree.querySelector(room.ground).setAttribute("data-ro-ground", "");
  if (room.placed) for (const tree of [first.tree, wide.tree]) for (const node of tree.querySelectorAll(room.placed)) node.setAttribute(LATE, "");
  joinWidths(first.tree, wide.tree);
  await quiet();
  const { css, pageCss, hints, pictures } = roomCriticalCss({ manifest, output, page: room.page, views, loaded, JSDOM, template });
  const slight = pictures.filter(address => { const file = resolve(output, address.slice(1)); return existsSync(file) && statSync(file).size <= LIGHT_PICTURE_BYTES; });
  const html = roomOpeningFragment({ place, light: slight, css: roomLetters(css), pageCss: roomFace + capitalFaces(first.tree.querySelector("h1")?.textContent || "") + pageCss, hints, pictures, html: roomLetters(builtAddress(first.tree.innerHTML)) });
  await writeFile(resolve(target, `${room.name}.html`), html);
  report.push({ path: room.path, bytes: Buffer.byteLength(html), gzip: gzipSync(html).length, css: css.length, late, heading: first.tree.querySelector("h1")?.textContent.trim().slice(0, 40) || null, lateNames: [...first.tree.querySelectorAll(`[${LATE}]`)].slice(0, 6).map(node => (node.getAttribute("class") || node.tagName).slice(0, 50)) });
}
await server.close();
for (const row of report) console.log(`room opening ${row.path}: ${row.gzip} B gz (${row.css} B css), ${row.late} late, ${row.heading}${process.env.ROOM_DEBUG ? " " + JSON.stringify(row.lateNames) : ""}`);
process.exit(0);
