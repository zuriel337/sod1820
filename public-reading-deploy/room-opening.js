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
// `dock`: the room brings its own row of tools above the bottom bar as soon as it is live; its height is kept from the first frame.
// `ground`: the element whose --royal-ground the room lays under the whole page.
export const ROOM_OPENINGS = Object.freeze([
  { name: "world", path: "/world", lock: "lock_world", page: "src/pages/World2029Page.jsx", placed: ".tree-heart" },
  { name: "heichal", path: "/heichal", lock: "lock_heichal", page: "src/pages/Heichal2029Page.jsx", ground: "#hall21" },
  { name: "books", path: "/books", lock: "lock_books", page: "src/pages/RoyalBooks2029Page.jsx" },
  { name: "codes", path: "/codes", page: "src/pages/PublicLibraryContinuity2029Page.jsx" },
  { name: "code", path: "/code", lock: "lock_els", page: "src/pages/Els2029Page.jsx", dock: true },
  { name: "chat", path: "/community/chat", page: "src/pages/CommunityChatTransition2029Page.jsx" },
  { name: "start", path: "/start", page: "src/pages/Start2029Page.jsx" },
  { name: "stats", path: "/stats", page: "src/pages/Stats2029Page.jsx" },
  { name: "map", path: "/map", page: "src/pages/PublicServices2029Page.jsx" },
  { name: "posts", path: "/post", page: "src/pages/Posts2029Page.jsx" },
  { name: "gallery", path: "/gallery", lock: "lock_world", page: "src/pages/Gallery2029Page.jsx" },
  { name: "gematria", path: "/gematria", page: "src/pages/CalculatorPro2029Page.jsx" },
  { name: "number", path: "/number", page: "src/pages/PublicServices2029Page.jsx" },
  { name: "community", path: "/community", page: "src/pages/Community2029Page.jsx" },
  { name: "calculator", path: "/community/calculator", page: "src/pages/CommunityCalculator2029Page.jsx" },
  { name: "researchers", path: "/community/researchers", page: "src/pages/PublicContinuity2029Page.jsx" },
  { name: "or-geula", path: "/or-geula", page: "src/pages/PublicContinuity2029Page.jsx" },
  { name: "contact", path: "/contact", page: "src/pages/PublicContinuity2029Page.jsx" },
  { name: "broadcasts", path: "/broadcasts", page: "src/pages/PublicHistory2029Page.jsx" },
  { name: "timeline", path: "/timeline", page: "src/pages/PublicHistory2029Page.jsx" },
  { name: "archive", path: "/archive", page: "src/pages/PublicArchive2029Page.jsx" },
  { name: "reality", path: "/reality", lock: "lock_reality", page: "src/pages/RealityPublicReading2029Page.jsx" },
  { name: "findings", path: "/findings", page: "src/pages/PublishedFindings2029Page.jsx" },
].map(Object.freeze));

