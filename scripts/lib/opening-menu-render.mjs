// The application's own menu, opened at build time, as one inert tree for every document (public-reading-deploy/opening-menu.js). Tree work only.
// What the reader's address changes in the menu is small: the branch that stands open, the row that is marked, the tint and the height of the bar. The menu is
// therefore drawn at an address that belongs to no row, every branch is taken from the address where the menu itself opens it, and the document's script picks.
import { joinTheme, joinWidths } from "./room-opening-tree.mjs";

const NOWHERE = "/topic/x", PRESETS = ["dark", "light", "parchment"];
const MOVED = { els: "/code" };   // the row's address only sends the reader on; the branch opens where they arrive
// The frame with the open menu alone: on a phone the drawer and the shade behind it, on a desktop the open rail.
function menuOf(tree, wide) {
  const frame = tree.querySelector(".sod29-root"), kept = wide ? [".sod29-sidebar"] : [".sod29-mobile-drawer-backdrop", ".sod29-mobile-drawer"];
  if (!frame) throw new Error("opening_menu_without_frame");
  const own = [...frame.children].filter(node => kept.some(name => node.matches(name)));
  if (own.length !== kept.length || !frame.querySelector(".sod29-nav-link")) throw new Error(`opening_menu_missing:${kept}`);
  const holder = tree.ownerDocument.createElement("div"), root = frame.cloneNode(false); root.append(...own); holder.append(root); return holder;
}
const branchOf = (menu, name) => menu.querySelector(`.rs-node[data-room="${name}"]`);

export async function drawOpeningMenu({ render, roomFor }) {
  const at = async (path, options = {}) => {
    await render(path, options);   // the first draw loads the address's own code
    const { tree, errors } = await render(path, options);
    try { return menuOf(tree, options.width > 980); } catch (error) { throw new Error(`${error.message}:${path}:${errors[0] || ""}`); }
  };
  const drawn = {}, rooms = {}, views = Object.fromEntries(PRESETS.map(preset => [preset, []]));
  for (const width of [390, 1440]) for (const preset of PRESETS) { const menu = await at(NOWHERE, { width, preset }); drawn[`${width}${preset}`] = menu; views[preset].push(menu.cloneNode(true)); }
  const narrow = drawn["390dark"], wide = drawn["1440dark"];
  if (narrow.querySelector("[aria-current=page],.rs-children")) throw new Error("opening_menu_stands_somewhere");
  let broken = 0;
  for (const preset of ["light", "parchment"]) broken += joinTheme(narrow, drawn[`390${preset}`], preset) + joinTheme(wide, drawn[`1440${preset}`], preset);
  // The entrance has a taller bar and its own light: written on the frame alone.
  for (const [width, base] of [[390, narrow], [1440, wide]]) {
    const home = await at("/", { width }), own = base.firstElementChild, bare = own.cloneNode(false); views.dark.push(home.cloneNode(true));
    broken += joinTheme(bare, home.firstElementChild.cloneNode(false), "home");
    for (const { name, value } of [...bare.attributes]) own.setAttribute(name, value);
  }
  for (const width of [390, 1440]) for (const preset of ["light", "parchment"]) views[preset].push((await at("/", { width, preset })).cloneNode(true));
  if (broken) throw new Error(`opening_menu_structure:${broken}`);
  // Every branch, from the address where the menu opens it.
  for (const [width, base] of [[390, narrow], [1440, wide]]) for (const node of base.querySelectorAll(".rs-node")) {
    if (!node.querySelector(".rs-branch")) continue;
    const name = node.getAttribute("data-room"), way = MOVED[name] || node.querySelector("a.sod29-nav-link")?.getAttribute("href");
    const there = await at(way, { width }), children = branchOf(there, name)?.querySelector(".rs-children");
    if (!children || !children.querySelector("a,button") || /פותח/.test(children.textContent)) throw new Error(`opening_menu_branch:${name}:${way}`);
    views.dark.push(there.cloneNode(true));
    for (const marked of children.querySelectorAll("[aria-current]")) marked.removeAttribute("aria-current");
    const id = `sod29-opening-${name}`; children.id = id; children.setAttribute("hidden", ""); node.querySelector(".rs-branch").setAttribute("aria-controls", id); node.append(children);
  }
  // The first part of every address that has a row, by the menu's own rule.
  for (const part of ["", "world", "languages", "findings", "category", "code", "els", "codes", "post", "verified", "reality", "timeline", "community", "gematria", "number", "books", "beit-midrash", "heichal", encodeURIComponent("היכל")]) {
    const name = roomFor({ pathname: `/${part}`, search: "", hash: "" }); if (name) rooms[part] = name;
  }
  joinWidths(narrow, wide);
  return { html: narrow.innerHTML, rooms, views: PRESETS.map(preset => { const all = narrow.ownerDocument.createElement("div"); for (const menu of views[preset]) all.append(...menu.childNodes); return [tinted(all), preset]; }) };
}
// Every document carries the menu, so it carries only what the menu asks for: the frame's own values are some three times as many, once for every light.
export function slimMenu(html, css, JSDOM) {
  const { document } = new JSDOM(`<body>${html}`).window, unused = ["data-discover", "data-icon-shape", "data-icon-name"].filter(name => !css.includes(name));
  for (const node of document.body.querySelectorAll("*")) for (const name of unused) node.removeAttribute(name);
  const frame = document.querySelector(".sod29-root"), values = () => new Set([css, document.body.innerHTML].flatMap(text => [...text.matchAll(/var\(\s*(--[\w-]+)/g)].map(([, name]) => name)));
  for (let before = 0; before !== document.body.innerHTML.length;) {
    before = document.body.innerHTML.length; const asked = values(), only = style => style.split(/;(?![^(]*\))/).filter(one => !/^\s*--/.test(one) || asked.has(one.split(":")[0].trim())).join(";");
    frame.setAttribute("style", only(frame.getAttribute("style") || ""));
    if (frame.hasAttribute("data-ro-by")) frame.setAttribute("data-ro-by", JSON.stringify(JSON.parse(frame.getAttribute("data-ro-by")).map(row => row[1] === "style" ? [row[0], row[1], only(row[2])] : row)));
  }
  return document.body.innerHTML;
}
// Every place lays its own light tint on the menu by one attribute of the frame; the rules of all of them are kept.
const PLACES = ["home", "world", "heichal", "post", "topic", "number", "calculator", "books", "study", "els", "community", "posts", "journey", "timeline", "raziel"];
function tinted(all) {
  const first = all.firstElementChild;
  for (const place of PLACES) { const frame = first.cloneNode(true); frame.setAttribute("data-room", place); all.append(frame); }
  return all;
}
