// The rules a room's first frame really uses, taken from the built stylesheets in the order the application loads them.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import postcss from "postcss";
import { LATE } from "./room-opening-tree.mjs";

export const ROOM_ID = "sod29-room";
const cache = new Map();
const sheet = file => { if (!cache.has(file)) cache.set(file, postcss.parse(readFileSync(file, "utf8"))); return cache.get(file); };
// The order of the running application: what a chunk imports, then the chunk; the page, then what the page and its frame load while they are drawn. The royal
// shell comes first among those: the rest is drawn inside it. `loaded` holds the names of the modules the render really ran, so an unopened panel is not here.
const SHELL = "RoyalMotion2029";
const nameOf = (manifest, key) => manifest[key].name || key;
export function stylesheetsOf(manifest, page, loaded, read) {
  const seen = new Set(), files = [];
  const add = key => {
    if (seen.has(key) || !manifest[key]) return [];
    seen.add(key); const chunks = (manifest[key].imports || []).flatMap(add);
    for (const file of manifest[key].css || []) if (!files.includes(file)) files.push(file);
    return [...chunks, key];
  };
  const entry = add(Object.keys(manifest).find(key => manifest[key].isEntry)), linked = [...files];
  // A stylesheet that a module asks for by itself (the royal shell's) is named only inside its chunk.
  const alone = Object.keys(manifest).filter(key => /^src\/.*\.css$/.test(key) && loaded.has(key.split("/").pop().replace(/\.css$/, "")));
  const lazy = chunks => {
    for (const key of alone) { const file = manifest[key].file; if (!files.includes(file) && chunks.some(chunk => read(manifest[chunk].file).includes(file))) files.push(file); }
    const next = [...new Set(chunks.flatMap(key => manifest[key].dynamicImports || []))].filter(key => manifest[key] && !seen.has(key) && loaded.has(nameOf(manifest, key)));
    for (const key of next.sort((a, b) => (nameOf(manifest, b) === SHELL) - (nameOf(manifest, a) === SHELL))) lazy(add(key));
  };
  if (!manifest[page] || !loaded.has(page.split("/").pop().replace(/\.jsx$/, ""))) throw new Error(`room_opening_page:${page}`);
  lazy(add(page).filter(key => !entry.includes(key)));
  // `chunks`: every script of the room beyond the entry, as the application will ask for them one wave after another.
  return { linked, files: files.filter(file => !linked.includes(file)), chunks: [...seen].filter(key => !entry.includes(key)).map(key => manifest[key].file).filter(file => file.endsWith(".js")) };
}
const RUNTIME = /:(?:focus-visible|focus-within|focus|visited|checked|disabled|placeholder-shown|open|target)(?![\w-])/g;
export function roomCriticalCss({ manifest, output, page, views, loaded, JSDOM }) {
  const documents = views.map(([tree, preset]) => {
    const { document } = new JSDOM(`<!doctype html><html lang="he" dir="rtl" data-theme-2029="${preset}" data-experience-2029="royal" data-study="ink" data-home337="short" data-palace337="1"><body><div class="r29-site-backdrop" id="sod29-royal-backdrop"></div><div id="root"></div></body></html>`).window;
    document.getElementById("root").append(...[...tree.childNodes].map(node => document.importNode(node, true))); return document;
  });
  const seen = new Map(), undecided = new Set();   // what cannot be decided is kept: a few bytes, never a missing rule
  const used = selector => {
    if (seen.has(selector)) return seen.get(selector);
    let answer = false;
    if (!/:(?:hover|active)(?![\w-])/.test(selector)) {
      const plain = selector.replace(/::[\w-]+(?:\([^)]*\))?/g, "").replace(/:(?:before|after)(?![\w-])/g, "").replace(RUNTIME, "").replace(/:(?:not|is|where)\(\s*(?:,\s*)*\)/g, "").replace(/\(\s*,\s*/g, "(").replace(/,\s*(?=[,)])/g, "").trim() || "*";
      try { answer = documents.some(document => document.querySelector(plain.replace(/([>+~\s])$/, "$1*"))); } catch { answer = true; undecided.add(selector); }
    }
    seen.set(selector, answer); return answer;
  };
  let css = "";
  const animations = new Set(), frames = [];
  const { linked, files, chunks } = stylesheetsOf(manifest, page, loaded, file => readFileSync(resolve(output, file), "utf8"));
  for (const file of [...linked, ...files]) {
    const tree = sheet(resolve(output, file)).clone();
    // The document links the entry's stylesheet itself; only what it says about #root must be said again under the room's name.
    if (linked.includes(file)) tree.walkRules(rule => { if (!rule.selector.includes("#root") && !/keyframes$/.test(rule.parent.name || "")) rule.remove(); });
    tree.walkComments(node => node.remove()); tree.walkAtRules("font-face", node => node.remove());
    tree.walkAtRules(/keyframes$/, node => { frames.push(node.clone()); node.remove(); });
    tree.walkRules(rule => { const kept = rule.selectors.filter(used); if (!kept.length) return rule.remove(); if (kept.length !== rule.selectors.length) rule.selectors = kept; });
    for (let turn = 0; turn < 4; turn++) tree.walkAtRules(node => { if (node.nodes && !node.nodes.length) node.remove(); });
    tree.walkDecls(/^animation(?:-name)?$/, node => { for (const word of node.value.split(/[\s,]+/)) animations.add(word); });
    css += tree.toString();
  }
  const kept = new Map(frames.filter(node => animations.has(node.params)).map(node => [node.params, node.toString()]));
  css += [...kept.values()].join("");
  // The room stands in an element of its own beside #root; the same strength, the other name.
  if (process.env.ROOM_DEBUG) console.log("undecided", undecided.size, [...undecided].slice(0, 40).join("\n  "));
  // A picture in a rule keeps its place in the cascade and is named by a value of its own, so that all of them can begin together, after the application's code.
  const pictures = [];
  css = css.replace(/url\((["']?)(\/[^"')]+\.(?:webp|png|jpe?g|avif))\1\)/g, (_, quote, address) => { let at = pictures.indexOf(address); if (at < 0) at = pictures.push(address) - 1; return `var(--ro-p${at},none)`; });
  return { css: css.replace(/#root(?![\w-])/g, `#${ROOM_ID}`) + `#${ROOM_ID} [${LATE}]{visibility:hidden!important}`, pictures, hints: [...files, ...chunks].map(file => `/${file}`) };
}
