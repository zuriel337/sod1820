// What people research, on the Home (ZURIEL 337, 29.12.2026): the crown, chosen out of three looks. Every number stands on a point of one gold crown together with its leading expression.
// The facts are of the one hook and the public reader: numbers and published expressions that three different visitors or more researched, by place, never with a count or a name.
// The meaning of a number is a human decision that is only read (numberMeaning2029). A press opens its other gematrias in place, and leads to its page.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import WaitingLine from "../WaitingLine.jsx";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { he, trendFacts } from "./gaugeModels2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { fetchLeadMeanings, fetchOpenedNumber, oneRow, saveLeadMeaning } from "../../lib/research/numberMeaning2029.js";
import "./royalGauges2029.css";
import "./homeTrends337.css";

const researched = trends => new Map((trends?.phrases || []).filter(x => x.phrase.length > 1).map(x => [x.value, x]));
const numbersOf = trends => (trends ? [...new Set([...trends.numbers.map(x => x.n), ...researched(trends).keys()])].filter(n => n > 9) : []);
/** One list by place. The decided expression leads; without one, a published expression that was itself researched. A single letter and a single digit are a trial of the calculator and not a research. */
export function trendItems(trends, meanings = new Map()) {
  const names = researched(trends), places = new Map((trends?.numbers || []).map(x => [x.n, x]));
  return numbersOf(trends).map(n => { const x = places.get(n), p = names.get(n), own = meanings.get(n) || (p ? { phrase: p.phrase, method: "רגיל", label: null } : null);
    return { n, meaning: own, asked: Boolean(p), place: x ? x.place : Math.max(p.place, 2), turn: x?.turn || p?.turn || null }; })
    .sort((a, b) => a.place - b.place || Boolean(b.meaning) - Boolean(a.meaning) || b.asked - a.asked || a.n - b.n);
}
const page = (x, phrase = x.meaning?.phrase, method = x.meaning?.method) => (phrase ? numberExpressionFocusHref(x.n, { expression: phrase, method }) : `/number/${x.n}`);

/** Every number stands on a point. The most researched is the middle one, and a lower place is a lower point. */
const SEATS = [50, 30, 70, 11, 89], WIDE = [50, 36, 64, 22, 78, 8, 92], TIP = [4, 30, 30, 42, 42, 52, 52];
export function crownPath(seats, base = 84) {
  const tips = seats.map((x, i) => [x, TIP[i]]).sort((a, b) => a[0] - b[0]), first = tips[0], last = tips.at(-1), low = x => base - 10 + 10 * (1 - ((x - 50) / 50) ** 2);
  const points = tips.flatMap(([x, y], i) => (i ? [[(tips[i - 1][0] + x) / 2, 66], [x, y]] : [[x, y]]));
  return `M${first[0] + 3} ${low(first[0])}L${points.map(q => q.join(" ")).join("L")}L${last[0] - 3} ${low(last[0])}Q50 ${base + 12} ${first[0] + 3} ${low(first[0])}Z`;
}
const Drawn = ({ seats, className }) => <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><linearGradient id={className + "-ht"} x1="0" y1="0" x2="0" y2="1"><stop className="is-top" /><stop className="is-low" offset="1" /></linearGradient>
  <path className="is-body" fill={`url(#${className}-ht)`} d={crownPath(seats)} /><path d={crownPath(seats)} /><path className="is-band" d={`M${Math.min(...seats) + 2.4} 67Q50 88 ${Math.max(...seats) - 2.4} 67`} /></svg>;
const Turn = ({ turn }) => (turn ? <em className="ht-turn" data-way={turn}><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d={turn > 0 ? "M6 1l5 9H1z" : "M6 11L1 2h10z"} /></svg><span>{turn > 0 ? "מתחזק" : "נחלש"}</span></em> : null);

