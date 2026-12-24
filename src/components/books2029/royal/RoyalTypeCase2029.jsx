import React, { useEffect, useMemo, useRef, useState } from "react";
import { BOOKS, number } from "./torahRoom2029.js";
import { authorSays, label } from "./museumModel2029.js";
import { typeCaseLayout } from "./typeCaseLayout2029.js";

export default function RoyalTypeCase2029({ room, subject, marks, parasha, go, rule, silent, onSilent, onSource }) {
  const box = useRef(null), [size, setSize] = useState(null);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    watch.observe(box.current); return () => watch.disconnect();
  }, []);
  const items = useMemo(() => room.forms.map((name, index) => ({ name, index, count: room.parashot.reduce((sum, p) => sum + p.counts[index], 0) })), [room]);
  const cells = useMemo(() => (size ? typeCaseLayout(items, size.w, size.h) : []), [items, size]);
  const isShin = subject === "שׁ" || subject === "שׂ", says = authorSays(room, subject), what = label(subject);
  const shift = i => (silent && isShin ? (subject === "שׂ" ? 1 : -1) * rule.perParasha[i] : 0);
  const rows = room.parashot.map((p, i) => ({ name: p.name, book: p.book, from: p.from, text: marks.perParasha[i] + shift(i), author: says?.rows?.[i] ?? null }));
  const most = Math.max(1, ...rows.map(row => row.text)), same = rows.filter(row => row.author === row.text).length, apart = rows.filter(row => row.author != null && row.author !== row.text);
  const total = rows.reduce((sum, row) => sum + row.text, 0), top = rows.find(row => row.text === most);
  const jump = event => { const bar = event.target.closest("[data-p]"); if (bar) go({ at: room.starts[room.parashot[Number(bar.dataset.p)].from] }); };
  return <div className="arb29-case-room">
    <p className="arb29-lead" aria-live="polite">{what} בתורה: <b>{number(total)}</b> פעמים{silent && isShin ? " לפי כלל יששכר" : ""}. {says?.rows ? `ב־${same} מתוך 54 הפרשיות המניין שבספר זהה לטקסט. ` : ""}{top ? `הכי הרבה בפרשת ${top.name}: ${number(most)}.` : ""}</p>
    <div className="arb29-case" ref={box} role="group" aria-label="תיבת הסדר, 28 צורות האות. גודל התא הוא שכיחות האות בתורה">
      {cells.map(cell => { const roomy = cell.w > 62 && cell.h > 62; return <button type="button" key={cell.name} aria-pressed={cell.name === subject} aria-label={`${cell.name}, ${number(cell.count)} פעמים בתורה`} onClick={() => go({ subject: cell.name })}
        style={{ insetInlineStart: cell.x + 1, top: cell.y + 1, width: cell.w - 2, height: cell.h - 2, "--glyph": `${Math.min(cell.w * .8, (cell.h - (roomy ? 22 : 0)) * (/[ךןףץקל]/.test(cell.name) ? .72 : .86))}px` }} data-roomy={roomy || undefined}>
        <i aria-hidden="true">{cell.name}</i>{roomy && <small aria-hidden="true">{number(cell.count)}</small>}</button>; })}
    </div>
    <h3>{what} לאורך 54 הפרשיות</h3>
    <div className="arb29-bars" role="img" aria-label={`${what} לפי פרשיות. ${apart.length ? `הפרש בפרשיות ${apart.map(row => row.name).join(", ")}` : says?.rows ? "אין הפרשים" : ""}`} onClick={jump}>
      {rows.map((row, i) => <span key={row.name} data-p={i} data-on={i === parasha || undefined} data-state={row.author == null || row.author === row.text ? "same" : "apart"} title={`${row.name}: ${number(row.text)}${row.author != null && row.author !== row.text ? `, בספר ${number(row.author)}` : ""}`}><i style={{ height: `${100 * row.text / most}%` }} /></span>)}
    </div>
    <div className="arb29-bar-books" aria-hidden="true">{BOOKS.map((book, b) => <span key={book} style={{ flex: rows.filter(row => row.book === b).length }}>{book}</span>)}</div>
    {says?.rows && <p className="arb29-key"><span data-state="same">המניין שבספר והטקסט זהים</span><span data-state="apart">יש הפרש</span></p>}
    {isShin && <label className="arb29-check"><input type="checkbox" checked={silent} onChange={event => onSilent(event.target.checked)} /><span>למנות את השי״ן השנייה של יששכר כשי״ן שמאלית, כמו המחבר</span></label>}
    {apart.length > 0 && <details className="arb29-apart"><summary>{apart.length === 1 ? "ההפרש" : `${apart.length} ההפרשים`} בפירוט</summary><table><thead><tr><th>פרשה</th><th>בספר</th><th>בטקסט</th><th>הפרש</th></tr></thead><tbody>{apart.map(row => <tr key={row.name}><td>{row.name}</td><td>{number(row.author)}</td><td>{number(row.text)}</td><td dir="ltr">{row.author > row.text ? "+" : "−"}{number(Math.abs(row.author - row.text))}</td></tr>)}</tbody></table></details>}
    <div className="arb29-actions">{apart.length > 0 && <button type="button" className="r29-btn is-primary" onClick={() => { const row = apart.find((_, i) => rows.indexOf(apart[i]) === parasha) || apart[0]; go({ lens: "proof", at: room.starts[row.from] }); }}>לבדוק את ההפרש אצל המגיה</button>}{says?.page && <button type="button" className="r29-btn" onClick={() => onSource(says.page)}>הטבלה בספר</button>}</div>
  </div>;
}
