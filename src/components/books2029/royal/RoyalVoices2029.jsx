import React, { useEffect, useMemo, useState } from "react";
import { ahavatPeopleRows, AHAVAT_PEOPLE_BOOKS } from "../../../data/ahavatTorahPeople2029.js";
import { BOOKS, number } from "./torahRoom2029.js";

export default function RoyalVoices2029({ room, parasha, go, onSource }) {
  const book = room.parashot[parasha].book, [narrator, setNarrator] = useState(false), [picked, setPicked] = useState(null);
  const rows = useMemo(() => ahavatPeopleRows().filter(row => row.bookId === AHAVAT_PEOPLE_BOOKS[book].id).map(row => ({ id: row.id, name: row.entity === "תורה" ? "לשון הכתוב" : row.entity, narrator: row.entity === "תורה", times: row.times.value, words: row.words.value, printed: row.words.printed, page: row.page })), [book]);
  useEffect(() => setPicked(null), [book]);
  const shown = rows.filter(row => row.words && row.times && (narrator || !row.narrator)).sort((a, b) => b.words - a.words), total = rows.reduce((sum, row) => sum + (row.words || 0), 0), text = room.parashot.filter(p => p.book === book).reduce((sum, p) => sum + p.words, 0);
  // Width is how often a voice speaks, height is the average length of one speech, so the area of a pipe is exactly its words.
  const times = shown.reduce((sum, row) => sum + row.times, 0), tall = Math.max(...shown.map(row => row.words / row.times)), current = shown.find(row => row.id === picked) || shown[0];
  let x = 0; const middle = [...shown].reverse().reduce((order, row, i) => (i % 2 ? [...order, row] : [row, ...order]), []);
  return <div className="arb29-voices">
    <p className="arb29-lead">המחבר מנה כל דיבור בתורה: מי מדבר, כמה פעמים וכמה תיבות. רוחב הצינור הוא מספר הפעמים, גובהו אורך דיבור ממוצע, ולכן שטחו הוא מניין התיבות.</p>
    <div className="arb29-switch" role="group" aria-label="חומש">{BOOKS.map((name, b) => <button type="button" key={name} aria-pressed={b === book} onClick={() => go({ at: room.starts[room.parashot.find(p => p.book === b).from] })}>{name}</button>)}</div>
    <svg className="arb29-organ" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">{middle.map(row => { const wide = row.times / times * 1000, high = row.words / row.times / tall * 400, left = x; x += wide; const gap = Math.min(1.2, wide * .14); return <rect key={row.id} data-on={row.id === current.id || undefined} data-god={/^דבר/.test(row.name) || undefined} x={left + gap} y={420 - high} width={Math.max(.8, wide - gap * 2)} height={high} rx={Math.min(8, wide / 3)} onClick={() => setPicked(row.id)} />; })}</svg>
    <div className="arb29-voice-now" aria-live="polite"><h3 className="arb29-display">{current.name}</h3><p>{number(current.words)} תיבות ב{current.times === 1 ? "פעם אחת" : `־${number(current.times)} פעמים`}, {number(Math.round(current.words / current.times))} תיבות בממוצע. בספר: {current.printed}.</p></div>
    <label className="arb29-check"><input type="checkbox" checked={narrator} onChange={event => setNarrator(event.target.checked)} /><span>להוסיף את לשון הכתוב, הקול שאינו של אדם</span></label>
    <ul className="arb29-cast">{shown.map(row => <li key={row.id}><button type="button" aria-pressed={row.id === current.id} onClick={() => setPicked(row.id)}>{row.name} <b>{number(row.words)}</b></button></li>)}</ul>
    <p className="arb29-note">סכום השורות שנקראו בספר {BOOKS[book]} הוא {number(total)}, ובטקסט {number(text)} תיבות. ההפרש, {number(Math.abs(text - total))}, עוד לא נבדק מול הסריקה, ולכן זהו מניין של המחבר ולא תוצאה מאומתת.</p>
    <div className="arb29-actions"><button type="button" onClick={() => onSource(current.page)}>השורה בספר</button></div>
  </div>;
}
