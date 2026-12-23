// The review of the royal books: the real pages on the real frame, without a route in the product. Never imported by a product entry point.
import React, { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, MemoryRouter, useLocation } from "react-router-dom";
import { AuthProvider } from "../../src/lib/AuthContext.jsx";
import ResearchProvider from "../../src/lib/research/ResearchProvider.jsx";

const Museum = lazy(() => import("../../src/pages/AhavatRoyalBook2029Page.jsx")), Library = lazy(() => import("../../src/pages/RoyalLibrary2029Page.jsx"));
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
function Rooms() {
  const { pathname, search } = useLocation(), surface = new URLSearchParams(search).get("surface");
  if (pathname !== home || (surface && !surface.startsWith("books-royal"))) return <Outside to={`${pathname}${search}`} />;
  return <Suspense fallback={null}>{surface === "books-royal" ? <Museum /> : <Library />}</Suspense>;
}
createRoot(document.getElementById("root")).render(<StrictMode><AuthProvider><Router><ResearchProvider><Rooms /></ResearchProvider></Router></AuthProvider></StrictMode>);