function Opened({ x, admin, onSaved, onClose, read, save }) {
  const [state, setState] = useState({}), [saving, setSaving] = useState(null), [again, setAgain] = useState(0), ref = useRef(null);
  useEffect(() => { let live = true; setState({}); read(x.n, x.meaning).then(data => live && setState({ data }), () => live && setState({ failed: true })); return () => { live = false; }; }, [x, read, again]);
  useEffect(() => { ref.current?.scrollIntoView({ block: "nearest" }); }, [state]);
  const { data, failed } = state, m = x.meaning;
  const choose = phrase => { setSaving({ phrase }); save(x.n, phrase).then(() => onSaved(x.n, phrase), () => setSaving({ failed: true })); };
  const line = (key, label, phrases, method) => (phrases.length ? <div key={key}><dt>{label}</dt><dd>{phrases.map(p => <Link key={p} to={page(x, p, method)}>{p}</Link>)}</dd></div> : null);
  return <section id="ht-opened" ref={ref} className="ht-opened" aria-label={`הגימטריות של ${he(x.n)}`}>
    <p className="ht-say">{m ? <><b>{m.phrase}</b> = <bdi>{he(x.n)}</bdi> {m.label || "בגימטריה רגילה"}</> : <><b><bdi>{he(x.n)}</bdi></b> בגימטריה</>}</p>
    {failed ? <p className="ht-wait" role="status"><span>הגימטריות של המספר לא נטענו.</span><button type="button" data-action-id="home.trends.retry" onClick={() => setAgain(a => a + 1)}>לנסות שוב</button></p> : !data ? <WaitingLine className="ht-wait">קורא את הגימטריות של {he(x.n)}</WaitingLine> : <>
      {admin && !m && !data.decided && data.regular.length ? <div className="ht-ask" role="group" aria-labelledby="ht-ask"><p id="ht-ask">איזה ביטוי מוביל את {he(x.n)}?</p>
        {data.regular.slice(0, 4).map(p => <button key={p} type="button" data-action-id="home.trends.lead" disabled={Boolean(saving?.phrase)} onClick={() => choose(p)}>{p}</button>)}
        {saving?.phrase ? <WaitingLine className="ht-wait">שומר את ״{saving.phrase}״</WaitingLine> : saving?.failed ? <small role="alert">הבחירה לא נשמרה. אפשר לנסות שוב.</small> : null}</div> : null}
      <dl>{line("r", "ברגיל", oneRow(data.regular), "רגיל")}{data.methods.map(f => line(f.key, f.label, f.phrases, f.key))}</dl></>}
    <p className="ht-go"><Link className="ht-page" to={page(x)} data-action-id="home.trends.number">לדף המספר {he(x.n)}</Link><button type="button" data-action-id="home.trends.close" onClick={onClose}>סגירה</button></p>
  </section>;
}

export default function HomeTrends337({ readers, meaningsOf = fetchLeadMeanings, read = fetchOpenedNumber, save = saveLeadMeaning }) {
  const { isAdmin } = useAuth(), [meanings, setMeanings] = useState(new Map()), [open, setOpen] = useState(null), last = useRef(null);
  // The numbers and their expressions are drawn together, so nothing moves when the second answer lands. A failed answer leaves the numbers alone.
  const prepare = useCallback(async got => { const known = await meaningsOf(numbersOf(trendFacts(got.trends))).catch(() => new Map()); setMeanings(known); return got; }, [meaningsOf]);
  const { facts } = useGaugeFacts("homeTrends", { readers, prepare }), list = trendItems(facts?.trends, meanings);
  if (list.length < 3) return facts ? <i className="ht-none" hidden /> : null;   // a strip of one or two says nothing about what people research
  const seated = list.slice(0, 7), more = list.slice(5, 10).map((x, i) => ({ x, at: i + 5 })).filter(({ x, at }) => x.meaning && !(at === 6 && list[5].meaning && x.meaning.phrase.length + list[5].meaning.phrase.length > 26)), waiting = isAdmin ? list.filter(x => !x.meaning && x.place <= 3).slice(0, 3) : [], now = list.find(x => x.n === open);
  const press = x => e => { last.current = e.currentTarget; setOpen(o => (o === x.n ? null : x.n)); }, state = x => ({ type: "button", "aria-expanded": open === x.n, "aria-controls": open === x.n ? "ht-opened" : undefined, onClick: press(x) });
  const face = x => <><bdi>{he(x.n)}</bdi>{x.meaning ? <span className="ht-name">{x.meaning.phrase}{x.meaning.label ? <small>{x.meaning.label}</small> : null}</span> : null}</>;
  return <section className="rg29 ht337" aria-labelledby="ht-title">
    <header><h2 id="ht-title">מה חוקרים</h2><small>בשבועיים האחרונים</small><Link className="ht-all" to="/stats" data-action-id="home.trends.all">לכל המגמות</Link></header>
    <div className="ht-crown"><Drawn seats={SEATS} className="is-phone" /><Drawn seats={WIDE} className="is-wide" />
      <ol aria-label="מהנחקר ביותר ומטה">{seated.map((x, i) => <li key={x.n} data-first={i ? undefined : ""} style={{ "--p": SEATS[i], "--w": WIDE[i], "--y": TIP[i] }}><button data-action-id="home.trends.open" {...state(x)}><Turn turn={x.turn} />{face(x)}</button></li>)}</ol></div>
    {more.length || waiting.length ? <ul className="ht-more" aria-label="עוד מספרים שחוקרים">{more.map(({ x, at }) => <li key={x.n} data-at={at < 7 ? "phone" : "wide"}><button data-action-id="home.trends.open" {...state(x)}>{face(x)}</button></li>)}
      {waiting.map(x => <li key={x.n} data-at="ask"><button data-action-id="home.trends.open" {...state(x)}>{face(x)}<span className="ht-name">לבחור ביטוי</span></button></li>)}</ul> : null}
    {now ? <Opened key={now.n} x={now} admin={isAdmin} read={read} save={save} onClose={() => { setOpen(null); last.current?.focus(); }}
      onSaved={(n, phrase) => setMeanings(old => new Map(old).set(n, { phrase, method: "רגיל", label: null }))} /> : null}
  </section>;
}
