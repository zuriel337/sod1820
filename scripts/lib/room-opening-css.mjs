// The rules a room's first frame really uses, taken from the built stylesheets in the order the application loads them.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import postcss from "postcss";
import { LATE } from "./room-opening-tree.mjs";

// The room of the first frame stands in a shadow root (room-opening.js): what the page and the application load around it cannot make the browser compute it
// again, and cannot change it. (In the page itself every arriving stylesheet and every small change computed the whole room again, some fifteen times on the
// calculator: 0.6 of a second of a slow phone, 26.12.2026.) Inside, <ro-html> and <ro-body> stand for the two elements of the page, with the same strength in a rule.
const inside = selector => selector.replace(/(^|[\s>+~(,])(html|body)(?![\w-])/g, "$1ro-$2").replace(/:root(?![\w-])/g, ".ro-root");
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
// A rule about the page itself stays with the page, where the room's content cannot be asked about: a `:has()` whose answer is the same in every view is
// answered here. `:is(*, …)` keeps the strength of the rule.
const closing = (text, from) => { let depth = 0; for (let at = from; at < text.length; at++) if (text[at] === "(") depth++; else if (text[at] === ")" && !--depth) return at; return -1; };
const LIGHTS = ["dark", "light", "parchment"].flatMap((one, at, all) => [`[data-theme-2029=${one}]`, all.filter(other => other !== one).map(other => `[data-theme-2029=${other}]`).join()]);
export function settleHas(selector, same) {
  for (let from = selector.indexOf(":has("); from >= 0; from = selector.indexOf(":has(", from + 1)) {
    const end = closing(selector, from + 4); if (end < 0) return selector;
    const asked = selector.slice(from + 5, end); if (/:(?:focus|hover|active|checked|disabled|open|target|placeholder|visited)|\[open/.test(asked)) continue;
    const no = selector.slice(0, from).endsWith(":not(") && selector[end + 1] === ")";
    const next = `${selector.slice(0, no ? from - 5 : from)}:is(*,${asked.replace(/(^|,)\s*[>+~]\s*/g, "$1")})${selector.slice(no ? end + 2 : end + 1)}`;
    // An answer that changes only with the reader's light is asked of the light. `:where()` adds no strength.
    const lights = ["", ...LIGHTS].map(light => light && `:where(${light})`).map(light => `${next.slice(0, no ? from - 5 : from)}${light}${next.slice(no ? from - 5 : from)}`);
    const found = lights.find(one => same(selector, one)); if (found) selector = found;
  }
  return selector;
}
// The strength of a selector: names, classes, tags.
export function strengthOf(selector) {
  const sum = [0, 0, 0], add = other => other.forEach((value, at) => { sum[at] += value; });
  const strongest = list => partsOf(list).map(strengthOf).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0] || [0, 0, 0];
  for (let at = 0; at < selector.length;) {
    const rest = selector.slice(at); let found;
    if ((found = /^\[[^\]"']*(?:"[^"]*"|'[^']*')?[^\]]*\]/.exec(rest)) || (found = /^\.(?:\\.|[\w-]|[^\x00-\x7f])+/.exec(rest))) add([0, 1, 0]);
    else if ((found = /^#(?:\\.|[\w-]|[^\x00-\x7f])+/.exec(rest))) add([1, 0, 0]);
    else if ((found = /^::[\w-]+|^:(?:before|after|first-line|first-letter)(?![\w-])/.exec(rest))) add([0, 0, 1]);
    else if ((found = /^:([\w-]+)\(/.exec(rest))) {
      const end = closing(selector, at + found[0].length - 1), given = selector.slice(at + found[0].length, end), of = / of (.+)$/.exec(given);
      if (/^(?:is|not|has)$/.test(found[1])) add(strongest(given)); else if (found[1] !== "where") { add([0, 1, 0]); if (of) add(strongest(of[1])); }
      at = end + 1; continue;
    } else if ((found = /^:[\w-]+/.exec(rest))) add([0, 1, 0]);
    else if ((found = /^[a-zA-Z][\w-]*/.exec(rest))) add([0, 0, 1]);
    at += found ? found[0].length : 1;
  }
  return sum;
}
const partsOf = list => { const parts = [""]; let depth = 0; for (const sign of list) { if ("([".includes(sign)) depth++; else if (")]".includes(sign)) depth--; if (sign === "," && !depth) parts.push(""); else parts[parts.length - 1] += sign; } return parts; };
// Much of what the application's stylesheets say is overruled by a later or stronger rule on every element of the room. A declaration that never wins, in any
// width or light, is not carried to the reader. Only a rule without a condition or a state may overrule, and only with a value every browser of the site reads.
const NEWER = /\d[dsl]v[a-z]+|light-dark\(|anchor|round\(|oklch|oklab|color\(|fill-available|stretch|image-set/;
export function dropOverruled(tree, matched, states = RUNTIME) {
  const views = [], rules = []; let order = 0;
  tree.walkRules(rule => {
    if (/keyframes$/.test(rule.parent.name || "")) return;
    const steady = rule.parent.type === "root", at = order++;
    rules.push({ rule, at, reach: rule.selectors.map(selector => ({ strength: strengthOf(selector), steady: steady && !new RegExp(states.source).test(selector), part: /::?(before|after|marker|placeholder|backdrop|selection|[\w-]*-[\w-]+)(?:\([^)]*\))?$/.exec(selector)?.[1] || "", found: matched(selector) })) });
  });
  const over = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
  const rank = (node, strength, at) => [node.important ? 1 : 0, ...strength, at];
  for (const { rule, at, reach } of rules) rule.each(node => {
    if (node.type !== "decl" || NEWER.test(node.value)) return;
    for (const { strength, steady, part, found } of reach) if (steady && found) found.forEach((nodes, view) => { for (const element of nodes) {
      const best = (views[view] ||= new Map()), key = `${part}|${node.prop}`, own = best.get(element) || best.set(element, new Map()).get(element), mine = rank(node, strength, at);
      if (!own.has(key) || over(mine, own.get(key))) own.set(key, mine);
    } });
  });
  let gone = 0;
  for (const { rule, at, reach } of rules) {
    rule.each(node => {
      if (node.type !== "decl") return;
      const alive = reach.some(({ strength, part, found }) => !found || !found.some(nodes => nodes.length) || found.some((nodes, view) => nodes.some(element => { const best = views[view]?.get(element)?.get(`${part}|${node.prop}`); return !best || !over(best, rank(node, strength, at)); })));
      if (!alive) { node.remove(); gone++; }
    });
    if (!rule.nodes.length) rule.remove();
  }
  return gone;
}
// A value that nothing in the room asks for (a palette of another room, a drawing of another gate) is not carried either.
export function dropUnasked(trees, html) {
  for (let turn = 0; turn < 8; turn++) {
    const asked = new Set([html, ...trees.map(String)].flatMap(text => [...text.matchAll(/(?:var|style)\(\s*(--[\w-]+)/g)].map(([, name]) => name))); let gone = 0;
    for (const tree of trees) tree.walkDecls(/^--/, node => { if (asked.has(node.prop) || node.prop.startsWith("--ro-")) return; const rule = node.parent; node.remove(); gone++; if (!rule.nodes.length) rule.remove(); });
    if (!gone) return;
  }
}
// Most rules belong to other rooms: a selector that needs a class, an id or an attribute (or its exact value) that no element of the document has matches nothing, and is answered without
// asking the document (six seconds of eight for every room, 27.12.2026). What stands inside :not(), :is(), :where() and :has() is not needed, so it is not read.
export function needsOf(selector) {
  let plain = selector.replace(/\\./g, "?");
  for (let from; (from = plain.search(/:[\w-]+\(/)) >= 0;) { const open = plain.indexOf("(", from), end = closing(plain, open); if (end < 0) return []; plain = plain.slice(0, from) + plain.slice(end + 1); }
  if (/[?,]/.test(plain)) return [];
  const names = [...plain.matchAll(/\[\s*([\w-]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([\w-]+))\s*(?:i\s*)?\])?/g)].map(([, name, ...said]) => { const value = said.find(one => one !== undefined); return `[${name}${value === undefined ? "" : `=${value}`}`.toLowerCase(); });
  return [...names, ...[...plain.replace(/\[[^\]]*\]/g, "").matchAll(/([.#])((?:[\w-]|[^\x00-\x7f])+)/g)].map(([, sign, name]) => sign + name)];
}
function askable(document) {
  const has = new Set(), answers = new Map();
  for (const node of document.querySelectorAll("*")) { for (const name of node.classList) has.add(`.${name}`); if (node.id) has.add(`#${node.id}`); for (const { name, value } of node.attributes) has.add(`[${name.toLowerCase()}`).add(`[${name}=${value}`.toLowerCase()); }
  return selector => { if (!answers.has(selector)) answers.set(selector, needsOf(selector).every(name => has.has(name)) ? [...document.querySelectorAll(selector)] : []); return answers.get(selector); };
}
const RUNTIME = /:(?:focus-visible|focus-within|focus|visited|checked|disabled|placeholder-shown|open|target)(?![\w-])/g;
// The menu is used while it waits, so it also answers a hand that passes over it or presses it.
const TOUCHED = /:(?:focus-visible|focus-within|focus|visited|checked|disabled|placeholder-shown|open|target|hover|active)(?![\w-])/g;
const small = text => text.replace(/\s*\n\s*/g, "");
export function roomCriticalCss({ manifest, output, page, views, loaded, JSDOM, template = "", touched = false }) {
  const states = touched ? TOUCHED : RUNTIME;
  const documents = views.map(([tree, preset]) => {
    const { document } = new JSDOM(`<!doctype html><html lang="he" dir="rtl" data-theme-2029="${preset}" data-experience-2029="royal" data-study="ink" data-home337="short" data-palace337="1"><body><div class="r29-site-backdrop" id="sod29-royal-backdrop"></div><div id="root"></div></body></html>`).window;
    document.getElementById("root").append(...[...tree.childNodes].map(node => document.importNode(node, true))); return document;
  });
  const asks = documents.map(askable);
  const plainOf = selector => selector.replace(/::[\w-]+(?:\([^)]*\))?/g, "").replace(/:(?:before|after)(?![\w-])/g, "").replace(states, "").replace(/:(?:not|is|where)\(\s*(?:,\s*)*\)/g, "").replace(/\(\s*,\s*/g, "(").replace(/,\s*(?=[,)])/g, "").trim().replace(/([>+~\s])$/, "$1*") || "*";
  const found = new Map(), matched = selector => {
    if (!found.has(selector)) { let answer = null; try { answer = asks.map(ask => ask(plainOf(selector)).filter(node => node.closest("#root"))); } catch { /* undecided: kept, and overrules nothing */ } found.set(selector, answer); }
    return found.get(selector);
  };
  const seen = new Map(), undecided = new Set();   // what cannot be decided is kept: a few bytes, never a missing rule
  const used = selector => {
    if (seen.has(selector)) return seen.get(selector);
    const answer = { room: false, page: false };
    if (touched || !/:(?:hover|active)(?![\w-])/.test(selector)) {
      try { for (const ask of asks) for (const node of ask(plainOf(selector))) { answer[node.closest("#root") ? "room" : "page"] = true; if (answer.room && answer.page) break; } }
      catch { answer.room = answer.page = true; undecided.add(selector); }
    }
    seen.set(selector, answer); return answer;
  };
  const same = (before, after) => { try { return asks.every(ask => { const a = ask(plainOf(before)), b = ask(plainOf(after)); return a.length === b.length && a.every((node, at) => node === b[at]); }); } catch { return false; } };
  let css = "";
  const animations = new Set(), frames = [], unasked = new Set();
  const { linked, files, chunks } = stylesheetsOf(manifest, page, loaded, file => readFileSync(resolve(output, file), "utf8"));
  // The document's own styles first, in its own order: they are already on the page, and are said again only for the room.
  const own = [...new JSDOM(template).window.document.querySelectorAll("head style, head link[rel=stylesheet]")].map(node => node.localName === "style" ? postcss.parse(node.textContent) : linked.includes(node.getAttribute("href")?.slice(1)) ? sheet(resolve(output, node.getAttribute("href").slice(1))) : null).filter(Boolean);
  const keep = (source, wanted, name) => {
    const tree = source.clone();
    tree.walkComments(node => node.remove()); tree.walkAtRules("font-face", node => node.remove());
    if (wanted === "room") tree.walkAtRules("property", node => node.remove());
    tree.walkAtRules(/keyframes$/, node => { if (wanted === "room") frames.push(node.clone()); node.remove(); });
    tree.walkRules(rule => { const kept = rule.selectors.filter(selector => used(selector)[wanted]).map(name); if (!kept.length) rule.remove(); else if (kept.join() !== rule.selectors.join()) rule.selectors = kept; });
    for (let turn = 0; turn < 4; turn++) tree.walkAtRules(node => { if (node.nodes && !node.nodes.length) node.remove(); });
    if (wanted === "room") tree.walkDecls(/^animation(?:-name)?$/, node => { for (const word of node.value.split(/[\s,]+/)) animations.add(word); });
    return tree;
  };
  const settled = selector => { const next = settleHas(selector, same); if (next.includes(":has(")) unasked.add(next); return next; };
  const said = postcss.root(), around = postcss.root(), asItIs = selector => selector;
  for (const tree of own) said.append(keep(tree, "room", asItIs).nodes);
  for (const file of files) { const tree = sheet(resolve(output, file)); said.append(keep(tree, "room", asItIs).nodes); around.append(keep(tree, "page", settled).nodes); }
  const gone = dropOverruled(said, matched, states);
  dropUnasked([said, around], documents.map(document => document.getElementById("root").innerHTML).join(""));
  for (const tree of [said, around]) for (let turn = 0; turn < 4; turn++) tree.walkAtRules(node => { if (node.nodes && !node.nodes.length) node.remove(); });
  said.walkRules(rule => { rule.selectors = rule.selectors.map(inside); });
  css = said.toString();
  if (process.env.ROOM_DEBUG) console.log("overruled", gone);
  const kept = new Map(frames.filter(node => animations.has(node.params)).map(node => [node.params, node.toString()]));
  css += [...kept.values()].join("");
  if (process.env.ROOM_DEBUG) console.log("undecided", undecided.size, [...undecided].slice(0, 40).join("\n  "), "\nunasked", unasked.size, [...unasked].join("\n  "));
  // A picture in a rule keeps its place in the cascade and is named by a value of its own, so that all of them can begin together, after the application's code.
  const pictures = [];
  css = css.replace(/url\((["']?)(\/[^"')]+\.(?:webp|png|jpe?g|avif))\1\)/g, (_, quote, address) => { let at = pictures.indexOf(address); if (at < 0) at = pictures.push(address) - 1; return `var(--ro-p${at},none)`; });
  return { css: `ro-html,ro-body{display:contents}${small(css)}[${LATE}]{visibility:hidden!important}`, pageCss: small(around.toString()), pictures, hints: [...files, ...chunks].map(file => `/${file}`) };
}
