// The public address of the books: which page answers. Every link that names a place inside a book keeps opening the existing reader there.
//   /books                          the library            /books?q=…                 the existing search in the public sources
//   /book/ahavat-torah              the entrance           /book/ahavat-torah?page=…  the existing reader, at that place
//   /book/ahavat-torah/<part>       one part of the book   /book/ahavat-torah/museum  the research rooms
import React, { lazy } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { ahavatPart, isAhavatEntrance } from "../data/ahavatParts2029.js";
import { BOOK_REGISTRATIONS, bookProductId } from "../data/bookRegistrations2029.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { useProducts2029 } from "../lib/useProducts2029.js";

const Library = lazy(() => import("./RoyalLibrary2029Page.jsx")), Entrance = lazy(() => import("./AhavatEntrance2029Page.jsx")), Part = lazy(() => import("./AhavatPart2029Page.jsx"));
const Museum = lazy(() => import("./AhavatRoyalBook2029Page.jsx")), Reader = lazy(() => import("./PublicLibraryContinuity2029Page.jsx"));
export default function RoyalBooks2029Page() {
  const { slug, part } = useParams(), { search, hash } = useLocation();
  if (!slug) return new URLSearchParams(search).has("q") ? <Reader kind="books" /> : <Library />;
  return <Book {...{ part, search, hash }} />;
}
// The book opens and closes by its own state, the one that the shelf shows. While it is closed, every address inside it leads to its place on the shelf,
// where its name, its preparation and what is ready are shown.
function Book({ part, search, hash }) {
  const { isAdmin } = useAuth(), { products } = useProducts2029(BOOK_REGISTRATIONS), state = products.find(item => item.id === bookProductId("ahavat-torah"));
  if (!isAdmin && !state?.open) return <Navigate replace to="/books?shelf=ahavat-torah" />;
  if (part === "museum") return <Museum />;
  if (part) return <Part key={part} part={ahavatPart(part)} />;
  return isAhavatEntrance(search, hash) ? <Entrance /> : <Reader kind="books" />;
}
