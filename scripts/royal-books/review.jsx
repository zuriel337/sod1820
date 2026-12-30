// The review of the royal books: the real pages on the real frame, without a route in the product. Never imported by a product entry point.
import React, { lazy, StrictMode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Link, Route, Router, Routes, useLocation, useNavigate } from "react-router-dom";
import { light as lamp } from "./lamp.js";
import "../../src/components/heichal/lab.css";
import "./walk/back.css";
import Outside from "./outside.jsx";
import { AuthProvider } from "../../src/lib/AuthContext.jsx";
import ResearchProvider from "../../src/lib/research/ResearchProvider.jsx";
import { setThemePreset, useThemePreset } from "../../src/lib/themePreset2029.js";
import { isAhavatEntrance } from "../../src/data/ahavatParts2029.js";
import { holdPlace } from "../../src/lib/historyEntryMemory2029.js";

const AhavatEntrance = lazy(() => import("../../src/pages/AhavatEntrance2029Page.jsx")), Books = lazy(() => import("../../src/pages/RoyalBooks2029Page.jsx")), Stages = lazy(() => import("./stages/Stages.jsx")), SiteMap = lazy(() => import("../../src/pages/PublicServices2029Page.jsx"));
const BookDemo = lazy(() => import("./words/BookDemo.jsx")), Walk = lazy(() => import("./walk/Walk.jsx")), Models = lazy(() => import("./walk/Models.jsx")), Index = lazy(() => import("./walk/Index.jsx")), Gates = lazy(() => import("./walk/Gates.jsx")), World = lazy(() => import("./world/World.jsx")), HallRoom = lazy(() => import("./hall/HallRoom.jsx")), HomeRoom = lazy(() => import("./hall/HallRoom.jsx").then(m => ({ default: m.HomeRoom })));
const STUDIES = { "books-royal-walk": Walk, "books-royal-models": Models, "books-royal-index": Index, "books-royal-gates": Gates, "books-royal-world": World };
const home = window.location.pathname, FIRST = "/heichal";
// The review runs the site's own addresses. A file has one address of its own, so the address of the site travels in `?at=`: /book/ahavat-torah/noach
// is …/index.html?at=/book/ahavat-torah/noach. A study of the workshop keeps its `?surface=`. A frame that refuses history writes keeps a list in memory.
const outer = path => (path.startsWith(home) ? path : `${home}?at=${encodeURIComponent(path)}`);
const split = path => { const [, pathname, search = "", hash = ""] = path.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/); return { pathname: pathname || "/", search, hash }; };
const joined = to => (typeof to === "string" ? to : `${to.pathname || ""}${to.search || ""}${to.hash || ""}`);
const inner = () => { const { search, hash } = window.location, at = new URLSearchParams(search).get("at"); return at ? `${at}${at.includes("#") ? "" : hash}` : (search.includes("surface=") ? `${home}${search}${hash}` : FIRST); };
const moves = (() => { const { state } = window.history, { href, search } = window.location; try { window.history.replaceState(state, "", `${home}?at=%2Fbooks`); const ok = window.location.search === "?at=%2Fbooks"; window.history.replaceState(state, "", href); return ok && window.location.search === search; } catch { return false; } })();
// The viewer of a private review opens the file from its start on every refresh, and forgets the steps behind it. The tab remembers them, with their state, their keys and
// the height of the open one, so a refresh stays where it was and Back goes on from there, as the browser does on the site itself. Only in this tab, and only for the review.
const TRAIL = "royal-review:trail", again = (() => { try { const kept = JSON.parse(sessionStorage.getItem(TRAIL) || "null"), { search } = window.location; if (!moves || !kept?.list?.length || /[?&](at|surface)=/.test(search)) return null;
  kept.list.forEach(({ path, usr, key }, k) => window.history[k ? "pushState" : "replaceState"]({ usr, key }, "", outer(path))); return kept; } catch { return null; } })(), trail = { list: again?.list || [] };
