import React, { useEffect, useMemo, useState } from "react";
import { AHAVAT_VOICE_BOOKS, AHAVAT_VOICE_THIRDS, voicePortion } from "../../../data/ahavatTorahVoices2029.js";
import { BOOKS, number } from "./torahRoom2029.js";

const NAMES = { "תורה": "לשון הכתוב", "השם": "דבר ה׳" }, HOW = { text: "כך יוצא מן הפסוקים", sum: "כך דורש הסכום שלו" };
export default function RoyalVoices2029({ room, parasha, go, onSource }) {
  const book = room.parashot[parasha].book, portion = voicePortion(parasha), [wide, setWide] = useState(false), [narrator, setNarrator] = useState(false), [picked, setPicked] = useState(null);
  const whole = wide || !portion, unit = whole ? AHAVAT_VOICE_BOOKS[book] : portion;
  const rows = useMemo(() => unit.rows.map((row, i) => ({ ...row, id: `${unit.name}:${i}`, name: NAMES[row.speaker] || row.speaker, narrator: row.speaker === "תורה", god: row.speaker === "השם" })), [unit]);
  useEffect(() => setPicked(null), [unit]);
  const text = room.parashot.filter((p, i) => (whole ? p.book === book : voicePortion(i) === portion)).reduce((sum, p) => sum + p.words, 0), total = rows.reduce((sum, row) => sum + row.words, 0), fixed = rows.filter(row => row.fix);
  // Width is how often a voice speaks, height is the average length of one speech, so the area of a pipe is exactly its words.
  const people = rows.filter(row => row.times && !row.narrator), shown = (narrator || !people.length ? rows.filter(row => row.times) : people).sort((a, b) => b.words - a.words);
  const times = shown.reduce((sum, row) => sum + row.times, 0), tall = Math.max(...shown.map(row => row.words / row.times)), current = shown.find(row => row.id === picked) || shown[0];
  let x = 0; const middle = [...shown].reverse().reduce((order, row, i) => (i % 2 ? [...order, row] : [row, ...order]), []);
  return <div className="arb29-voices">
    <p className="arb29-lead">המחבר מנה כל דיבור בתורה: מי מדבר, כמה פעמים וכמה תיבות. רוחב הצינור הוא מספר הפעמים, גובהו אורך דיבור ממוצע, ולכן שטחו הוא מניין התיבות.</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px" }}><div className="arb29-switch" role="group" aria-label="חומש">{BOOKS.map((name, b) => <button type="button" className="r29-btn" key={name} aria-pressed={b === book} onClick={() => go({ at: room.starts[room.parashot.find(p => p.book === b).from] })}>{name}</button>)}</div>
    {portion && <div className="arb29-switch" role="group" aria-label="היקף"><button type="button" className="r29-btn" aria-pressed={!whole} onClick={() => setWide(false)}>{portion.name}</button><button type="button" className="r29-btn" aria-pressed={whole} onClick={() => setWide(true)}>כל ספר {BOOKS[book]}</button></div>}</div>
    <svg className="arb29-organ" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">{middle.map(row => { const w = row.times / times * 1000, high = row.words / row.times / tall * 400, left = x; x += w; const gap = Math.min(1.2, w * .14); return <rect key={row.id} data-on={row.id === current.id || undefined} data-god={row.god || undefined} x={left + gap} y={420 - high} width={Math.max(.8, w - gap * 2)} height={high} rx={Math.min(8, w / 3)} onClick={() => setPicked(row.id)} />; })}</svg>
    <div className="arb29-voice-now" aria-live="polite"><h3 className="arb29-display">{current.name}</h3><p>{number(current.words)} תיבות ב{current.times === 1 ? "פעם אחת" : `־${number(current.times)} פעמים`}{current.times > 1 && `, ${number(Math.round(current.words / current.times))} תיבות בממוצע`}.{current.fix && ` בדפוס: ${current.fix[3]}. ${HOW[current.fix[5]]}.`}</p></div>
    <label className="arb29-check"><input type="checkbox" checked={narrator} onChange={event => setNarrator(event.target.checked)} /><span>להוסיף את לשון הכתוב, הקול שאינו של אדם</span></label>
    <ul className="arb29-cast">{shown.map(row => <li key={row.id}><button type="button" aria-pressed={row.id === current.id} onClick={() => setPicked(row.id)}>{row.name} <b>{number(row.words)}</b></button></li>)}</ul>
    <p className="arb29-note">{total === text ? `כל הקולות יחד, עם לשון הכתוב, הם ${number(total)} תיבות, בדיוק כמו בטקסט.` : `כל הקולות יחד, עם לשון הכתוב, הם ${number(total)} תיבות, ובטקסט ${number(text)}.`}{fixed.length > 0 && ` בלי תיקון ${fixed.length === 1 ? "מספר אחד" : `${fixed.length} מספרים`} שבדפוס (${fixed.map(row => `${row.name}: ${row.fix[3]}`).join(", ")}) הסכום אינו יוצא.`} החלוקה לדוברים היא של המחבר. בכל התורה הוא מונה {number(AHAVAT_VOICE_THIRDS.god)} תיבות לדבר ה׳, {number(AHAVAT_VOICE_THIRDS.torah)} ללשון הכתוב ו־{number(AHAVAT_VOICE_THIRDS.people)} לכל השאר, ״כל חלק קרוב לחלק השלישי״.</p>
    <div className="arb29-actions"><button type="button" className="r29-btn" onClick={() => onSource(unit.page)}>השורה בספר</button></div>
  </div>;
}
