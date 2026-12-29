// One book on a shelf, the same in the library and in the Hall: its binding, under it the edge of the shelf, and whether it can be read.
// The edge is gilded under a book that is open. In the managing view (`manage`) it is gilded as far as the preparation has come, and the count is said.
// `to` makes it a door, `onPress` makes it a choice that opens beside it. Everything it shows comes from the record of the book and its state.
import React from "react";
import { Link } from "react-router-dom";
import { characterOf } from "../../../../data/royalLibrary2029.js";
import { progressWords } from "../../../products2029/ProductProgress2029.jsx";
import BookCover from "./BookCover.jsx";
import "./bookShelf.css";

export default function BookOnShelf({ book, product, waiting, signs, to, state, onPress, chosen, "data-action-id": action, beside, manage = false }) {
  const nature = characterOf(book), done = manage ? (product?.work.percent ?? 0) / 100 : product?.open ? 1 : 0, inner = <><BookCover name={nature.short || book.title} nature={nature} chapters={book.chapters} signs={signs} /><span className="src-say">{progressWords(product, waiting, manage)}</span></>;
  return <li className="src-book" data-open={product?.open || undefined} data-chosen={chosen || undefined} style={{ "--done": done }}>
    {to ? <Link data-action-id={action} to={to} state={state}>{inner}</Link> : <button type="button" data-action-id={action} aria-expanded={chosen} onClick={event => onPress(event.currentTarget)}>{inner}</button>}
    {beside}</li>;
}
