import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import StepArrow2029 from "../../experience2029/StepArrow2029.jsx";
import { getBookReaderManifest } from "../../../data/bookReader2029.js";
import { bookPlace } from "../../../data/bookIntake.js";
import EditionLine from "../EditionLine.jsx";
import WaitingLine from "../../WaitingLine.jsx";

const Page = lazy(() => import("../BookPdfPage2029.jsx"));
// `beside`: words that are compared with the page. On a wide screen they stand beside it, and on a phone before it.
// The scan of a book, one page at a time, over the room that asked for it: the museum and the library open the same one. The full reader stays the existing system page.
export default function RoyalSource2029({ page, onClose, slug = "ahavat-torah", beside = null }) {
  const dialog = useRef(null), manifest = getBookReaderManifest(slug), { edition, printed: numbered } = manifest.intake, [now, setNow] = useState(page), [near, setNear] = useState(false);
  useEffect(() => { const node = dialog.current, from = document.activeElement; node.showModal(); return () => { if (node.open) node.close(); if (from?.isConnected) from.focus({ preventScroll: true }); }; }, []);
  useEffect(() => { setNow(page); }, [page]);
  const turn = by => setNow(value => Math.max(1, Math.min(manifest.pdfPages, value + by)));
  const place = bookPlace(manifest, now);
  const inPrint = numbered.length > 0 && <small>{place.printed ? `בדפוס: ${place.printed}` : "\u00a0"}</small>;
  const leaf = <div className="arb29-leaf" data-near={near || undefined}><div data-book-pdf-frame><Suspense fallback={<WaitingLine className="arb29-wait">פותחים את הספר…</WaitingLine>}><Page manifest={manifest} page={now} selectionKey={`museum-${slug}-${now}`} /></Suspense></div></div>;
  return <dialog ref={dialog} className="arb29-source" data-beside={beside ? "" : undefined} aria-labelledby="arb29-source-title" onClose={() => { if (!dialog.current?.open) onClose(); }} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <header>{manifest.intake?.edition.typed ? <h2 id="arb29-source-title" className="arb29-display">{manifest.title}, עמוד {now} במהדורה{inPrint}</h2>
      : <h2 id="arb29-source-title" className="arb29-display">{manifest.title}, עמוד {now} בסריקה{inPrint}</h2>}
      <div><button type="button" className="r29-btn" onClick={() => turn(-1)} disabled={now === 1}><StepArrow2029 to="previous" /> הקודם</button><button type="button" className="r29-btn" onClick={() => turn(1)} disabled={now === manifest.pdfPages}>הבא <StepArrow2029 to="next" /></button><button type="button" className="r29-btn" aria-pressed={near} onClick={() => setNear(!near)}>{near ? "להקטין" : "להגדיל"}</button><a className="r29-btn" href={place.href}>לקורא המלא</a><button type="button" className="r29-btn" autoFocus onClick={onClose}>סגירה</button></div></header>
    {beside ? <div className="arb29-compare"><section className="arb29-words" tabIndex={0} aria-label="הנוסח שבדף הקריאה">{beside}</section>{leaf}</div> : leaf}
    <p>{manifest.title}. {manifest.author}. <EditionLine edition={edition} /></p>
  </dialog>;
}
