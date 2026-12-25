// The existing page of one book in the public sources, behind the book's own state: the reader of the printed book while it is open, its place on
// the shelf of the library while it is being prepared.
import React from "react";
import { useParams } from "react-router-dom";
import BookGate2029 from "../components/books2029/royal/BookGate2029.jsx";
import PublicLibraryContinuity2029Page from "./PublicLibraryContinuity2029Page.jsx";

export default function BookReader2029Page() { return <BookGate2029 slug={useParams().slug}><PublicLibraryContinuity2029Page kind="books" /></BookGate2029>; }
