// The first frame of a room is the room itself (foundation 27, ZURIEL 26.12.2026).
//
// Before: a direct visit showed the drawn first frame and the words of the document in a column of their own; seconds later the application replaced all of
// it with the room. Now the build renders the real rooms (scripts/render-room-openings.mjs) and the document of a room's address carries that render, so the
// application takes over the same picture where it stands. One table, one script, for every room.
//   - The words, the heading and the links of the document (first-words.js) are the same bytes for every reader and stay in the page. The render sits in an
//     inert <template>: a reader without scripts, and a search engine reading the document, get exactly the document they get today.
//   - No waiting screen and no invented progress. What is not known at build time keeps its place and is not shown.
//   - Links work at once. A press on a button, or words typed into a field, before the application is ready are handed to the same control of the live room.
import { readFile } from "node:fs/promises";
import { hintList } from "./route-preload.js";
import { FIRST_WORDS_DEADLINE_MS, HEADERS, SUPABASE_URL } from "./first-words.js";

// `lock`: the live switch of the room (src/lib/closedAreas2029.js). A room is drawn only when its switch was read and says open.
// `placed`: what a room puts in its place only once it has measured the screen. It keeps its element and is not shown before.
// `ground`: the element whose --royal-ground the room lays under the whole page.
export const ROOM_OPENINGS = Object.freeze([
  { name: "world", path: "/world", lock: "lock_world", page: "src/pages/World2029Page.jsx", placed: ".tree-heart" },
  { name: "heichal", path: "/heichal", lock: "lock_heichal", page: "src/pages/Heichal2029Page.jsx", ground: "#hall21" },
  { name: "books", path: "/books", lock: "lock_books", page: "src/pages/RoyalBooks2029Page.jsx" },
  { name: "codes", path: "/codes", page: "src/pages/PublicLibraryContinuity2029Page.jsx" },
  { name: "code", path: "/code", lock: "lock_els", page: "src/pages/Els2029Page.jsx" },
  { name: "chat", path: "/community/chat", page: "src/pages/CommunityChatTransition2029Page.jsx" },
  { name: "start", path: "/start", page: "src/pages/Start2029Page.jsx" },
  { name: "stats", path: "/stats", page: "src/pages/Stats2029Page.jsx" },
  { name: "map", path: "/map", page: "src/pages/PublicServices2029Page.jsx" },
].map(Object.freeze));

