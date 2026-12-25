// One map of the kingdom, derived from what the site already registers: the products (productRegistrations2029.js), the rooms and the families of the Hall
// (hallRegistrations2029.js, royal20/map.js), the books (bookRegistrations2029.js) and the addresses of the menu and the site map (publicMap2029.js).
// Names, addresses and open / closed are read there and are not written here. What this file adds is one thing only: in which space a place stands.
// The menu, the tree, the palace, the golden thread, the name in the bar and the steps to the sides are all readings of this one map.
import { ALL_PRODUCT_REGISTRATIONS } from "../../../src/data/bookRegistrations2029.js";
import { hallProductId } from "../../../src/data/hallRegistrations2029.js";
import { wings } from "../../../src/components/heichal/royal20/map.js";
import { enterHref, roomOpen, wingHref } from "../../../src/components/heichal/royal20/destinations.js";
import { projectProducts } from "../../../src/lib/productLifecycle2029.js";
import { publicMapGroups2029 } from "../../../src/lib/publicMap2029.js";
import { siteLinkById } from "../../../supabase/functions/_shared/siteLinkRegistry.js";
import { ahavatPart, ahavatPartTitle } from "../../../src/data/ahavatParts2029.js";

const BASE = "/heichal";
// A short name, only where a narrow line needs one. The full name stays the registered one.
const SHORT = { calc: "מחשבונים", labs: "מעבדות", sources: "מקורות", trials: "ניסיוני", personal: "אישי", gatam: "גת״ם", math: "מתמטיקה", trials16: "16 השיטות", yetzirah: "גלגל השערים", gematria: "אותיות", calculator: "מחשבון", discovery: "גילוי", cross: "קשרים", methods: "גילוי", cipher: "צופן", tanakh: "תנ״ך", zvi: "מחקרי צבי", hall: "היכל המחקר", books: "ספרים", number: "מספרים", posts: "פוסטים", study: "בית המדרש", people: "קהילה", world: "העולם" };
// The place of what is not in the Hall. An address stands once.
const WORLD = [["map", "המפה החיה", "world", ["/world?view=connections", "/world?view=sources", "/world?view=explore"]], ["reality", "המציאות", "cosmos", ["/reality", "/world?view=reality-map", "/world?view=live"]], ["found", "הממצאים", "discovery", ["/findings", "/cross", "/languages"]]];
const POSTS = [["read", "קריאה", "posts", ["/post", "/post#posts-series-title", "/verified", "/category/מימד-חמש", "/category/סוד-החשמל", "/archive", "/timeline", "/gallery"]], ["watch", "צפייה", "video", ["/broadcasts", "/post?media=video&view=videos", "/post?media=video", "/melech-hamisparim/718", "/or-geula"]]];
const STUDY = ["/beit-midrash", "/category/הרצאות"], PEOPLE = ["/community/chat", "/community/researchers", "/community/comments", "/community/calculator"], CODES = ["/codes", "/codes/מחקר"];
export const SERVICE = ["/map", "/stats", "/contact", "/updates", "/privacy"];

/** `extra` is one more registration, exactly as a new product adds one: it reaches every reading by itself. */
export function buildKingdom({ flags = null, preparation = null, extra = [], building = true } = {}) {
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
      ...own.map(p => ({ id: p.id, title: p.title, icon: "study", href: p.href, state: "open", rooms: [{ id: p.href, title: "פתח הספר", short: p.title, line: p.line, href: p.href, icon: "study", state: "open" }, { id: `${p.href}/museum`, title: "המוזיאון", href: `${p.href}/museum`, icon: "discovery", state: "open" }] })),
      { id: "shelf", title: "ספרי המקור", icon: "books", href: "/books", state: "open", rooms: rest.map(p => ({ id: p.href, title: p.title, line: p.line, href: p.href, icon: "books", state: "building" })) }] }),
    space("world", "product:world", "world", { families: WORLD.map(([id, title, icon, list]) => ({ id, title, icon, href: "/world", state: "open", rooms: list.map(h => page(h, icon)) })) }),
    space("number", "product:number", "number", { families: [] }),
    { id: "posts", short: SHORT.posts, title: "הפוסטים", href: "/post", icon: "posts", state: "open", families: POSTS.map(([id, title, icon, list]) => ({ id, title, icon, href: list[0], state: "open", rooms: list.map(h => page(h, icon)) })) },
    space("study", "product:beit-midrash", "study", { families: [{ id: "learn", title: "לימוד", icon: "study", href: "/beit-midrash", state: "open", rooms: STUDY.map(h => page(h, "study")) }] }),
    space("people", "product:community", "community", { families: [{ id: "talk", title: "הקהילה", icon: "community", href: "/community/chat", state: "open", rooms: PEOPLE.map(h => page(h, "community")) }] }),
    ...extra.filter(x => x.product.tier === "hall").map(x => space(x.surfaceId, x.surfaceId, x.product.visual, { short: x.product.title.replace(/^היכל /, ""), fresh: true, families: [] })),
  ];
  // A new room names the family that holds it, and stands there.
  for (const x of extra.filter(x => x.product.family)) for (const f of spaces.flatMap(s => s.families)) if (f.id === x.product.family) { const p = of(x.surfaceId); f.rooms.push({ id: p.id, title: p.title, line: p.line, href: p.href, icon: p.visual, state: state(p.open), fresh: true }); }
  for (const s of spaces) { all.set(s.id, Object.assign(s, { kind: "space", path: [s] })); for (const f of s.families) { all.set(f.id, Object.assign(f, { kind: "family", up: s, path: [s, f] })); for (const r of f.rooms) all.set(r.id, Object.assign(r, { kind: "room", up: f, path: [s, f, r] })); } }
  return { title: "הארמון", href: "/", spaces, all, service: SERVICE.map(h => page(h, "map")), labels };
}

