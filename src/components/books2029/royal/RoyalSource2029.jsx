import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { getBookReaderManifest } from "../../../data/bookReader2029.js";

const Page = lazy(() => import("../BookPdfPage2029.jsx"));
// The scan of the 1905 book, one page at a time, over the room that asked for it. The full reader stays the existing system page.
export default function RoyalSource2029({ page, onClose }) {
  const dialog = useRef(null), manifest = getBookReaderManifest("ahavat-torah"), [now, setNow] = useState(page), [near, setNear] = useState(false);
  useEffect(() => { const node = dialog.current, from = document.activeElement; node.showModal(); return () => { if (node.open) node.close(); if (from?.isConnected) from.focus({ preventScroll: true }); }; }, []);
  useEffect(() => { setNow(page); }, [page]);
  const turn = by => setNow(value => Math.max(1, Math.min(manifest.pdfPages, value + by)));
  return <dialog ref={dialog} className="arb29-source" aria-labelledby="arb29-source-title" onClose={() => { if (!dialog.current?.open) onClose(); }} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <header><h2 id="arb29-source-title" className="arb29-display">עמוד {now} בסריקה</h2>
      <div><button type="button" onClick={() => turn(-1)} disabled={now === 1}>הקודם</button><button type="button" onClick={() => turn(1)} disabled={now === manifest.pdfPages}>הבא</button><button type="button" aria-pressed={near} onClick={() => setNear(!near)}>{near ? "להקטין" : "להגדיל"}</button><a href={`/2029/control?surface=ahavat-torah-system&page=${now}`}>לקורא המלא</a><button type="button" autoFocus onClick={onClose}>סגירה</button></div></header>
    <div className="arb29-leaf" data-near={near || undefined}><div data-book-pdf-frame><Suspense fallback={<p className="arb29-wait" role="status">פותחים את הספר…</p>}><Page manifest={manifest} page={now} selectionKey={`museum-${now}`} /></Suspense></div></div>
    <p>אהבת תורה, קראקא תרס״ה (1905). הצילום מ־HebrewBooks, ספר 5635.</p>
  </dialog>;
}
