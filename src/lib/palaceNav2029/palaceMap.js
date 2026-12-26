// One map of the kingdom, derived from what the site already registers: the products (productRegistrations2029.js), the rooms and the families of the Hall
// (hallRegistrations2029.js, royal20/map.js), the books (bookRegistrations2029.js) and the addresses of the menu and the site map (publicMap2029.js).
// Names, addresses and open / closed are read there and are not written here. What this file adds is one thing only: in which space a place stands.
// The golden thread, its small menu, the name in the bar and the map of the palace are all readings of this one map. The menu of the site stays as it is.
import { ALL_PRODUCT_REGISTRATIONS } from "../../data/bookRegistrations2029.js";
import { wings } from "../../components/heichal/royal20/map.js";
import { enterHref, roomOpen, wingHref } from "../../components/heichal/royal20/destinations.js";
import { projectProducts } from "../productLifecycle2029.js";
import { publicMapGroups2029 } from "../publicMap2029.js";
import { postAddressSlug } from "../publicPostUrls.js";
import { siteLinkById } from "../../../supabase/functions/_shared/siteLinkRegistry.js";

const BASE = "/heichal";
// A short name, only where a narrow line needs one. The full name stays the registered one.
const SHORT = { calc: "מחשבונים", labs: "מעבדות", sources: "מקורות", trials: "ניסיוני", personal: "אישי", gatam: "גת״ם", math: "מתמטיקה", trials16: "16 השיטות", yetzirah: "גלגל השערים", gematria: "אותיות", calculator: "מחשבון", discovery: "גילוי", cross: "קשרים", methods: "גילוי", cipher: "צופן", tanakh: "תנ״ך", zvi: "מחקרי צבי", hall: "היכל המחקר", books: "ספרים", number: "מספרים", posts: "פוסטים", study: "בית המדרש", people: "קהילה", world: "העולם" };
// The place of what is not in the Hall. An address stands once.
const WORLD = [["map", "המפה החיה", "world", ["/world?view=connections", "/world?view=sources", "/world?view=explore"]], ["reality", "המציאות", "cosmos", ["/reality", "/world?view=reality-map", "/world?view=live"]], ["found", "הממצאים", "discovery", ["/findings", "/cross", "/languages"]]];
const POSTS = [["read", "קריאה", "posts", ["/post", "/post#posts-series-title", "/verified", "/category/מימד-חמש", "/category/סוד-החשמל", "/archive", "/timeline", "/gallery"]], ["watch", "צפייה", "video", ["/broadcasts", "/post?media=video&view=videos", "/post?media=video", "/melech-hamisparim/718", "/or-geula"]]];
const STUDY = ["/beit-midrash", "/category/הרצאות"], PEOPLE = ["/community/chat", "/community/researchers", "/community/comments", "/community/calculator"], CODES = ["/codes", "/codes/מחקר"];
// Registered as halls, and stand in the kingdom as a room of another space (the calculator, the cipher), or are not a place one enters by an address.
const NOT_A_SPACE = new Set(["product:gematria", "product:els", "product:raziel"]);
export const SERVICE = ["/map", "/stats", "/contact", "/updates", "/privacy"];

// The fourth step: what stands inside a room. The parts of the page of a number are here; the rooms with long lists (inside.js) are read only when they are needed.
const NUMBER_PARTS = [["rf-expressions", "גימטריות שוות"], ["number-verses", "פסוקים"], ["rf-biography", "ביוגרפיה מחקרית"], ["number-connections-live", "קשרים"], ["number-math", "מתמטיקה"]];
const partsOf = room => (room.number ? NUMBER_PARTS.map(([id, title]) => [id, title, `${room.href}#${id}`]) : []);

