// A page of the print inside the reading, in the size of the column. It is read only when the reader comes near it and let go when it is far, and its
// place is kept from the first frame by the shape of the page (`intake.leaf`), so nothing moves. A touch opens the same page large, with its turning.
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { pageWitness } from "../../../data/bookIntake.js";
import WaitingLine from "../../WaitingLine.jsx";

const Page = lazy(() => import("../BookPdfPage2029.jsx"));
export default function PrintLeaf({ book, page, open }) {
  const frame = useRef(null), [near, setNear] = useState(false);
  useEffect(() => { const watch = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "50% 0px" }); watch.observe(frame.current); return () => watch.disconnect(); }, []);
  return <div ref={frame} className="bkp-leaf" style={{ aspectRatio: book.intake.leaf }}>
    <div data-book-pdf-frame inert>{near && <Suspense fallback={<WaitingLine className="arb29-wait">פותחים את העמוד…</WaitingLine>}><Page manifest={book} page={page} selectionKey={`leaf-${book.slug}-${page}`} /></Suspense>}</div>
    <button type="button" data-action-id="book.leaf" onClick={() => open(page)} aria-label={`עמוד ${page} ${pageWitness(book)}, לפתוח בגדול`}><span className="r29-btn" aria-hidden="true">להגדיל</span></button>
  </div>;
}
