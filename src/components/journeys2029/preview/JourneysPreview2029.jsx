import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import JourneysApp2029 from "../JourneysApp2029.jsx";
import { createLocalJourneyStore } from "../../../lib/journeys2029/journeyStore2029.js";
import { createJourneyEngine } from "../../../lib/journeys2029/journeyEngine2029.js";
import { FLAGSHIP_1237, flagship1237Stations } from "../../../lib/journeys2029/journey1237Draft2029.js";
import { createPreviewSources } from "./previewSources2029.js";
import "./preview.css";

// The private phone preview of the Royal Journeys studio (337). Not part of the product bundle: a separate entry built
// into one self-contained page. Everything saves on this device only (sandbox store); nothing reaches the site.
// The viewer's frame may refuse storage: then the preview keeps everything in memory for this visit.
function deviceStorage() {
  try { const k = "sod1820.journeys.probe"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return localStorage; }
  catch { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
}
const store = createLocalJourneyStore({ storage: deviceStorage() });
const sources = createPreviewSources();
const engine = createJourneyEngine(sources);

async function seed() {
  const list = await store.list();
  if (list.items.length) return;
  const j = await store.create({ title: FLAGSHIP_1237.title, kind: "research", house: FLAGSHIP_1237.house, stations: flagship1237Stations() });
  if (j.ok) await store.publish(j.path_id, j.revision_no, { title: FLAGSHIP_1237.title, summary: FLAGSHIP_1237.summary, library: true });
}

// The route lives in the page (the frame passes only a plain #name to the address bar); the browser's Back still works where history is allowed.
const pathFromState = () => (typeof history.state?.j29 === "string" ? history.state.j29 : "/journeys");
const remember = (to, replace) => { try { history[replace ? "replaceState" : "pushState"]({ j29: to }, ""); } catch { /* history refused by the frame */ } };

function Preview() {
  const [path, setPath] = useState(pathFromState());
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState(null), [asking, setAsking] = useState(false);
  useEffect(() => { seed().then(() => setReady(true)); const on = () => { setPath(pathFromState()); window.scrollTo(0, 0); }; addEventListener("popstate", on); return () => removeEventListener("popstate", on); }, []);
  const go = useCallback((to, opts) => { remember(to, opts?.replace); setPath(to); window.scrollTo(0, 0); }, []);
  // Links inside the journeys (href="/journeys/...") stay inside the preview; links to other site pages say where they lead.
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest?.("a[href]"); if (!a) return;
      const href = a.getAttribute("href");
      if (href.startsWith("/journeys")) { e.preventDefault(); go(href); }
      else if (href.startsWith("/")) { e.preventDefault(); setNotice(`באתר הקישור הזה פותח את ${decodeURIComponent(href)}. בפריוויו הפרטי הוא נשאר בדף.`); }
    };
    document.addEventListener("click", onClick); return () => document.removeEventListener("click", onClick);
  }, [go]);
  const reset = async () => { store.reset(); setAsking(false); setReady(false); await seed(); go("/journeys", { replace: true }); setReady(true); };
  const nav = useMemo(() => [["/journeys", "ספרייה"], ["/journeys/mine", "המסעות שלי"], ["/journeys/studio/new", "מסע חדש"]], []);
  return <div className="jp">
    <header className="jp-top">
      <b className="jp-brand">מסעות · פריוויו פרטי</b>
      <nav className="jp-nav" aria-label="ניווט בפריוויו">{nav.map(([to, l]) => <button key={to} type="button" aria-current={path === to ? "page" : undefined} onClick={() => go(to)}>{l}</button>)}</nav>
    </header>
    {notice ? <p className="jp-notice" role="status"><span>{notice}</span><button type="button" className="j29-btn" data-kind="quiet" onClick={() => setNotice(null)}>סגירה</button></p> : null}
    {ready ? <JourneysApp2029 pathname={path} go={go} store={store} engine={engine} sources={sources} signedIn sandbox /> : null}
    <footer className="jp-foot">
      <p>פריוויו לקבלה בלבד. הערכים מחושבים בטבלאות האותיות של האתר; בייצור הם יגיעו ממנוע הגימטריה הקנוני. שוויונות וטופיקים: צילום קריאה בלבד של המסד מ־24.12.2026. אין כאן חיבור לאתר, למסד או לחשבון.</p>
      {asking ? <span className="j29-actions"><span>למחוק את מה שנשמר בפריוויו ולהתחיל מחדש?</span>
        <button type="button" className="j29-btn" data-kind="primary" onClick={reset}>איפוס</button>
        <button type="button" className="j29-btn" data-kind="quiet" onClick={() => setAsking(false)}>ביטול</button></span>
        : <button type="button" className="j29-btn" data-kind="quiet" onClick={() => setAsking(true)}>איפוס הפריוויו</button>}
    </footer>
  </div>;
}

createRoot(document.getElementById("root")).render(<Preview />);