/** Every address of the menu and of the site map, and every room of the Hall, stands in the kingdom exactly once. What is missing or doubled is named. */
export function kingdomGaps(kingdom) {
  const stands = [...kingdom.all.values()].filter(n => n.href), count = new Map(); for (const n of stands.filter(n => n.kind === "room" || (n.kind === "space" && !n.families.length))) count.set(n.href, (count.get(n.href) || 0) + 1);
  const have = new Set([...stands, ...kingdom.service].map(n => n.href)), rooms = new Set([...kingdom.all.values()].flatMap(n => [n.id, ...(n.doors || []).map(d => d.title)]));
  return { missing: [...[...kingdom.labels.keys()].filter(h => !have.has(h) && !["/", "/login"].includes(h)), ...wings.flatMap(w => w.items).filter(r => !rooms.has(r.id) && !rooms.has(r.title)).map(r => r.id)], doubled: [...count].filter(([, n]) => n > 1).map(([h]) => h) };
}

/** Where an address stands: the space, the family, the room, and the open thing itself when the address names one (358, a portion of the Torah). */
export function placeOf(kingdom, address) {
  const [, pathname = "/", query = "", hash = ""] = String(address || "/").match(/^([^?#]*)(?:\?([^#]*))?(#.*)?$/) || [], q = new URLSearchParams(query); let path; try { path = decodeURIComponent(pathname).replace(/^\/2029(?=\/.)/, "") || "/"; } catch { path = pathname; }
  const { all } = kingdom, at = (id, leaf) => { const node = all.get(id); return node ? { node, path: node.path, leaf: leaf || null } : null; };
  if (path === "/" || path === "/2029") return { node: null, path: [], leaf: null };
  if (path === BASE || path === "/היכל") { const id = q.get("lab") || q.get("room") || q.get("wing"); return (id === "methods" && (q.get("v") === "cards" || q.get("m")) ? at("trials16") || roomOf(kingdom, "trials") : at(id)?.node.kind === "room" || q.get("wing") ? at(id) : null) || (id && roomOf(kingdom, id)) || at("hall"); }
  if (path === "/gematria" || path === "/calculator") return at("calculator"); if (path === "/code" || path === "/els") return at("cipher");
  if (path === "/number" || path.startsWith("/number/")) return at("number", path.split("/")[2]);
  if (path.startsWith("/book/")) { const [, , slug, part] = path.split("/"), home = `/book/${slug}`, known = part && slug === "ahavat-torah" && ahavatPart(part); return part === "museum" ? at(`${home}/museum`) : at(home, known ? ahavatPartTitle(known) : null) || at("shelf"); }
  if (path.startsWith("/books")) return at("books"); if (path.startsWith("/topic/")) return at("world"); if (path.startsWith("/post/") || path.startsWith("/category/") && !all.has(path)) return at("/post");
  if (path.startsWith("/codes/") && !all.has(path)) return at("/codes"); if (path.startsWith("/community/researcher")) return at("/community/researchers"); if (path === "/community") return at("people");
  const exact = [...all.values()].filter(n => { const [p, s] = n.href?.split("#")[0].split("?") || []; return p === path && [...new URLSearchParams(s)].every(([k, v]) => q.get(k) === v) && (!n.href.includes("#") || n.href.endsWith(hash || "#")); }).sort((a, b) => b.href.length - a.href.length || RANK[a.kind] - RANK[b.kind])[0];
  return exact ? { node: exact, path: exact.path, leaf: null } : { node: null, path: [], leaf: null };
}
const RANK = { room: 0, space: 1, family: 2 };
const roomOf = (kingdom, id) => { const node = [...kingdom.all.values()].find(n => n.kind === "room" && n.id === id); return node ? { node, path: node.path, leaf: null } : null; };

/** The line of the same level: the rooms beside a room, the families beside a family, the spaces beside a space. Only what can be entered. */
export const row = (kingdom, node) => (!node ? kingdom.spaces : node.kind === "room" ? node.up.rooms : node.kind === "family" ? node.up.families : kingdom.spaces).filter(n => n.state === "open");
export const beside = (kingdom, node) => { const list = row(kingdom, node), i = list.indexOf(node); return i < 0 ? {} : { back: list[i - 1], next: list[i + 1] }; };
export const count = node => (node.kind === "space" ? node.families.flatMap(f => f.rooms) : node.rooms || []).length;
export const hallProduct = hallProductId;