if (again) { const read = performance.getEntriesByType.bind(performance); performance.getEntriesByType = type => (type === "navigation" ? [{ type: "reload" }] : read(type)); }
const keepTrail = ({ pathname, search, hash, state, key }, action) => { const step = { path: `${pathname}${search}${hash}`, usr: state, key }, { list } = trail, k = list.findIndex(x => x.key === key);
  trail.list = k >= 0 ? [...list.slice(0, k), step] : [...(action === "REPLACE" ? list.slice(0, -1) : list), step].slice(-20);
  try { sessionStorage.setItem(TRAIL, JSON.stringify({ list: trail.list, y: Math.round(window.scrollY) })); } catch { /* the frame keeps nothing */ } };
const here = path => ({ ...split(path), state: (moves && window.history.state?.usr) || null, key: (moves && window.history.state?.key) || "default" });
function SiteRouter({ children }) {
  const [now, set] = useState(() => ({ location: here(inner()), action: "POP" })), kept = useRef({ list: [now.location], i: 0 });
  useEffect(() => { if (!moves) return undefined; const on = () => set({ location: here(inner()), action: "POP" }); window.addEventListener("popstate", on); return () => window.removeEventListener("popstate", on); }, []);
  useEffect(() => { const save = () => keepTrail(now.location, now.action); save(); window.addEventListener("pagehide", save); return () => window.removeEventListener("pagehide", save); }, [now]);
  useEffect(() => (again?.y ? holdPlace(again.y, { ms: 6000 }) : undefined), []);
  const navigator = useMemo(() => {
    const move = action => (to, state) => { const path = joined(to), key = Math.random().toString(36).slice(2, 10), location = { ...split(path), state: state ?? null, key }; if (moves) window.history[action === "PUSH" ? "pushState" : "replaceState"]({ usr: state ?? null, key }, "", outer(path)); else { const { list, i } = kept.current; kept.current = action === "PUSH" ? { list: [...list.slice(0, i + 1), location], i: i + 1 } : { list: list.map((item, k) => (k === i ? location : item)), i }; } set({ location, action }); };
    return { createHref: to => outer(joined(to)), encodeLocation: to => split(joined(to)), push: move("PUSH"), replace: move("REPLACE"), go: n => { if (moves) window.history.go(n); else { const { list, i } = kept.current, k = Math.max(0, Math.min(list.length - 1, i + n)); kept.current.i = k; set({ location: list[k], action: "POP" }); } } };
  }, []);
  return <Router location={now.location} navigationType={now.action} navigator={navigator}>{children}</Router>;
}
// The review has no database, and without the switches of the site every wing reads as closed. These are the switches as they stood on the live site
// (site_flags, read 24.12.2026), so the menu here says open and closed as the site says it.
const SWITCHES = { lock_heichal: false, lock_books: false, lock_els: false, lock_world: false, lock_number: false, lock_number_reading: false, lock_name_reading: false, lock_cross: true, lock_raziel_site: true, lock_raziel_voice: true, lock_life_journey: true, lock_context_actions: true, lock_context_tools: true };
{ const real = window.fetch.bind(window), rows = Object.entries(SWITCHES).map(([key, enabled]) => ({ key, enabled, mode: "all", message: null, updated_at: "2026-12-24T00:00:00Z" }));
  window.fetch = (input, init) => (/\/rest\/v1\/site_flags/.test(typeof input === "string" ? input : input?.url || "") ? Promise.resolve(new Response(JSON.stringify(rows), { status: 200, headers: { "content-type": "application/json" } })) : real(input, init)); }