/** `extra` is one more registration, exactly as a new product adds one: it reaches every reading by itself. */
export function buildKingdom({ flags = null, preparation = null, extra = [], building = true, number = null, inside = null } = {}) {
  const products = new Map(projectProducts([...ALL_PRODUCT_REGISTRATIONS, ...extra], { flags, preparation }, siteLinkById).products.map(p => [p.id, p]));
  const labels = new Map(publicMapGroups2029(true).flatMap(g => g.links)), of = id => products.get(id), all = new Map();
  const state = open => (open ? "open" : "building");
  const page = (href, icon) => ({ id: href, title: labels.get(href), href, icon, state: "open" });
  const room = r => ({ id: r.id, title: r.title, short: SHORT[r.id === "trials" ? "trials16" : r.id], line: r.summary, href: enterHref(r, BASE), icon: r.icon, state: state(roomOpen(r.id, flags)), badge: r.badge, hall: true });
  const space = (id, product, icon, rest) => ({ id, short: SHORT[id], title: of(product)?.title, line: of(product)?.line, href: of(product)?.href, icon, state: state(of(product)?.reachable), ...rest });
  // The library and the book have a space of their own, so in the Hall they are a door to it and not a second place.
  const DOORS = { families: "books", ahavat: "/book/ahavat-torah" };
  const hall = wings.map(w => ({ id: w.id, title: w.title, short: SHORT[w.id], icon: w.icon, href: wingHref(w, BASE), state: "open", trial: w.trial, personal: w.personal,
    rooms: [...w.items.filter(r => !DOORS[r.id] && (building || roomOpen(r.id, flags))).map(room), ...(w.id === "labs" ? CODES.map(h => page(h, "cipher")) : [])],
    doors: w.items.filter(r => DOORS[r.id]).map(r => ({ to: DOORS[r.id], title: r.title })) }));
  const books = [...products.values()].filter(p => p.parent === "product:books" && p.id.startsWith("product:book:")), own = books.filter(p => p.open), rest = books.filter(p => !p.open);
  const spaces = [
    space("hall", "product:heichal", "heichal", { title: "היכל המחקר", main: true, families: hall }),
    space("books", "product:books", "books", { title: "היכל הספרים", families: [
      ...own.map(p => ({ id: p.id, title: p.title, icon: "study", href: p.href, state: "open", rooms: [{ id: p.href, title: "הספר, לפי פרשות", short: p.title, same: true, line: p.line, href: p.href, icon: "study", state: "open" }, { id: `${p.href}/museum`, title: "המוזיאון", href: `${p.href}/museum`, icon: "discovery", state: "open" }] })),
      { id: "shelf", title: "ספרי המקור", icon: "books", href: "/books", state: "open", rooms: rest.map(p => ({ id: p.href, title: p.title, line: p.line, href: p.href, icon: "books", state: "building" })) }] }),
    space("world", "product:world", "world", { families: WORLD.map(([id, title, icon, list]) => ({ id, title, icon, href: "/world", state: "open", rooms: list.map(h => page(h, icon)) })) }),
    // A number is a room of its own while it is open, and beside it stands the way to every other number.
    space("number", "product:number", "number", { families: [{ id: "numbers", title: of("product:number")?.title, icon: "number", href: "/number", state: "open", only: true, rooms: [...(number ? [{ id: "number:open", title: number, href: `/number/${number}`, icon: "number", state: "open", number: true }] : []), { id: "/number", title: "לבחור מספר", href: "/number", icon: "discovery", state: "open", same: true }] }] }),
    { id: "posts", short: SHORT.posts, title: "הפוסטים", href: "/post", icon: "posts", state: "open", families: POSTS.map(([id, title, icon, list]) => ({ id, title, icon, href: list[0], state: "open", rooms: list.map(h => page(h, icon)) })) },
    space("study", "product:beit-midrash", "study", { families: [{ only: true, id: "learn", title: "לימוד", icon: "study", href: "/beit-midrash", state: "open", rooms: STUDY.map(h => page(h, "study")) }] }),
    space("people", "product:community", "community", { families: [{ only: true, id: "talk", title: "הקהילה", icon: "community", href: "/community/chat", state: "open", rooms: PEOPLE.map(h => page(h, "community")) }] }),
  ];
  // A hall that was registered and has no ground of its own yet stands as a space of its own, by itself.
  const placed = new Set(spaces.map(s => s.href));
  for (const p of products.values()) if (p.tier === "hall" && !p.parent && !NOT_A_SPACE.has(p.id) && p.href?.startsWith("/") && !placed.has(p.href)) spaces.push(space(p.id, p.id, p.visual, { short: p.title.replace(/^היכל /, ""), families: [] }));
  // A new room names the family that holds it, and stands there.
  for (const x of extra.filter(x => x.product.family)) for (const f of spaces.flatMap(s => s.families)) if (f.id === x.product.family) { const p = of(x.surfaceId); f.rooms.push({ id: p.id, title: p.title, line: p.line, href: p.href, icon: p.visual, state: state(p.open), fresh: true }); }
  for (const s of spaces) { all.set(s.id, Object.assign(s, { kind: "space", path: [s] })); for (const f of s.families) { all.set(f.id, Object.assign(f, { kind: "family", up: s, path: [s, f] })); for (const r of f.rooms) all.set(r.id, Object.assign(r, { kind: "room", up: f, path: [s, f, r], tools: (inside?.(r, flags) || partsOf(r)).map(([id, title, href, icon]) => ({ id: `${r.id}/${id}`, title, href, icon: icon || r.icon, state: "open", kind: "tool", up: r })) })); for (const r of f.rooms) for (const t of r.tools) { t.path = [s, f, r, t]; all.set(t.id, t); } } }
  const gate = { id: "/", title: "הארמון", href: "/", kind: "gate", state: "open", path: [] }, service = SERVICE.map(h => { const p = page(h, "map"); return Object.assign(p, { kind: "service", path: [p] }); });
  return { title: "הארמון", href: "/", gate, spaces, all, service, labels };
}

