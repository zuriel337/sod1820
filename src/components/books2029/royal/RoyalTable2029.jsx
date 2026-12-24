import React from "react";
import { BOOKS, number } from "./torahRoom2029.js";
import { authorSays, label } from "./museumModel2029.js";

// The same selection as numbers: one row per portion, for reading, comparing and copying.
export default function RoyalTable2029({ room, marks, parasha, go }) {
  const says = authorSays(room, marks.subject);
  return <div className="arb29-table" tabIndex={0} role="region" aria-label={`${label(marks.subject)} לפי פרשה`}><table><caption>{label(marks.subject)}, פרשה אחר פרשה</caption>
    <thead><tr><th scope="col">פרשה</th><th scope="col">בטקסט</th>{says?.rows && <th scope="col">בספר</th>}<th scope="col">לאלף אותיות</th></tr></thead>
    {BOOKS.map((book, b) => <tbody key={book}><tr className="arb29-book-row"><th scope="rowgroup" colSpan={says?.rows ? 4 : 3}>{book}</th></tr>{room.parashot.map((p, i) => (p.book !== b ? null : <tr key={p.name} data-on={i === parasha || undefined}><th scope="row"><button type="button" className="arb29-row" onClick={() => go({ at: room.starts[p.from] })}>{p.name}</button></th><td>{number(marks.perParasha[i])}</td>{says?.rows && <td data-apart={says.rows[i] !== marks.perParasha[i] || undefined}>{number(says.rows[i])}</td>}<td>{(marks.perParasha[i] / p.letters * 1000).toLocaleString("he-IL", { maximumFractionDigits: 1 })}</td></tr>))}</tbody>)}</table></div>;
}
