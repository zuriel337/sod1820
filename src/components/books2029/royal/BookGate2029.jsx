// A book opens and closes by its own state, the one that the shelf shows. While it is closed, every address inside it leads to its place on the
// shelf, where its name, its preparation and what is ready are shown. The pages wrap themselves, so that the router stays free of the books' data.
// A slug that is not a registered book is left to the page inside, which asks the public sources and says so when there is nothing.
// A closed book is moved to its shelf only after the live state and the visitor's own identity have answered.
import React from "react";
import { Navigate } from "react-router-dom";
import { BOOK_REGISTRATIONS, bookProductId } from "../../../data/bookRegistrations2029.js";
import { useAuth } from "../../../lib/AuthContext.jsx";
import { useProducts2029 } from "../../../lib/useProducts2029.js";
import CanonicalProgress from "../../CanonicalProgress.jsx";
import Sod2029Shell from "../../experience2029/Sod2029Shell.jsx";

export default function BookGate2029({ slug, children }) {
  const { isAdmin, loading } = useAuth(), { products, loading: asking } = useProducts2029(BOOK_REGISTRATIONS), book = products.find(item => item.id === bookProductId(slug));
  if (isAdmin || !book || book.open) return children;
  return loading || asking ? <Sod2029Shell wide surface="books" introVariant="none" title="היכל הספרים"><CanonicalProgress compact title={`מחפש את ${book.title} על המדף`} /></Sod2029Shell>
    : <Navigate replace to={`/books?shelf=${slug}`} />;
}
