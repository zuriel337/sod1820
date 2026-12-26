import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { getWallRecent } from "../../lib/supabaseApi2029.js";
import { isReadable } from "../../lib/nameMask.js";
import { dailyWordFor } from "../../lib/dailyWord.js";
import { calculateGematriaEnvelope } from "../../lib/research/gematriaCalculationContract.js";
import "../experience2029/royal2029.css";
import "./numberHome2029.css";

// The number page's front door, "הגוגל של המספרים" (ZURIEL 25.12.2026: in the spirit of the old /number page).
// One box for a number, a name or a verse; the value shows while typing; everything opens /number/<term>.
// Values come only from the canonical envelope. Recent words are the public wall reader and appear only when it returns some.
const TITLE = "הגוגל של המספרים";
const TRY = ["1820", "דוד", "שמע ישראל", "1237"];
const SURPRISE = [1820, 1237, 358, 424, 86, 26, 541, 137, 314, 776, "משיח", "גאולה", "אהבה", "אמת", "תורה", "בינה"];
const fmt = value => Number.isFinite(Number(value)) ? Number(value).toLocaleString("en-US") : "";
const regular = text => { try { return calculateGematriaEnvelope(text, null).results.find(r => r.key === "רגיל")?.value ?? null; } catch { return null; } };

export default function NumberHome2029() {
  const [term, setTerm] = useState(""), [rows, setRows] = useState([]);
  const navigate = useNavigate(), input = useRef(null);
  useEffect(() => {
    let alive = true;
    getWallRecent(24).then(data => { if (alive) setRows(Array.isArray(data) ? data : []); }).catch(() => {});
    if (window.matchMedia?.("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
    return () => { alive = false; };
  }, []);
  const daily = useMemo(() => { const word = dailyWordFor(); return { word, value: regular(word) }; }, []);
  const recent = useMemo(() => rows.map(r => ({ phrase: String(r?.phrase || "").trim(), value: r?.ragil }))
    .filter(r => r.phrase.length > 1 && r.phrase !== daily.word && isReadable(r.phrase)).slice(0, 8), [rows, daily.word]);
  const open = value => { const text = String(value).trim(); if (text) navigate(`/number/${encodeURIComponent(text)}`); };
  const value = /[א-ת]/.test(term) ? regular(term.trim()) : null;
  const chip = (phrase, number) => <Link key={phrase} className="nh29-chip" to={`/number/${encodeURIComponent(phrase)}`} dir="auto">
    <span>{phrase}</span>{fmt(number) ? <em>{fmt(number)}</em> : null}</Link>;

  let letter = 0;
  return <section className="nh29" dir="rtl">
    <h1 className="nh29-logo" aria-label={TITLE}>
      {TITLE.split(" ").flatMap((word, w) => [w ? " " : null, <span key={w} aria-hidden="true">{[...word].map((char, i) =>
        <i key={i} data-c={letter % 6} style={{ animationDelay: `${letter++ * 40}ms` }}>{char}</i>)}</span>])}
    </h1>
    <p className="nh29-sub">גלו קשרים נסתרים בין מספרים, שמות, פסוקים ורמזים</p>

    <form className="nh29-box" role="search" onSubmit={e => { e.preventDefault(); open(term); }}>
      <NavigationIcon2029 name="search" size={20} />
      <input ref={input} dir="auto" maxLength={500} value={term} onChange={e => setTerm(e.target.value)}
        aria-label="מספר, שם או פסוק" placeholder="הקלידו מספר, שם או פסוק" enterKeyHint="search" />
      {term ? <button type="button" aria-label="ניקוי" onClick={() => { setTerm(""); input.current?.focus(); }}>×</button> : null}
    </form>
    <output className="nh29-value">{value ? <>בגימטריה <b>{fmt(value)}</b></> : null}</output>

    <div className="nh29-actions">
      <button type="button" className="nh29-go" onClick={() => term.trim() ? open(term) : input.current?.focus()}>גלו</button>
      <button type="button" onClick={() => open(SURPRISE[Math.floor(Math.random() * SURPRISE.length)])}>הפתיעו אותי</button>
    </div>
    <p className="nh29-try"><span>נסו:</span>{TRY.map(t => <Link key={t} to={`/number/${encodeURIComponent(t)}`}>{t}</Link>)}</p>

    <div className="nh29-words">
      <div><h3>מילה של היום</h3><div>{chip(daily.word, daily.value)}</div></div>
      {recent.length ? <div><h3>חישבו לאחרונה</h3><div>{recent.map(r => chip(r.phrase, r.value))}</div></div> : null}
    </div>
    <p className="nh29-more"><Link to="/gematria">למחשבון הגימטריה, עם כל השיטות</Link></p>
  </section>;
}
