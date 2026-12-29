// One menu from the first frame (foundation 27, ZURIEL 28.12.2026: "תפריט אחד, אחיד במראה, בתוכן ובהתנהגות, מהפריים הראשון").
//
// Before: the document carried a second, hand-written menu (five links and a search field) that a reader met whenever they opened the menu before the
// application was ready. Now the build opens the application's own menu, renders it (scripts/render-room-openings.mjs) and every document carries that
// render behind the same button. Nothing here is written by hand: change the menu and its first frame changes with it on the next build.
//   - It is the last thing in the document, closed and not drawn, so it takes nothing from the first paint.
//   - Its links are ordinary links: they work at once, on a slow connection, and without scripts.
//   - A press that only the application can answer is seen (a quiet ring) and is handed to the same control of the live menu.
//   - A menu that is open when the application arrives stays open: the live menu opens under it with the same branch, scroll and focus, and takes its place.
export const OPENING_MENU_PLACE = "<!--sod29-opening-menu-->";

// Runs once, right after the menu in the document. Kept as a real function so it is tested as it is written. `rooms` is the menu's own table: the first
// part of an address to the row it belongs to (roomFor in RoyalMotion2029.jsx).
export function openingMenuScript2029(d, w, rooms) {
  var holder = d.querySelector(".sod29-opening-actions"), details = holder && holder.querySelector("details"), host = details && details.querySelector(".ff-menu");
  if (!host) return;
  var shadow = host.shadowRoot, source = host.querySelector("template");
  if (!shadow) { if (!source || !host.attachShadow) return; shadow = host.attachShadow({ mode: "open" }); shadow.appendChild(source.content); source.remove(); }
  var h = d.documentElement, wide = w.matchMedia("(min-width:981px)").matches, summary = details.querySelector("summary"), all = function (q, from) { return [].slice.call((from || shadow).querySelectorAll(q)); };
  var path = w.location.pathname, part = path.split("/")[1], home = path === "/" || path === "/2029", mine = [wide ? "wide" : "narrow", h.getAttribute("data-theme-2029") || "dark"].concat(home ? "home" : []);
  var place = shadow.querySelector("ro-html"), root = shadow.querySelector(".sod29-root"), pressed = null, focused = null, handing = false;
  [].forEach.call(h.attributes, function (a) { if (a.name !== "style" && a.name !== "class") place.setAttribute(a.name, a.value); });
  all("[data-ro-at]").forEach(function (e) { if (mine.indexOf(e.getAttribute("data-ro-at")) < 0) e.remove(); else e.removeAttribute("data-ro-at"); });
  all("[data-ro-by]").forEach(function (e) {
    JSON.parse(e.getAttribute("data-ro-by")).forEach(function (r) { if (mine.indexOf(r[0]) >= 0) { if (r[2] === null) e.removeAttribute(r[1]); else e.setAttribute(r[1], r[2]); } });
    e.removeAttribute("data-ro-by");
  });
  var gate = wide ? "rest" : "open";   // the frame turns down its light behind a phone's drawer; a desktop's rail leaves it as it is
  root.setAttribute("data-gate", gate);
  if (part === "number") root.setAttribute("data-room", "number");
  var menu = shadow.querySelector("aside");
  // Where the reader stands, by the same rules as the live menu.
  all("a[href]").forEach(function (a) {
    var to = a.getAttribute("href").split("?")[0].split("#")[0], own = a.classList.contains("sod29-nav-link"), here = decodeURI(path);
    if (own ? here === decodeURI(to) || (to !== "/" && here.indexOf(decodeURI(to) + "/") === 0) : (home && to === "/" && a.getAttribute("href") === "/") || a.getAttribute("href") === path) { a.setAttribute("aria-current", "page"); if (own) a.classList.add("active"); }
  });
  function branch(name) {
    all(".rs-node").forEach(function (n) { var b = n.querySelector(".rs-branch"), c = n.querySelector(".rs-children"); if (!b) return; var on = n.getAttribute("data-room") === name; b.setAttribute("aria-expanded", String(on)); if (c) c.hidden = !on; });
  }
  all(".rs-node").forEach(function (n) { if (n.getAttribute("data-room") === rooms[part]) n.setAttribute("data-current", "true"); });
  branch(rooms[part]);

  function roomFrame() { var r = d.getElementById("sod29-room"); return r && r.shadowRoot && r.shadowRoot.querySelector(".sod29-root"); }
  function shown() {
    // The bar's measure goes with the first frame; the button keeps its place until the live one stands there.
    if (details.open && !holder.hasAttribute("data-held")) { var stands = w.getComputedStyle(details); details.style.setProperty("top", stands.top, "important"); details.style.setProperty("right", stands.right, "important"); }
    var on = details.open, room = roomFrame(), mark = room && room.querySelector(wide ? ".sod29-logo-toggle" : ".sod29-mobile-menu-trigger");
    summary.setAttribute("aria-label", on ? "סגור ניווט" : "פתח ניווט");
    if (room) {
      if (on) { [].forEach.call(room.attributes, function (a) { if (a.name !== "class") root.setAttribute(a.name, a.value); }); root.setAttribute("data-gate", gate); }
      room.setAttribute("data-gate", on ? gate : "rest"); if (mark) {
        mark.setAttribute("aria-expanded", String(on));
        var turns = wide ? ["translateY(5px) rotate(45deg)", "", "translateY(-5px) rotate(-45deg)"] : ["rotate(45deg) translateY(7px)", "", "rotate(-45deg) translateY(-7px)"], from = wide ? ["10px 5px", "", "10px 15px"] : ["12px 12px", "", "12px 12px"];
        [].forEach.call(mark.querySelectorAll(wide ? ".sod29-gate-menu path" : ".gateMark path"), function (p, i) { p.style.transformOrigin = from[i]; p.style.transform = on ? turns[i] : ""; p.style.opacity = on && i === 1 ? 0 : ""; });
      }
    }
    if (on && !wide) { var first = menu.querySelector("[data-autofocus]"); if (first) first.focus({ preventScroll: true }); }
  }
  details.addEventListener("toggle", shown);
  function close() {
    var done = function () { details.open = false; if (!wide) summary.focus({ preventScroll: true }); };
    if (wide || !menu.animate || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    menu.animate([{ opacity: 1, transform: "translateX(0)" }, { opacity: 0, transform: "translateX(18px)" }], { duration: 165, easing: "ease-in" }).onfinish = done;
  }
  // The live frame's button, drawn in the room, opens this menu too.
  w.__sodMenu = function () { if (details.open) close(); else details.open = true; };
  shadow.addEventListener("mousedown", function (e) { if (e.target.classList.contains("sod29-mobile-drawer-backdrop")) { e.preventDefault(); close(); } });
  shadow.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.classList.contains("sod29-mobile-close")) return close();
    if (b.classList.contains("rs-branch")) return branch(b.getAttribute("aria-expanded") === "true" ? null : b.closest(".rs-node").getAttribute("data-room"));
    if (pressed) pressed.removeAttribute("aria-busy"); pressed = b; b.setAttribute("aria-busy", "true");
  });
  details.addEventListener("keydown", function (e) {
    if (!details.open || wide) return;
    if (e.key === "Escape") { e.preventDefault(); return close(); }
    if (e.key !== "Tab") return;
    var stops = all("a[href],button:not([disabled]),summary", menu).filter(function (n) { return n.getClientRects().length; }), at = stops.indexOf(shadow.activeElement), edge = e.shiftKey ? 0 : stops.length - 1;
    if (at < 0 || at === edge) { e.preventDefault(); stops[at < 0 || e.shiftKey === (at !== 0) ? 0 : e.shiftKey ? stops.length - 1 : 0].focus(); }
  });

  // The live menu takes the place of this one. The same control there: by its name, its address or its words.
  function twin(e, live) {
    var tag = e.tagName.toLowerCase(), name = e.getAttribute("aria-label"), to = e.getAttribute("href"), words = (e.textContent || "").trim();
    return all(tag, live).find(function (x) { return name ? x.getAttribute("aria-label") === name : to ? x.getAttribute("href") === to : x.textContent.trim() === words; });
  }
  function hand(tries) {
    var live = d.querySelector("#root .sod29-root"), gate = live && live.querySelector(wide ? ".sod29-logo-toggle" : ".sod29-mobile-menu-trigger"), other = live && live.querySelector(wide ? ".sod29-sidebar" : ".sod29-mobile-drawer");
    var again = function () { if (tries < 240) w.requestAnimationFrame(function () { hand(tries + 1); }); else end(); };
    function end() { h.removeAttribute("data-menu-handover"); holder.remove(); }
    if (!details.open) { if (gate && !wide && gate.getAttribute("aria-expanded") === "true") gate.click(); return end(); }
    if (!gate) return again();
    if (gate.getAttribute("aria-expanded") !== "true") { gate.click(); return again(); }
    if (!other || !other.querySelector(".sod29-nav-link")) return again();
    if (!wide && !other.contains(d.activeElement) && tries < 60) return again();   // the live menu first takes the focus to itself
    var open = all(".rs-node").find(function (n) { var b = n.querySelector(".rs-branch"); return b && b.getAttribute("aria-expanded") === "true"; }), name = open && open.getAttribute("data-room");
    var rows = all(".rs-node", other), now = rows.find(function (n) { var b = n.querySelector(".rs-branch"); return b && b.getAttribute("aria-expanded") === "true"; }), liveName = now && now.getAttribute("data-room");
    if ((name || null) !== (liveName || null)) { var turn = (open ? rows.find(function (n) { return n.getAttribute("data-room") === name; }) : now); turn = turn && turn.querySelector(".rs-branch"); if (turn && tries < 120) { turn.click(); return again(); } }
    if (open && tries < 120 && (!now || all("a[href]", now).length < all("a[href]", open).length)) return again();
    all("details[open]", menu).forEach(function (x) { var y = all("details", other).find(function (z) { return z.querySelector("summary").textContent === x.querySelector("summary").textContent; }); if (y) y.open = true; });
    if (other.getAnimations) other.getAnimations().forEach(function (a) { a.finish(); });
    other.scrollTop = menu.scrollTop;
    var same = focused && twin(focused, other), press = pressed && twin(pressed, other);
    end();
    if (same) same.focus({ preventScroll: true });
    if (press) press.click();
  }
  if (!w.MutationObserver) return;
  var watch = new w.MutationObserver(function () {
    if (handing || h.hasAttribute("data-room-opening") || d.querySelector("#root > .sod29-opening") || !d.querySelector("#root .sod29-root")) return;
    handing = true; watch.disconnect();
    if (!details.open) return holder.remove();   // closed: the live menu is there, so the first one leaves the document
    focused = shadow.activeElement;   // the live menu takes the focus when it opens
    holder.setAttribute("data-held", ""); h.setAttribute("data-menu-handover", "");
    // The frame closes what is open once, when it settles on its address; the live menu opens after that.
    w.requestAnimationFrame(function () { w.requestAnimationFrame(function () { w.setTimeout(function () { hand(0); }, 0); }); });
  });
  watch.observe(d.body, { childList: true, subtree: true });
  watch.observe(h, { attributes: true, attributeFilter: ["data-room-opening"] });
}

