// The public address of the books: which page answers. The router holds the lock of the books and keeps one short line for all of this, because
// every page of the site reads the router. Every link that names a place inside a book keeps opening the existing reader there.
//   /books                          the library            /books?q=…                 the existing search in the public sources
//   /books?view=desk                the owner's desk: the existing working screen of the books, for an admin only
//   /book/ahavat-torah              the entrance           /book/ahavat-torah?page=…  the existing reader, at that place
//   /book/ahavat-torah/<part>       one part of the book   /book/ahavat-torah/museum  the research rooms
//   /book/<any other book>          its place on the shelf while it is being prepared, its page in the public sources once it is open
import React, { lazy } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ahavatPart, isAhavatEntrance } from "../data/ahavatParts2029.js";
import { useAuth } from "../lib/AuthContext.jsx";

const Library = lazy(() => import("./RoyalLibrary2029Page.jsx")), Entrance = lazy(() => import("./AhavatEntrance2029Page.jsx")), Part = lazy(() => import("./AhavatPart2029Page.jsx"));
const Museum = lazy(() => import("./AhavatRoyalBook2029Page.jsx")), Reader = lazy(() => import("./BookReader2029Page.jsx"));
const Search = lazy(() => import("./PublicLibraryContinuity2029Page.jsx")), Desk = lazy(() => import("./Books2029Page.jsx"));

export default function RoyalBooks2029Page() {
  const { slug, "*": place = "" } = useParams(), part = place.replace(/\/$/, ""), { search, hash } = useLocation(), { isAdmin, loading } = useAuth();
  if (!slug) return search === "?view=desk" && isAdmin && !loading ? <Desk /> : new URLSearchParams(search).has("q") ? <Search kind="books" /> : <Library />;
  // Every page of the book stands behind the book's own state (BookGate2029).
  if (slug !== "ahavat-torah") return <Reader />;
  if (part === "museum") return <Museum />;
  if (part) return <Part key={part} part={ahavatPart(part)} />;
  return isAhavatEntrance(search, hash) ? <Entrance /> : <Reader />;
}
