// A book opens and closes by its own state, the one that the shelf shows. While it is closed, every address inside it leads to its place on the
// shelf, where its name, its preparation and what is ready are shown. The pages wrap themselves, so that the router stays free of the books' data.
import React from "react";
import { Navigate } from "react-router-dom";
import { BOOK_REGISTRATIONS, bookProductId } from "../../../data/bookRegistrations2029.js";
import { useAuth } from "../../../lib/AuthContext.jsx";
import { useProducts2029 } from "../../../lib/useProducts2029.js";

export default function BookGate2029({ slug, children }) {
  const { isAdmin } = useAuth(), { products } = useProducts2029(BOOK_REGISTRATIONS);
  return isAdmin || products.find(item => item.id === bookProductId(slug))?.open ? children : <Navigate replace to={`/books?shelf=${slug}`} />;
}