/** Every address of the menu and of the site map, and every room of the Hall, stands in the kingdom exactly once. What is missing or doubled is named. */
export function kingdomGaps(kingdom) {
  const stands = [...kingdom.all.values()].filter(n => n.href), count = new Map(); for (const n of stands.filter(n => n.kind === "room" || (n.kind === "space" && !n.families.length))) count.set(n.href, (count.get(n.href) || 0) + 1);
  const have = new Set([...stands, ...kingdom.service].map(n => n.href)), rooms = new Set([...kingdom.all.values()].flatMap(n => [n.id, ...(n.doors || []).map(d => d.title)]));
  return { missing: [...[...kingdom.labels.keys()].filter(h => !have.has(h) && !["/", "/login"].includes(h)), ...wings.flatMap(w => w.items).filter(r => !rooms.has(r.id) && !rooms.has(r.title)).map(r => r.id)], doubled: [...count].filter(([, n]) => n > 1).map(([h]) => h) };
}

const UNDER = [["/post", "/post"], ["/posts", "/post"], ["/tag", "/post"], ["/video", "/post"], ["/or-geula/video", "/or-geula"], ["/beit-midrash", "/beit-midrash"], ["/glossary", "/beit-midrash"], ["/forum", "people"], ["/members", "/community/researchers"], ["/researcher", "/community/researchers"]];
// Not places of the palace: the way in, the desk of the system, and previews.
const NO_PLACE = /^\/(login|auth|start|admin|control|early-access|unsubscribe|journey|kingdom|preview|home-preview|name|raziel|credits|entity-hub-preview)(\/|$)/;
/** Where an address stands: the space, the family, the room, and what is open inside it (a method, a portion of the Torah, a part of the page of a number). */
export function placeOf(kingdom, address) {
  const [, pathname = "/", query = "", hash = ""] = String(address || "/").match(/^([^?#]*)(?:\?([^#]*))?(#.*)?$/) || [], q = new URLSearchParams(query); let path; try { path = decodeURIComponent(pathname).replace(/^\/2029(?=\/.)/, "") || "/"; } catch { path = pathname; }
  const { all } = kingdom, stand = node => (node ? { node, path: node.path } : null), at = (id, tool) => stand((tool && all.get(`${id}/${tool}`)) || all.get(id));
  if (path === "/" || path === "/2029") return stand(kingdom.gate);
  if (path === BASE || path === "/היכל") {
    const id = q.get("lab") || q.get("room") || q.get("wing"), v = q.get("v");
    if (id === "methods") return v === "cards" || (!v && q.get("m")) ? roomOf(kingdom, "trials", q.get("m")) : roomOf(kingdom, "methods", v === "one" || !v ? q.get("in") : v);
    return (q.get("wing") ? at(id) : id && roomOf(kingdom, id)) || at("hall");
  }
  // Addresses that the site answers and the menu does not list: each says the room it belongs to.
  for (const [start, id] of UNDER) if (path === start || path.startsWith(`${start}/`)) return at(id);
  if (/^\/me(\/|$)/.test(path) || path === "/community/researcher/me") return roomOf(kingdom, "me") || at("personal");
  if (/^\/(gematria|calculator|research)(\/|$)/.test(path)) return roomOf(kingdom, "calculator"); if (path === "/code" || path === "/els") return roomOf(kingdom, "cipher");
  if (path === "/number") return at("/number"); if (path.startsWith("/number/")) return at("number:open", hash.slice(1)) || at("number");
  if (path.startsWith("/book/")) { const [, , slug, part] = path.split("/"), home = `/book/${slug}`; return part === "museum" ? at(`${home}/museum`) : at(home, part) || at("shelf"); }
  if (path.startsWith("/books")) return at("books"); if (path.startsWith("/topic/")) return at("world"); if (path.startsWith("/category/") && !all.has(path)) return at("/post");
  if (path.startsWith("/codes/") && !all.has(path)) return at("/codes"); if (path.startsWith("/community/researcher")) return at("/community/researchers"); if (path === "/community") return at("people");
  const exact = [...all.values()].filter(n => { const [p, s] = n.href?.split("#")[0].split("?") || []; return p === path && [...new URLSearchParams(s)].every(([k, v]) => q.get(k) === v) && (!n.href.includes("#") || n.href.endsWith(hash || "#")); }).sort((a, b) => b.href.length - a.href.length || RANK[a.kind] - RANK[b.kind])[0];
  const known = exact || kingdom.service.find(p => p.href === path); if (known) return stand(known);
  // An article may stand at the root, with its name alone.
  return (!NO_PLACE.test(path) && postAddressSlug(path) && at("/post")) || { node: null, path: [] };
}
const RANK = { room: 0, tool: 1, space: 2, family: 3 };
// A room and a wing may carry one name, so a room is looked for among the rooms.
const roomOf = (kingdom, id, tool) => { const room = kingdom.spaces.flatMap(s => s.families).flatMap(f => f.rooms).find(r => r.id === id), node = (tool && room?.tools.find(t => t.id === `${id}/${tool}`)) || room; return node ? { node, path: node.path } : null; };
/** The links of the thread: from the palace to where one stands. A family that is the whole of its space, and a room that is the whole of its family, are not said twice. */
export const threadOf = (kingdom, place) => (!place.node ? [] : place.node.kind === "gate" ? [kingdom.gate] : [kingdom.gate, ...place.path.filter(n => !n.only && !n.same)]);
export const childrenOf = node => (node.kind === "space" ? (node.families.length === 1 && node.families[0].only ? node.families[0].rooms : node.families) : node.kind === "family" ? node.rooms : node.tools) || [];
/** Up and down inside one laboratory keeps the subject that is being studied. */
export function carry(href, address) { const from = new URLSearchParams(String(address).split("#")[0].split("?")[1] || ""), subject = from.get("q"); return subject && from.get("lab") === "methods" && /[?&]lab=methods/.test(href) && !/[?&]q=/.test(href) ? `${href}${/[?&]v=/.test(href) ? "" : "&v=one"}&q=${encodeURIComponent(subject)}` : href; }

/** The line of the same level: the rooms beside a room, the families beside a family, the spaces beside a space. Only what can be entered. */
export const row = (kingdom, node) => (!node || node.kind === "gate" || node.kind === "service" ? [] : node.kind === "tool" ? node.up.tools : node.kind === "room" ? node.up.rooms : node.kind === "family" ? node.up.families : kingdom.spaces).filter(n => n.state === "open");
export const beside = (kingdom, node) => { const list = row(kingdom, node), i = list.indexOf(node); return i < 0 ? {} : { back: list[i - 1], next: list[i + 1] }; };

// The small menu of the thread reads one level at a time. A family that is the whole of its space is not a level of its own.
const holder = node => (node.kind === "tool" ? node.up : node.kind === "room" ? (node.up.only ? node.up.up : node.up) : node.kind === "family" ? node.up : null);
/** The level to open with: at a gate, what it holds; in a room, the rooms beside it. The page of one number has no rooms beside it, so its own parts open. */
export const levelOf = (kingdom, node) => (node.kind === "service" ? { id: "service", kind: "level", title: "מידע ושירות", list: kingdom.service } : ["gate", "space", "family"].includes(node.kind) || node.number ? node : holder(node));
export const upOf = (kingdom, at) => (at.kind === "gate" ? null : holder(at) || kingdom.gate);
export const levelRows = (kingdom, at, place) => {
  const list = at.list || (at.kind === "gate" ? kingdom.spaces : [...childrenOf(at), ...(at.doors || []).map(d => ({ door: kingdom.all.get(d.to), title: d.title })).filter(d => d.door)]);
  return list.map(n => (n.door ? { node: n.door, title: n.title } : { node: n, title: n.title, lit: n === place.node ? "here" : place.path.includes(n) ? "way" : null, inside: childrenOf(n).some(c => c.state === "open") }))
    .filter(r => r.node.state === "open" || r.lit);
};