// Runs once, while the document is parsed, before #root exists on screen. Kept as a real function so it is tested as it is written.
export function roomOpeningScript2029(d, w) {
  var t = d.getElementById("sod29-room-source"), h = d.documentElement, body = d.body, room = d.createElement("div"), pressed = null, typed = null;
  if (!t || !t.content || !w.MutationObserver) return;
  var theme = h.getAttribute("data-theme-2029") || "dark", at = w.innerWidth > 980 ? "wide" : "narrow";
  room.id = "sod29-room"; room.appendChild(t.content.cloneNode(true)); t.remove();
  room.querySelectorAll("[data-ro-at]").forEach(function (e) { if (e.getAttribute("data-ro-at") !== at) e.remove(); else e.removeAttribute("data-ro-at"); });
  room.querySelectorAll("[data-ro-by]").forEach(function (e) {
    JSON.parse(e.getAttribute("data-ro-by")).forEach(function (r) { if (r[0] === at || r[0] === theme) { if (r[2] === null) e.removeAttribute(r[1]); else e.setAttribute(r[1], r[2]); } });
    e.removeAttribute("data-ro-by");
  });
  [["data-experience-2029", "royal"], ["data-study", "ink"], ["data-home337", "short"], ["data-palace337", "1"], ["data-room-opening", ""]].forEach(function (a) { h.setAttribute(a[0], a[1]); });
  var ground = room.querySelector("[data-ro-ground]"); if (ground) h.style.setProperty("--royal-ground", ground.style.getPropertyValue("--royal-ground"));
  body.appendChild(room);
  // Pictures begin when the code of the room has arrived; a room whose code is already here does not wait.
  function pictures() {
    room.querySelectorAll("[data-ro-srcset]").forEach(function (e) { e.setAttribute("srcset", e.getAttribute("data-ro-srcset")); });
    room.querySelectorAll("[data-ro-src]").forEach(function (e) { e.setAttribute("src", e.getAttribute("data-ro-src")); });
    var s = room.querySelector("[data-ro-pictures]"); if (s) s.removeAttribute("media");
  }
  function code() {
    var links = [].slice.call(d.querySelectorAll("link[rel=modulepreload]")), left = links.length;
    if (!left) return w.setTimeout(code, 50);
    function one() { if (--left === 0) pictures(); }
    links.forEach(function (l) { if (w.performance.getEntriesByName(l.href).some(function (e) { return e.responseEnd > 0; })) one(); else { l.addEventListener("load", one, { once: true }); l.addEventListener("error", one, { once: true }); } });
  }
  code();
  // The same control in the live room: by its own name, never by its place alone.
  function twin(e, live) {
    var names = ["data-action-id", "aria-label", "name", "placeholder", "href"], tag = e.tagName.toLowerCase();
    for (var i = 0; i < names.length; i++) { var v = e.getAttribute(names[i]); if (v) { var q = tag + "[" + names[i] + "=" + JSON.stringify(v) + "]", n = [].indexOf.call(room.querySelectorAll(q), e), f = live.querySelectorAll(q); if (f[n]) return f[n]; } }
    var s = (e.textContent || "").trim(); return s ? [].find.call(live.querySelectorAll(tag), function (x) { return x.textContent.trim() === s; }) : null;
  }
  room.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("button,summary,[role=button]"); if (e.isTrusted && b) { pressed = b; b.setAttribute("aria-busy", "true"); } });
  room.addEventListener("submit", function (e) { e.preventDefault(); });
  room.addEventListener("input", function (e) { typed = e.target; });
  // The drawn first frame colours the page by this mark; the room brings the page's own colours.
  function plain() { var s = d.querySelector("#root > .sod29-opening[data-at]"); if (s) s.removeAttribute("data-at"); }
  var o = new w.MutationObserver(function () {
    var root = d.getElementById("root"), live = root && root.querySelector(".sod29-root");
    plain();
    if (!live || root.querySelector("[data-first-words-slot]")) return;
    if (room.querySelector("h1") && !live.querySelector("h1")) return;
    o.disconnect();
    var focus = d.activeElement, field = typed || (room.contains(focus) && focus.matches("input,textarea") ? focus : null), a = field && twin(field, live), p = pressed && twin(pressed, live);
    room.remove(); h.removeAttribute("data-room-opening");
    if (a) { a.focus({ preventScroll: true }); if (field.value) { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(a), "value").set.call(a, field.value); a.dispatchEvent(new w.Event("input", { bubbles: true })); } }
    if (p) w.setTimeout(function () { p.click(); }, 0);
  });
  o.observe(body, { childList: true, subtree: true });
}
// While the room stands: it comes first, the document's words continue below it, and the drawn first frame gives its place to the real one.
const PLACE = "#sod29-room img:not([src]){visibility:hidden}html[data-room-opening] body{display:flex;flex-direction:column}html[data-room-opening] body>*{flex:none;width:100%}html[data-room-opening] body>#sod29-room{order:-1;position:relative;min-height:100vh}"
  + "html[data-room-opening] body>.sod29-first-frame,html[data-room-opening] #root>.sod29-opening>.sod29-opening-bar{display:none}"
  // On a phone the document's own menu goes on working from the first frame: it lies, without a mark of its own, on the room's mark.
  + "html[data-room-opening] body .sod29-opening-actions{z-index:3000}html[data-room-opening] body .sod29-opening-actions details:not([open]) summary{background:none!important;box-shadow:none!important}"
  + "html[data-room-opening] body .sod29-opening-actions summary svg{opacity:0}@media(min-width:981px){html[data-room-opening] body>.sod29-opening-actions{display:none!important}}";

