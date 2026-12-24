// The review of the royal books: the real pages on the real frame, without a route in the product. Never imported by a product entry point.
import React, { lazy, StrictMode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Link, Route, Router, Routes, useLocation, useNavigate } from "react-router-dom";
import { light as lamp } from "./lamp.js";
import "./walk/back.css";
import { AuthProvider } from "../../src/lib/AuthContext.jsx";
import ResearchProvider from "../../src/lib/research/ResearchProvider.jsx";
import { setThemePreset, useThemePreset } from "../../src/lib/themePreset2029.js";
import { isAhavatEntrance } from "../../src/data/ahavatParts2029.js";

const AhavatEntrance = lazy(() => import("../../src/pages/AhavatEntrance2029Page.jsx")), Books = lazy(() => import("../../src/pages/RoyalBooks2029Page.jsx")), Stages = lazy(() => import("./stages/Stages.jsx")), SiteMap = lazy(() => import("../../src/pages/PublicServices2029Page.jsx"));
const Walk = lazy(() => import("./walk/Walk.jsx")), Models = lazy(() => import("./walk/Models.jsx")), Index = lazy(() => import("./walk/Index.jsx")), Gates = lazy(() => import("./walk/Gates.jsx")), World = lazy(() => import("./world/World.jsx"));
const STUDIES = { "books-royal-walk": Walk, "books-royal-models": Models, "books-royal-index": Index, "books-royal-gates": Gates, "books-royal-world": World };
const home = window.location.pathname, FIRST = "/books";
// The review runs the site's own addresses. A file has one address of its own, so the address of the site travels in `?at=`: /book/ahavat-torah/noach
// is …/index.html?at=/book/ahavat-torah/noach. A study of the workshop keeps its `?surface=`. A frame that refuses history writes keeps a list in memory.
const outer = path => (path.startsWith(home) ? path : `${home}?at=${encodeURIComponent(path)}`);
const split = path => { const [, pathname, search = "", hash = ""] = path.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/); return { pathname: pathname || "/", search, hash }; };
const joined = to => (typeof to === "string" ? to : `${to.pathname || ""}${to.search || ""}${to.hash || ""}`);
const inner = () => { const { search, hash } = window.location, at = new URLSearchParams(search).get("at"); return at ? `${at}${at.includes("#") ? "" : hash}` : (search.includes("surface=") ? `${home}${search}${hash}` : FIRST); };
const moves = (() => { const { state } = window.history, { href, search } = window.location; try { window.history.replaceState(state, "", `${home}?at=%2Fbooks`); const ok = window.location.search === "?at=%2Fbooks"; window.history.replaceState(state, "", href); return ok && window.location.search === search; } catch { return false; } })();
const here = path => ({ ...split(path), state: (moves && window.history.state?.usr) || null, key: (moves && window.history.state?.key) || "default" });
function SiteRouter({ children }) {
  const [now, set] = useState(() => ({ location: here(inner()), action: "POP" })), kept = useRef({ list: [now.location], i: 0 });
  useEffect(() => { if (!moves) return undefined; const on = () => set({ location: here(inner()), action: "POP" }); window.addEventListener("popstate", on); return () => window.removeEventListener("popstate", on); }, []);
  const navigator = useMemo(() => {
    const move = action => (to, state) => { const path = joined(to), key = Math.random().toString(36).slice(2, 10), location = { ...split(path), state: state ?? null, key }; if (moves) window.history[action === "PUSH" ? "pushState" : "replaceState"]({ usr: state ?? null, key }, "", outer(path)); else { const { list, i } = kept.current; kept.current = action === "PUSH" ? { list: [...list.slice(0, i + 1), location], i: i + 1 } : { list: list.map((item, k) => (k === i ? location : item)), i }; } set({ location, action }); };
    return { createHref: to => outer(joined(to)), encodeLocation: to => split(joined(to)), push: move("PUSH"), replace: move("REPLACE"), go: n => { if (moves) window.history.go(n); else { const { list, i } = kept.current, k = Math.max(0, Math.min(list.length - 1, i + n)); kept.current.i = k; set({ location: list[k], action: "POP" }); } } };
  }, []);
  return <Router location={now.location} navigationType={now.action} navigator={navigator}>{children}</Router>;
}
// A published review is served from a folder and may refuse history writes; the data stays beside the page.
if (import.meta.env.PROD) {
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => real(typeof input === "string" && input.startsWith("/book-data/") ? `.${input}` : input, init);
  for (const name of ["pushState", "replaceState"]) { const write = window.history[name].bind(window.history); window.history[name] = (...args) => { try { write(...args); } catch { /* the frame keeps its own address */ } }; }
}
// What an address of the site is, in the reader's words.
const KINDS = [[/^\/(2029\/)?number\/([^/?#]+)/, m => `דף המספר ${Number(m[2]) ? Number(m[2]).toLocaleString("he-IL") : decodeURIComponent(m[2])}`], [/^\/topic\//, () => "עמוד הנושא"], [/^\/world/, () => "העולם"], [/^\/(codes?|cipher|els)\b/, () => "הצופן התנ״כי"], [/^\/gematria/, () => "המחשבון"], [/^\/community\/researcher\//, () => "עמוד החוקר"], [/^\/(post|2029\/post)/, () => "הפוסט"], [/^\/book/, () => "הספר"]];
const nameOf = path => { for (const [test, say] of KINDS) { const m = path.match(test); if (m) return say(m); } return null; };
const HERE = { "books-royal-walk": "המעבר", "books-royal-world": "העולם שמחוץ לספר", "books-royal-models": "ההדגמה", "books-royal-index": "כל המחקרים", "books-royal-gates": "החלופות" };
const surfaceOf = search => new URLSearchParams(search).get("surface");
// The page itself lives on the site. The way back is the exact place that was left, with everything that was open in it.
function Outside() {
  const go = useNavigate(), { pathname, search, key } = useLocation(), to = `${pathname}${search}`, kind = nameOf(to), title = useRef(null); useEffect(() => { title.current?.focus(); }, []);
  return <main dir="rtl" className="rw-out"><h1 ref={title} tabIndex={-1}>{kind ? `כאן נפתח ${kind}` : "מכאן ממשיכים באתר"}</h1><p>העמוד הזה כבר קיים ב־SOD1820. הוא אמיתי ולא הועתק לתצוגה הזו.</p>
    <a className="rw-out-go" href={`https://sod1820.co.il${to}`} target="_blank" rel="noreferrer">לפתוח באתר החי</a>
    {key !== "default" ? <button type="button" onClick={() => go(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg>חזרה למקום שיצאת ממנו</button> : <Link to={FIRST}>להיכל הספרים</Link>}</main>;
}
// The existing reader of the book reads the live database, so a page inside the scan opens on the site itself.
const Entrance = ({ search }) => (isAhavatEntrance(search, "") ? <AhavatEntrance /> : <Outside />);
function Rooms() {
  const go = useNavigate(), { pathname, search } = useLocation(), light = useThemePreset(), Study = pathname === home ? STUDIES[surfaceOf(search)] : null;
  // The studies of the workshop still name the rooms by their old review address; the room now stands at its own.
  const old = pathname === home && !Study, study = useRef(null), from = useRef(null); useEffect(() => { if (Study) study.current = search; }); useEffect(() => { from.current = pathname; }, [pathname]);
  useEffect(() => { if (!old) return; const q = new URLSearchParams(search), hall = surfaceOf(search) === "books-royal-hall", rooms = surfaceOf(search) === "books-royal"; q.delete("surface"); const rest = q.toString(); go(`${rooms ? "/book/ahavat-torah/museum" : hall ? "/books" : FIRST}${rest ? `?${rest}` : ""}`, { replace: true }); }, [old]); // eslint-disable-line react-hooks/exhaustive-deps
  // A plain address of the site is a page of the review as well.
  useEffect(() => { const on = event => { const href = event.target.closest?.("a[href^='/']")?.getAttribute("href"); if (!href || href.startsWith(home) || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey) return; event.preventDefault(); go(href); }; window.addEventListener("click", on); return () => window.removeEventListener("click", on); }, [go]);
  // A new page opens at its top; a choice inside a page stays where the reader is.
  useEffect(() => { if (!window.location.hash) window.scrollTo(0, 0); }, [pathname]);
  lamp(light);
  if (old) return null;
  if (Study) return <Suspense fallback={null}><Study {...{ light, setLight: setThemePreset, search }} /></Suspense>;
  return <><Suspense fallback={null}><Routes><Route path="/books" element={<Books />} /><Route path="/book/ahavat-torah" element={<Entrance search={search} />} /><Route path="/book/:slug" element={<Books />}><Route path="*" /></Route><Route path="/map" element={<SiteMap kind="map" />} /><Route path="/review/stages" element={<Stages />} /><Route path="*" element={<Outside />} /></Routes></Suspense>
    {study.current && <Link className="rw-back" to={`${home}${study.current}`} state={{ returned: true }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg>חזרה אל {HERE[surfaceOf(study.current)]}</Link>}</>;
}
createRoot(document.getElementById("root")).render(<StrictMode><AuthProvider><SiteRouter><ResearchProvider><Rooms /></ResearchProvider></SiteRouter></AuthProvider></StrictMode>);
