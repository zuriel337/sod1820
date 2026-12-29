// PRIVATE PREVIEW ONLY. This file lives on a branch that is never merged. It passes invented sample Posts, one change after the other, through the real
// entrance and the real rule (dimensionFiveRooms.js), so the automatic update can be seen working. Nothing is read from the site's Posts and nothing is written.
import React, { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { dimensionFiveVideos } from "../../lib/research/dimensionFiveRooms.js";
import { bodies, steps, base } from "../../../test/fixtures/dimension-five-337.mjs";
import DimensionFiveEntrance from "./DimensionFiveEntrance.jsx";

const PAGE = "/2029/posts?series=dimension-five&demo=1";
const all = [...steps, { key: "chapters", what: "הפרקים של מעבר לכוכבים, לפי הסדר", rows: base, room: "universe-chapters" }, { key: "two", what: "שני סרטונים בפוסט אחד, כל אחד עם קישור משלו", rows: base, room: "connection" }];
const sky = seed => { const a = seed * 47 % 360, b = (a + 60) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${a} 55% 18%)"/><stop offset="1" stop-color="hsl(${b} 60% 52%)"/></linearGradient></defs><rect width="960" height="540" fill="url(#g)"/><circle cx="${300 + seed * 37 % 380}" cy="170" r="52" fill="hsl(${b} 80% 82%)"/><path d="M0 430Q240 330 480 420T960 400V540H0Z" fill="hsl(${a} 40% 14%)"/></svg>`)}`; };

export default function DimensionFiveDemo() {
  const [at, setAt] = useState(0), step = all[at], go = useNavigate();
  const load = useCallback(async () => {
    const rows = step.rows.filter(row => !row.tags.includes("טיוטה")); // the server never sends a draft to a reader
    return dimensionFiveVideos(rows, bodies(rows)).map(item => ({ ...item, image: sky(Number(item.postId) % 1000 + item.part * 5), small: sky(Number(item.postId) % 1000 + item.part * 5) }));
  }, [step]);
  const show = next => { setAt(next); go(PAGE, { replace: true, preventScrollReset: true }); };
  // Rooms are places on this page, and in the demonstration they keep its address. A card has no real Post behind it.
  const stay = event => { const link = event.target.closest("a"); if (!link || link.dataset.demo) return; event.preventDefault(); event.stopPropagation();
    if (link.dataset.dimensionFiveCard) return; const hash = link.hash; go(`${PAGE}${hash}`, { replace: true, preventScrollReset: true }); };
  return <div onClickCapture={stay} data-dimension-five-demo={step.key}>
    <div className="r29" style={{ display: "grid", gap: 10, justifyItems: "center", textAlign: "center", padding: "4px 0 22px" }}>
      <strong style={{ fontSize: 20 }}>הדגמת עדכון אוטומטי · {at + 1} מתוך {all.length}</strong>
      <span aria-live="polite" style={{ minBlockSize: "3em", fontSize: 17 }}>{step.what}</span>
      <span className="r29-btn-group" style={{ inlineSize: "min(100%,420px)" }}>
        <button type="button" className="r29-btn" disabled={!at} onClick={() => show(at - 1)}>→ הקודם</button>
        <button type="button" className="r29-btn is-gold" disabled={at === all.length - 1} onClick={() => show(at + 1)}>השינוי הבא ←</button></span>
      {step.room ? <Link data-demo="1" className="r29-btn is-quiet" to={`${PAGE}#dim5-${step.room}`} replace preventScrollReset>לחדר שבו הוא עומד</Link> : null}
      <small>פוסטים מומצאים בלבד. <Link data-demo="1" to="/2029/posts?series=dimension-five">לכניסה עם הסרטונים האמיתיים</Link></small>
    </div>
    <DimensionFiveEntrance key={step.key} load={load} />
  </div>;
}
