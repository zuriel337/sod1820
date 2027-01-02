// Review only: how a book will meet its reader on the day it is opened. The page is the product's own (BookEntrancePage.jsx); the book itself stays closed
// on the site, so the review says so, and a place inside the book opens as its printed page over the room.
import React, { lazy, Suspense, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BookEntrance } from "../../../src/pages/BookEntrancePage.jsx";

const RoyalSource2029 = lazy(() => import("../../../src/components/books2029/royal/RoyalSource2029.jsx"));
export default function BookDemo() {
  const { slug } = useParams(), go = useNavigate(), [page, setPage] = useState(null);
  const inside = event => { const href = event.target.closest?.("a[href]")?.getAttribute("href") || "", at = new RegExp(`/book/${slug}\\?page=(\\d+)`).exec(decodeURIComponent(href)); if (!at || event.target.closest("dialog")) return; event.preventDefault(); event.stopPropagation(); setPage(Number(at[1])); };
  return <div onClickCapture={inside}><BookEntrance key={slug} slug={slug} />
    <button type="button" className="rw-back" onClick={() => go(`/books?shelf=${slug}`)}>הדגמה: הספר עדיין בהכנה. לחזור למדף</button>
    {page && <Suspense fallback={null}><RoyalSource2029 slug={slug} page={page} onClose={() => setPage(null)} /></Suspense>}</div>;
}
