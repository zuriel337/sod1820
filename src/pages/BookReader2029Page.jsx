// The page inside one book, behind the book's own state: its place on the shelf of the library while it is being prepared. A book whose words were
// prepared by parts is read in the royal rooms; any other book opens the reader of the printed book in the public sources, and the address of a part
// leads to the page where the part begins.
import React, { lazy, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import BookGate2029 from "../components/books2029/royal/BookGate2029.jsx";
import Sod2029Shell, { FrameState } from "../components/experience2029/Sod2029Shell.jsx";
import { bookPart, bookPlace } from "../data/bookIntake.js";
import { getBookReaderManifest } from "../data/bookReader2029.js";
import { applySeo } from "../lib/seo.js";

// Each way of reading is brought only for the book that is read by it: the reader of the printed book carries the whole public library with it.
const Part = lazy(() => import("./BookPartPage.jsx")), Printed = lazy(() => import("./PublicLibraryContinuity2029Page.jsx"));
function PartAddress({ book, slug, place }) {
  const part = bookPart(book, place);
  useEffect(() => { if (!part) applySeo({ title: "אין מקום כזה בספר", description: "הכתובת אינה מובילה למקום בספר.", path: `/book/${slug}`, noindex: true }); }, [part, slug]);
  return part ? <Navigate replace to={bookPlace(book, part.from).href} />
    : <Sod2029Shell surface="books" introVariant="none" title={book?.title || "היכל הספרים"}><FrameState kind="empty" title="אין מקום כזה בספר"><p>ייתכן שהקישור נקטע. כל החלקים מופיעים בתוכן הספר.</p><Link data-action-id="book.contents" className="sod29-action" to={book ? `/book/${slug}#contents` : "/books"}>{book ? "לתוכן הספר" : "להיכל הספרים"}</Link></FrameState></Sod2029Shell>;
}
export default function BookReader2029Page() {
  const { slug, "*": rest = "" } = useParams(), place = rest.replace(/\/$/, ""), book = getBookReaderManifest(slug);
  return <BookGate2029 slug={slug}>{book?.intake?.parts ? <Part book={book} place={place} /> : place ? <PartAddress {...{ book, slug, place }} /> : <Printed kind="books" />}</BookGate2029>;
}