// A published review is served from a folder and may refuse history writes; the data stays beside the page.
if (import.meta.env.PROD) {
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => real(typeof input === "string" && input.startsWith("/book-data/") ? `.${input}` : input, init);
  for (const name of ["pushState", "replaceState"]) { const write = window.history[name].bind(window.history); window.history[name] = (...args) => { try { write(...args); } catch { /* the frame keeps its own address */ } }; }
}
const HERE = { "books-royal-walk": "המעבר", "books-royal-world": "העולם שמחוץ לספר", "books-royal-models": "ההדגמה", "books-royal-index": "כל המחקרים", "books-royal-gates": "החלופות" };
const surfaceOf = search => new URLSearchParams(search).get("surface");
// The existing reader of the book reads the live database, so a page inside the scan opens on the site itself.
const Entrance = ({ search }) => (isAhavatEntrance(search, "") ? <AhavatEntrance /> : <Outside />);
function Rooms() {
  const go = useNavigate(), { pathname, search } = useLocation(), light = useThemePreset(), Study = pathname === home ? STUDIES[surfaceOf(search)] : null;
  // The studies of the workshop still name the rooms by their old review address; the room now stands at its own.
  const old = pathname === home && !Study, study = useRef(null), from = useRef(null); useEffect(() => { if (Study) study.current = search; }); useEffect(() => { from.current = pathname; }, [pathname]);
  useEffect(() => { if (!old) return; const q = new URLSearchParams(search), hall = surfaceOf(search) === "books-royal-hall", methods = surfaceOf(search) === "books-royal-methods", rooms = surfaceOf(search) === "books-royal"; q.delete("surface"); if (methods) { q.set("lab", "methods"); const { lab, ...more } = Object.fromEntries(q); go(`/heichal?${new URLSearchParams({ lab, ...more })}`, { replace: true }); return; } const rest = q.toString(); go(`${rooms ? "/book/ahavat-torah/museum" : hall ? "/books" : FIRST}${rest ? `?${rest}` : ""}`, { replace: true }); }, [old]); // eslint-disable-line react-hooks/exhaustive-deps
  // A plain address of the site is a page of the review as well.
  useEffect(() => { const on = event => { const href = event.target.closest?.("a[href^='/']")?.getAttribute("href"); if (!href || href.startsWith(home) || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey) return; event.preventDefault(); go(href); }; window.addEventListener("click", on); return () => window.removeEventListener("click", on); }, [go]);
  // A new page opens at its top; a choice inside a page stays where the reader is.
  useEffect(() => { if (!window.location.hash) window.scrollTo(0, 0); }, [pathname]);
  lamp(light);
  if (old) return null;
  if (Study) return <Suspense fallback={null}><Study {...{ light, setLight: setThemePreset, search }} /></Suspense>;
  return <><Suspense fallback={null}><Routes><Route path="/" element={<HomeRoom />} /><Route path="/heichal" element={<HallRoom />} /><Route path="/books" element={<Books />} /><Route path="/book/ahavat-torah" element={<Entrance search={search} />} /><Route path="/demo/:slug" element={<BookDemo />} /><Route path="/book/:slug" element={<Books />}><Route path="*" /></Route><Route path="/map" element={<SiteMap kind="map" />} /><Route path="/review/stages" element={<Stages />} /><Route path="*" element={<Outside />} /></Routes></Suspense>
    {pathname === "/books" && <Link className="rw-back" style={{ marginBottom: 52 }} to="/demo/sefer-habahir">הדגמה: כניסה לספר כשייפתח</Link>}
    {!study.current && /^\/books?(\/ahavat-torah)?$/.test(pathname) && <Link className="rw-back" to="/heichal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7H19M5 12H19M5 17H13" /></svg>היכל המחקר</Link>}
    {study.current && <Link className="rw-back" to={`${home}${study.current}`} state={{ returned: true }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg>חזרה אל {HERE[surfaceOf(study.current)]}</Link>}</>;
}
createRoot(document.getElementById("root")).render(<StrictMode><AuthProvider><SiteRouter><ResearchProvider><Rooms /></ResearchProvider></SiteRouter></AuthProvider></StrictMode>);
