// The two small things the palace and the chapter behind its window share: a clock that says what is being done, and the choice of a place in the Tanakh.
import React, { useEffect, useState } from "react";
import { numeral } from "../../../lib/research/textMethods2029/model.js";
import { BOOKS, chapterOf } from "../../../lib/research/textMethods2029/palace.js";

export function Clock({ children }) { const [s, set] = useState(0); useEffect(() => { const t = setInterval(() => set(x => x + 1), 1000); return () => clearInterval(t); }, []); return <p className="pa-wait" role="status"><i aria-hidden="true" />{children}{s > 0 && `, ${s} שנ׳`}</p>; }

/** Book, chapter and verse, for whoever knows where to go. Without a chapter it offers the books alone. */
export function Picker({ at, verse = -1, count = 0, pick }) {
  const { book, chapter } = at >= 0 ? chapterOf(at) : {};
  return <div className="ch-pick" role="group" aria-label="בחירת ספר, פרק ופסוק"><label><span>ספר</span><select value={book ? book.b : ""} onChange={e => e.target.value !== "" && pick(BOOKS[e.target.value].from, -1)}>{!book && <option value="">בחרו ספר</option>}{BOOKS.map(b => <option key={b.b} value={b.b}>{b.title}</option>)}</select></label>
    {book && <label><span>פרק</span><select value={chapter} onChange={e => pick(book.from + Number(e.target.value) - 1, -1)}>{Array.from({ length: book.chapters }, (_, i) => <option key={i} value={i + 1}>{numeral(i + 1)}</option>)}</select></label>}
    {count > 0 && <label><span>פסוק</span><select value={verse} onChange={e => pick(at, Number(e.target.value))}><option value={-1}>כל הפרק</option>{Array.from({ length: count }, (_, i) => <option key={i} value={i}>{numeral(i + 1)}</option>)}</select></label>}</div>;
}
