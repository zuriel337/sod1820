// The review of the royal books: the real pages on the real frame, without a route in the product. Never imported by a product entry point.
import React, { lazy, StrictMode, Suspense, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { light as lamp } from "./lamp.js";
import "./walk/back.css";
import { AuthProvider } from "../../src/lib/AuthContext.jsx";
import ResearchProvider from "../../src/lib/research/ResearchProvider.jsx";
import { setThemePreset, useThemePreset } from "../../src/lib/themePreset2029.js";

const Museum = lazy(() => import("../../src/pages/AhavatRoyalBook2029Page.jsx")), Library = lazy(() => import("../../src/pages/RoyalLibrary2029Page.jsx"));
const Walk = lazy(() => import("./walk/Walk.jsx")), Models = lazy(() => import("./walk/Models.jsx")), Index = lazy(() => import("./walk/Index.jsx")), Gates = lazy(() => import("./walk/Gates.jsx")), World = lazy(() => import("./world/World.jsx"));
const STUDIES = { "books-royal-walk": Walk, "books-royal-models": Models, "books-royal-index": Index, "books-royal-gates": Gates, "books-royal-world": World };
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
// What an address of the site is, in the reader's words.
const KINDS = [[/^\/(2029\/)?number\/([^/?#]+)/, m => `דף המספר ${Number(m[2]) ? Number(m[2]).toLocaleString("he-IL") : decodeURIComponent(m[2])}`], [/^\/topic\//, () => "עמוד הנושא"], [/^\/world/, () => "העולם"], [/^\/(codes?|cipher|els)\b/, () => "הצופן התנ״כי"], [/^\/gematria/, () => "המחשבון"], [/^\/community\/researcher\//, () => "עמוד החוקר"], [/^\/(post|2029\/post)/, () => "הפוסט"], [/^\/book/, () => "הספר"]];
const nameOf = path => { for (const [test, say] of KINDS) { const m = path.match(test); if (m) return say(m); } return null; };
const HERE = { "books-royal-walk": "המעבר", "books-royal-world": "העולם שמחוץ לספר", "books-royal-models": "ההדגמה", "books-royal-index": "כל המחקרים", "books-royal-gates": "החלופות", "books-royal": "אהבת תורה", "books-royal-hall": "היכל הספרים" };
const surfaceOf = search => new URLSearchParams(search).get("surface") || "books-royal-walk";
// The page itself lives on the site. The way back is the exact place that was left, with everything that was open in it.
function Outside({ to, from }) {
  const go = useNavigate(), kind = nameOf(to), title = useRef(null); useEffect(() => { title.current?.focus(); }, []);
  return <main dir="rtl" className="rw-out"><h1 ref={title} tabIndex={-1}>{kind ? `כאן נפתח ${kind}` : "מכאן ממשיכים באתר"}</h1><p>העמוד הזה כבר קיים ב־SOD1820. הוא אמיתי ולא הועתק לתצוגה הזו.</p>
    <a className="rw-out-go" href={`https://sod1820.co.il${to}`} target="_blank" rel="noreferrer">לפתוח באתר החי</a>
    {from ? <button type="button" onClick={() => go(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg>חזרה אל {HERE[surfaceOf(from)]}</button> : <Link to={`${home}?surface=books-royal-walk`}>אל המעבר</Link>}</main>;
}
// The studies stand outside the product's frame; the pages they lead to are the real ones, with one way back to the study that led here.
const Back = ({ study }) => <Link className="rw-back" to={`${home}${study || "?surface=books-royal-walk"}`} state={study ? { returned: true } : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg>חזרה אל {HERE[surfaceOf(study || "")]}</Link>;
function Rooms() {
  const go = useNavigate(), { pathname, search } = useLocation(), light = useThemePreset(), surface = new URLSearchParams(search).get("surface") || "books-royal-walk", Study = STUDIES[surface];
  const before = useRef(surface), came = STUDIES[before.current] && surface === "books-royal" && /[?&]lens=/.test(search); useEffect(() => { before.current = surface; }, [surface]);
  const inside = pathname === home && surface.startsWith("books-royal"), left = useRef(null), study = useRef(null); useEffect(() => { if (inside) left.current = search; if (inside && Study) study.current = search; });
  // A plain address of the site has no file here: it gets the same "continue on the site" page as a router link.
  useEffect(() => { const on = event => { const href = event.target.closest?.("a[href^='/']")?.getAttribute("href"); if (!href || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey) return; event.preventDefault(); go(href); }; window.addEventListener("click", on); return () => window.removeEventListener("click", on); }, [go]);
  // Coming from a study to a named lens, the page opens at that lens.
  useEffect(() => { if (!came) return undefined; let tries = 0; const wait = setInterval(() => { const title = document.getElementById("arb29-stage-title"); if (title) { clearInterval(wait); window.scrollTo({ top: title.getBoundingClientRect().top + window.scrollY - 130 }); } else if (++tries > 80) clearInterval(wait); }, 100); return () => clearInterval(wait); }, [surface]); // eslint-disable-line
  lamp(light);
  if (!inside) return <Outside to={`${pathname}${search}`} from={left.current} />;
  if (Study) return <Suspense fallback={null}><Study {...{ light, setLight: setThemePreset, search }} /></Suspense>;
  return <><Suspense fallback={null}>{surface === "books-royal" ? <Museum /> : <Library />}</Suspense><Back study={study.current} /></>;
}
createRoot(document.getElementById("root")).render(<StrictMode><AuthProvider><Router><ResearchProvider><Rooms /></ResearchProvider></Router></AuthProvider></StrictMode>);
