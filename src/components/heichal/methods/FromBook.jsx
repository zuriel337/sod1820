// Where a way of calculating comes from: the book, and the printed page where its author used it. Opened, it leads to that page.
import React from "react";
import { Link } from "react-router-dom";
import { METHODS } from "../../../lib/research/textMethods2029/study.js";

const LIGHT = { odd: "formula", breaks: "formula", sum: "census", versions: "compare" };
/** The method behind an id of a method, of a light of the palace or of a result. */
export const bookMethod = id => METHODS.find(m => m.id === (LIGHT[id] || id));
export default function FromBook({ id, short = false }) {
  const m = bookMethod(id); if (!m) return null;
  return <Link className="mt-book" to={`/book/ahavat-torah?page=${m.sheet}`} aria-label={`${m.title}: שיטה מתוך הספר אהבת תורה, עמוד ${m.sheet}. לפתיחת העמוד`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6C9.6 4.3 6.4 4 3 4.6V18.4C6.4 17.8 9.6 18.1 12 20C14.4 18.1 17.6 17.8 21 18.4V4.6C17.6 4 14.4 4.3 12 6ZM12 6V20" /></svg>{short ? `אהבת תורה, עמ׳ ${m.sheet}` : `מתוך הספר אהבת תורה, עמ׳ ${m.sheet}`}</Link>;
}
