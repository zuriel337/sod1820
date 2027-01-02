// The public address of the books: which page answers. The router holds the lock of the books and keeps one short line for all of this, because
// every page of the site reads the router. Every link that names a place inside a book keeps opening the existing reader there.
//   /books                          the library            /books?q=…                 the existing search in the public sources
//   /books?view=desk                the owner's desk: the existing working screen of the books, for an admin only
//   /book/ahavat-torah              the entrance           /book/ahavat-torah?page=…  the existing reader, at that place
//   /book/ahavat-torah/<part>       one part of the book   /book/ahavat-torah/museum  the research rooms
//   /book/<any other book>          the entrance of the book once it is open (?page=… the reader), its place on the shelf while it is being prepared
//   /book/<any other book>/<part>   the same part, by the name it has in the contents of the book (BookReader2029Page)
// An admin gets the same pages. The desk of one book (`desk`, which the router brings behind its own lock) opens for a book that is still being prepared
// and by ?view=desk (BookDesk); a part inside a book is a page of the book for an admin as well. A book that has pages of its own is written in OWN, and nothing here asks for a book by its name.
import React, { lazy } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ahavatPart } from "../data/ahavatParts2029.js";
import { isBookEntrance } from "../data/bookDoor.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { useLiveShare2029 } from "../lib/community/useLiveShare2029.js";

const Library = lazy(() => import("./RoyalLibrary2029Page.jsx")), Entrance = lazy(() => import("./AhavatEntrance2029Page.jsx")), Part = lazy(() => import("./AhavatPart2029Page.jsx"));
const Museum = lazy(() => import("./AhavatRoyalBook2029Page.jsx"));
// The address of a part says already which page will be read, so that page is asked for together with its gate and not after it.
const Reader = lazy(() => { if (/^\/book\/[^/]+\/./.test(location.pathname)) void import("./BookPartPage.jsx"); return import("./BookReader2029Page.jsx"); });
const AnyEntrance = lazy(() => import("./BookEntrancePage.jsx")), DeskOfBook = lazy(() => import("../components/books2029/royal/BookDesk.jsx"));
const Search = lazy(() => import("./PublicLibraryContinuity2029Page.jsx")), Desk = lazy(() => import("./Books2029Page.jsx"));

const OWN = { "ahavat-torah": { Entrance, rooms: { museum: Museum }, Part, part: ahavatPart } };

export default function RoyalBooks2029Page({ desk = null }) {
  const { slug, "*": place = "" } = useParams(), part = place.replace(/\/$/, ""), { search, hash } = useLocation(), { isAdmin, loading } = useAuth();
  useLiveShare2029("book_open", part ? null : slug); // the server shows only books listed as public
  if (!slug) return search === "?view=desk" && isAdmin && !loading ? <Desk /> : new URLSearchParams(search).has("q") ? <Search kind="books" /> : <Library />;
  // Every page of the book stands behind the book's own state (BookGate2029).
  const own = OWN[slug], Room = own?.rooms[part], Door = own?.Entrance || AnyEntrance;
  const page = Room ? <Room /> : own && part ? <own.Part key={part} part={own.part(part)} /> : !part && isBookEntrance(search, hash) ? <Door /> : <Reader />;
  if (part) return page;
  return desk && isAdmin && !loading ? <DeskOfBook {...{ slug, desk }}>{page}</DeskOfBook> : page;
}
