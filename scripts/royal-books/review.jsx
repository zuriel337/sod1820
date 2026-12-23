// The review of the royal books: the real pages on the real frame, without a route in the product. Never imported by a product entry point.
import React, { lazy, StrictMode, Suspense, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import "./walk/back.css";
import { AuthProvider } from "../../src/lib/AuthContext.jsx";
import ResearchProvider from "../../src/lib/research/ResearchProvider.jsx";
import { setThemePreset, useThemePreset } from "../../src/lib/themePreset2029.js";

const Museum = lazy(() => import("../../src/pages/AhavatRoyalBook2029Page.jsx")), Library = lazy(() => import("../../src/pages/RoyalLibrary2029Page.jsx"));
const Walk = lazy(() => import("./walk/Walk.jsx")), Models = lazy(() => import("./walk/Models.jsx")), Index = lazy(() => import("./walk/Index.jsx")), Gates = lazy(() => import("./walk/Gates.jsx"));
const STUDIES = { "books-royal-walk": Walk, "books-royal-models": Models, "books-royal-index": Index, "books-royal-gates": Gates };
const home = window.location.pathname;
// A frame that refuses address changes gets the same rooms on a router that keeps the address to itself.
const moves = (() => { const { state } = window.history, { href, search } = window.location; try { window.history.replaceState(state, "", `${home}?surface=books-royal-hall`); const ok = window.location.search === "?surface=books-royal-hall"; window.history.replaceState(state, "", href); return ok && window.location.search === search; } catch { return false; } })();
const Router = moves ? BrowserRouter : ({ children }) => <MemoryRouter initialEntries={[`${home}${window.location.search}`]}>{children}</MemoryRouter>;
// A published review is served from a folder and may refuse history writes; the data stays beside the page.
if (import.meta.env.PROD) {
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => real(typeof input === "string" && input.startsWith("/book-data/") ? `.${input}` : input, init);
  for (const name of ["pushState", "replaceState"]) { const write = window.history[name].bind(window.history); window.history[name] = (...args) => { try { write(...args); } catch { /* the frame keeps its own address */ } }; }
}
function Outside({ to }) {
  return <main dir="rtl" style={{ minHeight: "100vh", display: "grid", placeContent: "center", justifyItems: "center", gap: 18, padding: 24, textAlign: "center", font: "500 1.15rem/1.6 Rubik,Arial,sans-serif", background: "#0d1546", color: "#fff1d0" }}>
    <h1 style={{ font: "700 2rem/1.2 Rubik,Arial,sans-serif", margin: 0 }}>מכאן ממשיכים באתר</h1><p style={{ margin: 0 }}>העמוד הזה כבר קיים ב־SOD1820, ולא נמצא בתצוגה הזו.</p>
    <a style={{ color: "#f2c868", minHeight: 44, display: "inline-grid", placeItems: "center" }} href={`https://sod1820.co.il${to}`} target="_blank" rel="noreferrer">לפתוח אותו באתר החי</a><Link style={{ color: "#fff1d0", minHeight: 44, display: "inline-grid", placeItems: "center" }} to={`${home}?surface=books-royal-hall`}>לחזור להיכל הספרים</Link></main>;
}
// The studies stand outside the product's frame; the pages they lead to are the real ones, with one way back.
const Back = () => <Link className="rw-back" to={`${home}?surface=books-royal-walk`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg>חזרה למעבר</Link>;
function Rooms() {
  const go = useNavigate(), { pathname, search } = useLocation(), light = useThemePreset(), surface = new URLSearchParams(search).get("surface") || "books-royal-walk", Study = STUDIES[surface];
  const before = useRef(surface), came = STUDIES[before.current] && surface === "books-royal" && /[?&]lens=/.test(search); useEffect(() => { before.current = surface; }, [surface]);
  // A plain address of the site has no file here: it gets the same "continue on the site" page as a router link.
  useEffect(() => { const on = event => { const href = event.target.closest?.("a[href^='/']")?.getAttribute("href"); if (!href || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey) return; event.preventDefault(); go(href); }; window.addEventListener("click", on); return () => window.removeEventListener("click", on); }, [go]);
  // Coming from a study to a named lens, the page opens at that lens.
  useEffect(() => { if (!came) return undefined; let tries = 0; const wait = setInterval(() => { const title = document.getElementById("arb29-stage-title"); if (title) { clearInterval(wait); window.scrollTo({ top: title.getBoundingClientRect().top + window.scrollY - 130 }); } else if (++tries > 80) clearInterval(wait); }, 100); return () => clearInterval(wait); }, [surface]); // eslint-disable-line
  if (pathname !== home || (surface && !surface.startsWith("books-royal"))) return <Outside to={`${pathname}${search}`} />;
  document.documentElement.dataset.light = light;
  if (Study) return <Suspense fallback={null}><Study {...{ light, setLight: setThemePreset, search }} /></Suspense>;
  return <><Suspense fallback={null}>{surface === "books-royal" ? <Museum /> : <Library />}</Suspense><Back /></>;
}
createRoot(document.getElementById("root")).render(<StrictMode><AuthProvider><Router><ResearchProvider><Rooms /></ResearchProvider></Router></AuthProvider></StrictMode>);
