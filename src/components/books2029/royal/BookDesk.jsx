// What an admin meets at the address of a book. A book that is open is met exactly as every visitor meets it. A book that is still being prepared opens on
// the working desk, `?view=desk` opens the desk of any book, and `?view=reader` shows a book in preparation as its readers will meet it. The desk reads the record of the book in the site's tree: a book that has no record
// there yet is met at its place on the shelf, where what is ready and what is missing is written, and not at an empty desk.
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { bookDoor } from "../../../data/bookDoor.js";
import { getBookReaderManifest } from "../../../data/bookReader2029.js";
import { BOOK_REGISTRATIONS, bookProductId } from "../../../data/bookRegistrations2029.js";
import { useProducts2029 } from "../../../lib/useProducts2029.js";

export default function BookDesk({ slug, desk, children }) {
  const { search } = useLocation(), { products } = useProducts2029(BOOK_REGISTRATIONS), open = products.find(item => item.id === bookProductId(slug))?.open;
  const view = new URLSearchParams(search).get("view");
  if (view === "reader" || (open && view !== "desk")) return children;
  return getBookReaderManifest(slug)?.intake.registered === false ? <Navigate replace to={bookDoor(slug, false)} /> : desk;
}
