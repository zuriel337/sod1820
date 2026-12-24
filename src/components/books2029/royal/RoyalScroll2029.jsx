import React, { useMemo, useState } from "react";
import { BOOKS, number, printed, reference, verseAt } from "./torahRoom2029.js";
import { THE_NAME, kindOf, label, nearest, normalizeSubject, occurrences, passage } from "./museumModel2029.js";

const QUICK = [THE_NAME, "משה", "אלהים", "ישראל", "עשה"];

// The shared context of every lens: what is counted, where we stand, and the Torah itself as one scroll of 54 portions.
export default function RoyalScroll2029({ room, marks, at, go }) {
  const [typed, setTyped] = useState(null), [none, setNone] = useState("");
  const here = passage(room, at, marks), all = room.letters.length, total = marks.at.length, index = here.index;
  const density = useMemo(() => { const rows = room.parashot.map((p, i) => marks.perParasha[i] / p.letters), top = Math.max(...rows) || 1; return rows.map(value => value / top); }, [room, marks]);
  const before = here.covered ? index - 1 : at > marks.at[index] ? index : index - 1, after = here.covered ? index + 1 : at > marks.at[index] ? index + 1 : index;
  const move = i => { if (i >= 0 && i < total) go({ at: marks.at[i] }); };
  const ask = event => { event.preventDefault(); if (!typed?.trim()) return; if (/[\s־]/.test(typed.trim())) { setNone("כאן סופרים תיבה אחת או אות אחת בכל פעם."); return; } const next = normalizeSubject(typed); if (!occurrences(room, next).at.length) { setNone(`התיבה ״${next}״ אינה באה בתורה, גם לא עם אותיות השימוש.`); return; } setNone(""); setTyped(null); choose(next); };
  // A new subject keeps the place: we move to its occurrence closest to where we stand.
  const choose = next => { const found = occurrences(room, next), i = nearest(found, at); setNone(""); setTyped(null); go({ subject: next, at: found.at[i] ?? at }); };
  const keys = event => { const by = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[event.key]; if (by) { event.preventDefault(); move(by > 0 ? after : before); } };
  const word = printed(here.word), p = room.parashot[room.parashaOf[here.verse]];
  return <section className="arb29-scroll" aria-label="ההקשר המשותף לכל העדשות">
    <div className="arb29-subject">
      <form onSubmit={ask}><label htmlFor="arb29-ask">מה סופרים</label><input id="arb29-ask" type="text" autoComplete="off" enterKeyHint="search" value={typed ?? (marks.subject === THE_NAME ? "שם ה׳" : marks.subject)} onFocus={event => { setTyped(""); event.target.placeholder = "תיבה או אות"; }} onBlur={() => { if (!typed) setTyped(null); }} onChange={event => setTyped(event.target.value)} maxLength={14} aria-describedby={none ? "arb29-none" : undefined} />{typed && <button type="submit" className="r29-btn">לספור</button>}</form>
      <div className="arb29-quick" role="group" aria-label="תיבות מוכנות">{QUICK.map(item => <button type="button" className="r29-btn" key={item} aria-pressed={item === marks.subject} onClick={() => choose(item)}>{item === THE_NAME ? "שם ה׳" : item}</button>)}</div>
      <details className="arb29-letters"><summary>{kindOf(marks.subject) === "letter" ? label(marks.subject) : "אות אחת"}</summary><div role="group" aria-label="28 צורות האות">{room.forms.map(form => <button type="button" key={form} aria-pressed={form === marks.subject} onClick={event => { event.currentTarget.closest("details").open = false; choose(form); }}>{form}</button>)}</div></details>
      <div className="arb29-step"><button type="button" className="r29-btn" disabled={before < 0} onClick={() => move(before)} aria-label="המופע הקודם"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
        <p aria-live="polite"><b>{reference(room, here.verse)}</b><span>{p.name} · {here.covered ? `${number(index + 1)} מתוך ${number(total)}` : total ? `בין ${number(Math.max(0, before + 1))} ל־${number(Math.min(total, after + 1))} מתוך ${number(total)}` : "אין מופעים"}</span></p>
        <button type="button" className="r29-btn" disabled={after >= total} onClick={() => move(after)} aria-label="המופע הבא"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button></div>
    </div>
    {none && <p id="arb29-none" className="arb29-none" role="status">{none}</p>}
    <div className="arb29-verse"><p>{here.cutStart && "… "}{here.before.map(printed).join(" ")} {here.covered ? <mark>{word}</mark> : <b>{word}</b>} {here.after.map(printed).join(" ")}{here.cutEnd && " …"}</p></div>
    <div className="arb29-roll">
      <div className="arb29-portions" aria-hidden="true">{room.parashot.map((item, i) => <i key={item.name} data-book={item.book + 1} data-on={i === room.parashaOf[here.verse] || undefined} data-first={(i && item.book !== room.parashot[i - 1].book) || undefined} style={{ flexGrow: item.letters, "--full": density[i] }} />)}</div>
      <input type="range" min={0} max={all - 1} value={at} aria-label={`מקום בתורה, לפי ${label(marks.subject)}`} aria-valuetext={`${reference(room, verseAt(room, at))}, ${p.name}`} onKeyDown={keys} onChange={event => { const i = nearest(marks, Number(event.target.value)); if (i >= 0) go({ at: marks.at[i] }); }} />
      <span className="arb29-here" aria-hidden="true" style={{ insetInlineStart: `${100 * at / all}%` }} />
    </div>
    <div className="arb29-roll-books" aria-hidden="true">{BOOKS.map((book, b) => <span key={book} style={{ flexGrow: room.parashot.reduce((sum, item) => sum + (item.book === b ? item.letters : 0), 0) }}>{book}</span>)}</div>
  </section>;
}