const WAITS = "[aria-busy=true]{outline:2px solid;outline-offset:2px;animation:ro-waits 1.2s ease-in-out infinite alternate}@keyframes ro-waits{to{outline-color:transparent}}@media(prefers-reduced-motion:reduce){[aria-busy=true]{animation:none!important}}";
// The frame around the menu is there only for its values: it draws nothing of its own.
const INSIDE = "ro-html,ro-body,.ro-page,.sod29-root{display:contents!important}.sod29-root:before,.sod29-root:after{content:none!important}[hidden]{display:none!important}@media(max-width:980px){[data-ro-at=wide]{display:none!important}}@media(min-width:981px){[data-ro-at=narrow]{display:none!important}}";
export function openingMenuFragment({ css, html, pictures = [], script }) {
  if (!script || /<\/style|<\/script/i.test(css + script) || /<script|<template|<\/template/i.test(html)) throw new Error("opening_menu_markup");
  const values = pictures.length ? `:host{${pictures.map((address, at) => `--ro-p${at}:url(${address})`).join(";")}}` : "";
  return `<div class="ff-menu"><template shadowrootmode="open"><style>${values}${css}${INSIDE}${WAITS}</style><ro-html class="ro-root" data-theme-2029="dark" data-experience-2029="royal"><ro-body><div id="root" class="ro-page">${html}</div></ro-body></ro-html></template></div>`
    + `</details></div><script>${script}</script>`;
}
/** Build time: the finished document receives the menu in the place its source keeps for it. */
export function withOpeningMenu2029(document, fragment) {
  const [before, after, more] = document.split(OPENING_MENU_PLACE), rest = after && /^\s*<\/details>\s*<\/div>/.exec(after);
  if (more !== undefined || !rest) throw new Error("opening_menu_place");
  return before + fragment + after.slice(rest[0].length);
}