// Runs once, while the document is parsed, before #root exists on screen. Kept as a real function so it is tested as it is written.
export function roomOpeningScript2029(d, w) {
  var t = d.getElementById("sod29-room-source"), h = d.documentElement, body = d.body, host = d.createElement("div"), pressed = null, typed = null, tries = 0;
  // The name the bar gives this address, for the frame: from the first frame on the bar says one name.
  if (t) { w.__sodPlace = {}; w.__sodPlace[w.location.pathname] = t.getAttribute("data-place"); }
  if (!t || !t.content || !w.MutationObserver || !host.attachShadow) return;
  var theme = h.getAttribute("data-theme-2029") || "dark", at = w.matchMedia("(min-width:981px)").matches ? "wide" : "narrow";   // asked of the media, not of the window's measure: that would lay the unfinished page out before it is drawn
  // The room stands apart from the page: nothing that arrives around it computes it again or changes it. Its rules speak of the page's two elements by these.
  function like(name, of, inner) { var e = d.createElement(name); [].forEach.call(of.attributes, function (a) { if (a.name !== "style") e.setAttribute(a.name, a.value); }); e.appendChild(inner); return e; }
  [["data-experience-2029", "royal"], ["data-study", "ink"], ["data-home337", "short"], ["data-palace337", "1"], ["data-room-opening", ""]].forEach(function (a) { h.setAttribute(a[0], a[1]); });
  var room = d.createElement("div"), shadow = host.attachShadow({ mode: "open" });
  host.id = "sod29-room"; room.id = "root"; room.appendChild(t.content.cloneNode(true)); t.remove();
  room.querySelectorAll("[data-ro-at]").forEach(function (e) { if (e.getAttribute("data-ro-at") !== at) e.remove(); else e.removeAttribute("data-ro-at"); });
  room.querySelectorAll("[data-ro-by]").forEach(function (e) {
    JSON.parse(e.getAttribute("data-ro-by")).forEach(function (r) { if (r[0] === at || r[0] === theme) { if (r[2] === null) e.removeAttribute(r[1]); else e.setAttribute(r[1], r[2]); } });
    e.removeAttribute("data-ro-by");
  });
  var ground = room.querySelector("[data-ro-ground]"); if (ground) h.style.setProperty("--royal-ground", ground.style.getPropertyValue("--royal-ground"));
  shadow.appendChild(like("ro-html", h, like("ro-body", body, room))).classList.add("ro-root");
  body.appendChild(host);
  function show(of, mark) { ["srcset", "src"].forEach(function (name) { of.querySelectorAll("[data-ro-" + name + "]" + mark).forEach(function (e) { e.setAttribute(name, e.getAttribute("data-ro-" + name)); }); }); }
  show(room, "[data-ro-lead]");
  // The other pictures begin when the code of the room has arrived; a room whose code is already here does not wait.
  function pictures() {
    show(room, ":not([data-ro-lead])");
    var s = room.querySelector("[data-ro-pictures]"); if (s) s.removeAttribute("media");
  }
  function code() {
    var links = [].slice.call(d.querySelectorAll("link[rel=modulepreload]")), left = links.length;
    if (!host.isConnected) return;
    if (!left) return tries++ < 100 ? w.setTimeout(code, 50) : pictures();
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
  room.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("button,summary,[role=button]"); if (e.isTrusted && b && w.__sodMenu && b.matches(".sod29-logo-toggle,.sod29-mobile-menu-trigger")) return w.__sodMenu(); if (e.isTrusted && b) { if (pressed) pressed.removeAttribute("aria-busy"); pressed = b; b.setAttribute("aria-busy", "true"); } });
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
    var focus = shadow.activeElement, field = typed || (focus && focus.matches("input,textarea") ? focus : null), a = field && twin(field, live), p = pressed && twin(pressed, live);
    host.remove(); h.removeAttribute("data-room-opening");
    if (a) { a.focus({ preventScroll: true }); if (field.value) { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(a), "value").set.call(a, field.value); a.dispatchEvent(new w.Event("input", { bubbles: true })); } }
    // The frame closes what is open once, when it settles on its address: a press is handed over after that, or its answer would be closed at once.
    if (p) w.requestAnimationFrame(function () { w.requestAnimationFrame(function () { w.setTimeout(function () { if (!p.isConnected) p = twin(pressed, d.getElementById("root") || d); if (p) p.click(); }, 0); }); });
  });
  o.observe(body, { childList: true, subtree: true });
}
// While the room stands: it comes first, the document's words continue below it, and the drawn first frame gives its place to the real one.
const PLACE = "html[data-room-opening] body{display:flex;flex-direction:column}html[data-room-opening] body>*{flex:none;width:100%}html[data-room-opening] body>#sod29-room{order:-1;position:relative;min-height:100vh}"
  + "html[data-room-opening] body>.sod29-first-frame,html[data-room-opening] #root>.sod29-opening>.sod29-opening-bar{display:none}"
  // The document's menu (opening-menu.js) works from the first frame, and as long as the room stands: also while the frame behind it waits for its page. On a phone its button lies, without a mark of its own, on the room's mark; on a desktop the room's own button opens it.
  + "html[data-room-opening] body .sod29-opening-actions{display:flex;z-index:3000}html[data-room-opening] body .sod29-opening-actions details:not([open]) summary{background:none!important;box-shadow:none!important}"
  + "html[data-room-opening] body .sod29-opening-actions summary svg{opacity:0}@media(min-width:981px){html[data-room-opening] body .sod29-opening-actions summary{display:none!important}}";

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
// A press that waits for the application is seen: a quiet ring in the control's own colour, until its answer comes.
const WAITS = "[aria-busy=true]:is(button,summary,[role=button]){outline:2px solid;outline-offset:2px;animation:ro-waits 1.2s ease-in-out infinite alternate}@keyframes ro-waits{to{outline-color:transparent}}@media(prefers-reduced-motion:reduce){[aria-busy=true]{animation:none!important}}";
// The art of a room that weighs less than its own request does not wait for the code (ZURIEL 29.12.2026, speed of the phone): held back, the horizon of the Community, 4 KB, was the last
// thing of the first screen to appear, about four seconds after the words. It is asked for before the room itself. Each art has a phone's picture beside it, named -tall.
export const LIGHT_PICTURE_BYTES = 8192;
// The one picture that a room itself puts first (fetchpriority="high": the shelf of the Books Hall) stands in the first frame too, when each of its files is small: about a tenth of a second
// of the phone's line, and not a later start of the code that anyone would notice. A heavier one still waits. When the picture names a file for narrow screens, that file is the one a phone
// asks for, in each light, and the one that is weighed; the wide file goes to a computer.
export const LEAD_PICTURE_BYTES = 49152;
const ADDRESS = /\/[^"'&\s,;()]+\.(?:webp|png|jpe?g|avif)/g;
const leading = (html, weight) => html.replace(/<picture\b[^>]*>[\s\S]*?<\/picture>|<img\b[^>]*>/g, part => /<img\b[^>]*\sfetchpriority="high"/.test(part)
  && ((/<source\b[^>]*\smedia="\(max-width:[^>]*>/.exec(part)?.[0] || part).match(ADDRESS) || [Infinity]).every(address => weight(address) <= LEAD_PICTURE_BYTES) ? part.replace(/<(source|img)\b/g, "<$1 data-ro-lead") : part);
const TALL = /-tall(\.[a-z]+)$/;
const askFirst = (pictures, light) => light.map(address => {
  const media = TALL.test(address) ? ' media="(max-width:600px)"' : pictures.includes(address.replace(/(\.[a-z]+)$/, "-tall$1")) ? ' media="(min-width:601px)"' : "";
  return `<link rel="preload" as="image" href="${address}"${media} fetchpriority="high">`; }).join("");
// `place` is the name the bar gives this room (the space it stands in, from the map of the palace).
export function roomOpeningFragment({ css, html, pageCss = "", hints = [], pictures = [], weight = () => Infinity, place = "" }) {
  if (/<\/style/i.test(css + pageCss) || /<script|<template|<\/template/i.test(html)) throw new Error("room_opening_markup");
  // The room's own code and styles are fetched with its document, through the same hint loader as the Home's (route-preload.js).
  const ahead = hints.length ? `<script>window.__sodHints&&__sodHints(${hintList(hints)})</script>` : "";
  const light = pictures.filter(address => weight(address) <= LIGHT_PICTURE_BYTES), named = wanted => pictures.map((address, at) => wanted(address) ? `--ro-p${at}:url(${address})` : "").filter(Boolean).join(";");
  const now = named(address => light.includes(address)), rest = named(address => !light.includes(address));
  const later = `${now ? `<style>:host{${now}}</style>` : ""}${rest ? `<style media="not all" data-ro-pictures>:host{${rest}}</style>` : ""}`;
  return `${askFirst(pictures, light)}${ahead}<template id="sod29-room-source"${place ? ` data-place="${place.replace(/[&"<>]/g, "")}"` : ""}><style>${css}img:not([src]){visibility:hidden}${WAITS}</style>${later}${waitingPictures(leading(html, weight))}</template><style>${pageCss}${PLACE}</style><script>(${roomOpeningScript2029.toString().replace(/\s*\/\/[^\n]*\n/g, "\n").replace(/\n\s+/g, "\n")})(document,window)</script>`;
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
// The application's start (transport.js) waits for the end of the document, and the room makes the document longer. Here the same start begins as soon as it is
// read: it asks for its worker while the room is being read, and the application itself still opens only in a document that is whole.
const START = '<script type="module">(async function startPublicReading';
/** Request side. Only the room's own bare address: a query or another status opens something else, and gets the document as it is. */
export async function withRoomOpening2029(document, { path, status, search = "", open = false, read = readRoom } = {}) {
  const room = roomAt({ path, status, search }), place = '<div id="root">';
  if (!room || !document.includes(place)) return { html: document, state: "none" };
  const fragment = open ? await read(room.name) : null;
  return fragment ? { html: document.replace(START, START.replace(">", " async>")).replace(place, () => fragment + place), state: "served" } : { html: document, state: open ? "missing" : "closed" };
}