// The application's code comes before pictures. The crown of the frame is there at once, in the small size that the drawn first frame already uses.
const CROWN = /(\/brand\/2029\/canonical-lockup-)384(\.webp)/;
export function waitingPictures(html) {
  return html.replace(/<img\b[^>]*>/g, tag => /\ssrc="(?:data:|[^"]*canonical-lockup-128)/.test(tag) ? tag
    : tag.replace(/\ssrcset="/g, ' data-ro-srcset="').replace(/\ssrc="([^"]*)"/, (_, address) => ` data-ro-src="${address}"${CROWN.test(address) ? ` src="${address.replace(CROWN, "$1128$2")}"` : ""}`)
      .replace(/&quot;src(set)?&quot;/g, "&quot;data-ro-src$1&quot;"))
    // The light that passes over the crown takes its shape from the same small picture.
    .replace(/(mask-image:url\([^)]*canonical-lockup-)384(\.webp)/g, "$1128$2")
    .replace(/<source\b[^>]*>/g, tag => tag.replace(/\ssrcset="/g, ' data-ro-srcset="').replace(/&quot;srcset&quot;/g, "&quot;data-ro-srcset&quot;"));
}
export function roomOpeningFragment({ css, html, hints = [], pictures = [] }) {
  if (/<\/style/i.test(css) || /<script|<template|<\/template/i.test(html)) throw new Error("room_opening_markup");
  // The room's own code and styles are fetched with its document, through the same hint loader as the Home's (route-preload.js).
  const ahead = hints.length ? `<script>window.__sodHints&&__sodHints(${hintList(hints)})</script>` : "";
  const later = pictures.length ? `<style media="not all" data-ro-pictures>#sod29-room{${pictures.map((address, at) => `--ro-p${at}:url(${address})`).join(";")}}</style>` : "";
  return `${ahead}<template id="sod29-room-source"><style>${css}</style>${later}${waitingPictures(html)}</template><style>${PLACE}</style><script>(${roomOpeningScript2029.toString().replace(/\s*\/\/[^\n]*\n/g, "\n").replace(/\n\s+/g, "\n")})(document,window)</script>`;
}

const kept = new Map();
const readRoom = name => { if (!kept.has(name)) kept.set(name, readFile(new URL(`./.generated/rooms/${name}.html`, import.meta.url), "utf8").catch(() => null)); return kept.get(name); };
const roomAt = ({ path, status = 200, search = "" }) => status === 200 && !search ? ROOM_OPENINGS.find(entry => entry.path === path) || null : null;

// The switches of the rooms, read beside the document's own reads and kept for a short while. No answer is not "open": the document then goes out as it is.
export const ROOM_LOCKS_FRESH_MS = 30_000;
const LOCKS = [...new Set(ROOM_OPENINGS.map(room => room.lock).filter(Boolean))];
export function roomLocksReader({ request = (...args) => fetch(...args), now = Date.now } = {}) {
  let last = null, at = 0, running = null;
  return () => {
    if (last && now() - at < ROOM_LOCKS_FRESH_MS) return Promise.resolve(last);
    return running ||= request(`${SUPABASE_URL}/rest/v1/site_flags?select=key,enabled&key=in.(${LOCKS.join(",")})`, { headers: HEADERS, signal: AbortSignal.timeout(FIRST_WORDS_DEADLINE_MS) })
      .then(answer => answer.ok ? answer.json() : null)
      .then(rows => { if (!Array.isArray(rows)) return null; last = Object.fromEntries(rows.map(row => [row.key, row.enabled])); at = now(); return last; })
      .catch(() => null).finally(() => { running = null; });
  };
}
const liveLocks = roomLocksReader();
/** Starts the read with the request. Resolves to true only for a room whose switch says open. */
export function roomIsOpen2029({ path, search = "", locks = liveLocks }) {
  const room = roomAt({ path, search });
  return !room ? Promise.resolve(false) : !room.lock ? Promise.resolve(true) : locks().then(flags => flags?.[room.lock] === false, () => false);
}
/** Request side. Only the room's own bare address: a query or another status opens something else, and gets the document as it is. */
export async function withRoomOpening2029(document, { path, status, search = "", open = false, read = readRoom } = {}) {
  const room = roomAt({ path, status, search }), place = '<div id="root">';
  if (!room || !document.includes(place)) return { html: document, state: "none" };
  const fragment = open ? await read(room.name) : null;
  return fragment ? { html: document.replace(place, () => fragment + place), state: "served" } : { html: document, state: open ? "missing" : "closed" };
}
