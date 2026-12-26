// The hall of words, a proposal in the review: one word, and three rooms that ask about it — its root, its mirrors and its languages. The word is kept in the
// address and in the held subject of the Hall, so passing between the rooms, and to the other rooms of the Hall, never asks for it again. The frame, the line one writes on, the
// buttons, the five actions and the dial are the Hall's own; the values are the site's engines; the verses are the canonical text of the site.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import HallKeep2029 from "../../../src/components/heichal/HallKeep2029.jsx";
import HallRow2029 from "../../../src/components/heichal/HallRow2029.jsx";
import { Clock } from "../../../src/components/heichal/methods/parts.jsx";
import { useWide } from "../../../src/components/heichal/methods/Palace.jsx";
import { open as openText, warm } from "../../../src/components/heichal/methods/texts.js";
import { hasLatin } from "../../../src/lib/englishGematria.js";
import { labFor } from "../../../src/lib/research/hallFocus2029.js";
import { fmt } from "../../../src/lib/research/textMethods2029/model.js";
import { name } from "../../../src/lib/research/textMethods2029/words.js";
import { royalRoomVars } from "../../../src/lib/royalRoom2029.js";
import { resolve2029Palette } from "../../../src/lib/paletteTokens2029.js";
import { useThemePreset } from "../../../src/lib/themePreset2029.js";
import BRIDGES from "./bridges.json";
import * as W from "./model.js";
import "../../../src/components/heichal/methods/methods.css";
import "./words.css";

const ROOMS = [["root", "השורש"], ["mirror", "המראות"], ["prism", "השפות"]], TRIES = ["שלום", "משיח", "מלכות", "סוד", "אור", "צמח"];
let dictionary = null; const readDictionary = () => (dictionary ||= fetch("./word-rooms.json").then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then(W.openLexicon).catch(e => { dictionary = null; throw e; }));
const times = n => (n === 1 ? "פעם אחת" : n === 2 ? "פעמיים" : `${fmt(n)} פעמים`);
const SURE = { 1: "שורש", 2: "מילת יסוד, בלי שורש פועל", 0: "המילון אינו מוביל אותה לשורש" };

/** The books in which the word is written, as one thin line of thirty-nine posts. A post opens the first verse of its book. */
function Shelf({ books, all, pick, at }) {
  const most = Math.max(1, ...books.map(b => b[1]));
  return <div className="wr-shelf" role="group" aria-label="באילו ספרים היא כתובה">{books.map(([title, n]) => <button key={title} type="button" disabled={!n} aria-pressed={at === title} aria-label={`${title}, ${n ? times(n) : "אינה כתובה"}`} title={`${title} · ${n}`} onClick={() => pick(at === title ? "" : title)}><i style={{ height: `${n ? 12 + Math.sqrt(n / most) * 88 : 4}%` }} /></button>)}<span className="mt-hide">{all} פסוקים</span></div>;
}
function Verses({ text, failed, forms, label }) {
  const [book, pick] = useState(""), [most, more] = useState(3), list = useMemo(() => (text ? W.versesWith(text, forms) : null), [text, forms]);
  useEffect(() => { pick(""); more(3); }, [forms]);
  if (failed) return <p role="status">נוסח התנ״ך לא נפתח כעת. אפשר לרענן ולנסות שוב.</p>; if (!list) return <Clock>פותחים את נוסח התנ״ך</Clock>;
  const books = text.books.map((b, i) => [b.title, list.filter(v => v >= b.from && v < (text.books[i + 1]?.from ?? Infinity)).length]), now = book ? text.books.findIndex(b => b.title === book) : -1, shown = book ? list.filter(v => v >= text.books[now].from && v < (text.books[now + 1]?.from ?? Infinity)) : list;
  if (!list.length) return <p className="wr-soft">״{name(label)}״ אינה כתובה בתנ״ך כמילה אחת.</p>;
  return <section className="wr-verses" aria-label={`״${name(label)}״ בפסוקים`}><h3>{list.length === 1 ? "פסוק אחד" : `${fmt(list.length)} פסוקים`}{book && ` · ${book}, ${fmt(shown.length)}`}</h3><Shelf books={books} all={list.length} at={book} pick={x => { pick(x); more(3); }} />
    <ol>{shown.slice(0, most).map(v => <li key={v}><p>{text.verses[v].map((w, i) => <React.Fragment key={i}>{forms.has(w) ? <mark>{name(w)}</mark> : name(w)} </React.Fragment>)}</p><small>{text.at(v)}</small></li>)}</ol>
    {shown.length > most && <button type="button" className="r29-btn is-quiet" onClick={() => more(most + 12)}>עוד פסוקים</button>}</section>;
}
const Row = ({ word, method = "רגיל", title }) => <HallKeep2029 value={{ expression: word, method, resultValue: W.valueOf(word, method) }} title={title} />;

/** The root as three pillars of light: every word of the family stands in them, letter under letter. */
function Root({ L, word, entry, entries, choose, member, pick, text, failed }) {
  const family = useMemo(() => W.familyOf(L, entry), [L, entry]), [all, open] = useState(false), root = family.head.word, letters = [...root], named = family.words.filter(x => x.side === 0), shown = all ? family.words : (named.length ? named : family.words).slice(0, 9);
  const now = family.words.find(x => x.ids.includes(member)) || family.words.find(x => x.ids.includes(entry.id)) || family.words[0], forms = useMemo(() => W.formsFor(L, now?.ids || []), [L, now]), total = family.words.reduce((n, x) => n + x.times, 0), solid = family.sure === 1;
  const cols = { gridTemplateColumns: `var(--wr-times) minmax(0,1fr) ${letters.map((_, i) => `var(--wr-post) ${i < letters.length - 1 ? "auto " : ""}`).join("")}minmax(0,1fr) var(--wr-says)` };
  return <>{entries.length > 1 && <div className="wr-which"><p>״{name(word)}״ יכולה להיות</p><div>{entries.map(e => <button key={e.id} type="button" className="r29-btn is-quiet" aria-pressed={e.id === entry.id} onClick={() => choose(e.id)}>{e.kind === 2 ? "שם" : e.kind === 3 ? "ארמית" : name(L.entry(e.head).word)}<small dir="ltr">{e.says}</small></button>)}</div></div>}
    <section className="wr-root" aria-labelledby="wr-root"><h2 id="wr-root" className="mt-hide">{SURE[family.sure]} {name(root)}</h2>
      <div className="wr-pillars" style={cols}>
        <div className="wr-crown">{letters.map((c, i) => <b key={i} style={{ gridColumn: 3 + i * 2 }}>{c}</b>)}</div>
        <p className="wr-count">{solid ? <>{family.words.length === 1 ? "מילה אחת" : `${family.words.length} מילים`} משורש אחד, {times(total)} בתנ״ך</> : `${SURE[family.sure]}. ${times(total)} בתנ״ך`}</p>
        <ul>{shown.map(x => { const { cells, gaps } = W.pillars(x.word, root); return <li key={`${x.side}${x.word}`} data-side={x.side}><button type="button" aria-pressed={x === now} aria-label={`${name(x.word)}, ${times(x.times)}`} onClick={() => pick(x.id)}><span className="wr-times">{fmt(x.times)}</span>{gaps.map((g, i) => <React.Fragment key={i}><span className="wr-gap" data-edge={i === 0 ? "start" : i === gaps.length - 1 ? "end" : undefined}>{g}</span>{cells[i] && <b data-state={cells[i].state}>{cells[i].state === "fell" ? "" : cells[i].letter}</b>}</React.Fragment>)}<span className="wr-says" dir="ltr">{x.says[0]}{x.says[1] && <i>, {x.says[1]}</i>}</span></button></li>; })}</ul>
      </div>
      {family.words.length > shown.length && <button type="button" className="r29-btn is-quiet" onClick={() => open(true)}>כל המשפחה, גם שמות וארמית</button>}
      <p className="wr-key"><span><b>ש</b> אות של השורש</span><span><b data-state="changed">ו</b> אות שהתחלפה</span><span><b data-state="fell" /> אות שנפלה</span></p></section>
    {now && <section className="wr-one"><h2>{name(now.word)}</h2><Row word={now.word} title={`${name(now.word)} · השורש ${name(root)}`} /><Verses text={text} failed={failed} forms={forms} label={now.word} /></section>}
    <aside className="wr-note"><p>השורשים והמשמעויות הם לפי מילון סטרונג, ולא הכרעה של האתר. חוקרים חלוקים על חלק מהם.</p><p><Link to="/book/ahavat-torah/shorashim">הלוח של אהבת תורה: השורשים לפי סדר התורה</Link></p></aside></>;
}

/** The mirror: the word above the water, and under it what the water gives back. The threads show which letter answers which. */
function Mirror({ L, word, way, turn, ask, text, failed }) {
  const m = W.MIRRORS.find(x => x.id === way), r = m && W.reflect(L, word, m.id), orders = useMemo(() => W.ordersOf(L, word), [L, word]), usual = useMemo(() => W.usual(L, word, way), [L, word, way]), n = [...word].length;
  const found = r?.found || [], forms = useMemo(() => new Set(found), [found.join()]), x = i => (n - i - .5) / n * 100; // eslint-disable-line react-hooks/exhaustive-deps
  return <><div className="on-ways wr-mirrors" role="group" aria-label="איזו מראה">{[...W.MIRRORS.map(k => [k.id, k.title]), ["orders", "צירופים"]].map(([id, title]) => <button key={id} type="button" className="r29-btn" aria-pressed={way === id} onClick={() => turn(id)}>{title}</button>)}</div>
    {r ? <section className="wr-lake" aria-labelledby="wr-lake" style={{ "--n": n }}><p className="wr-soft" id="wr-lake">{m.say}</p>
      <div className="wr-water"><p className="wr-face" aria-label={name(word)}>{r.letters.map((c, i) => <b key={i}>{c}</b>)}</p>
        {way === "turn" ? <i className="wr-turn" aria-hidden="true" /> : <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{r.letters.map((_, i) => <path key={i} d={`M${x(i)} 0 V100`} vectorEffect="non-scaling-stroke" />)}</svg>}
        <p className="wr-face wr-back" aria-label={name(r.back)}>{r.seen.map((c, i) => <b key={i}>{c}</b>)}</p></div>
      <p className="wr-sums"><span>{name(word)} <b>{fmt(r.value)}</b></span><span>{name(r.back)} <b>{fmt(r.other)}</b></span></p>
      <p className="wr-verdict">{r.same ? "המילה נקראת אותו דבר משני הצדדים." : found.length ? <>גם <b>״{name(found[0])}״</b> כתובה בתנ״ך.</> : `״${name(r.back)}״ אינה כתובה בתנ״ך כמילה.`}</p>
      {usual && <p className="wr-soft">{usual.share < 1 ? `רק ${usual.share} מכל 100 מילים` : `כ־${Math.round(usual.share)} מכל 100 מילים`} {n >= 5 ? "בנות חמש אותיות ומעלה" : `בנות ${n === 4 ? "ארבע" : n === 3 ? "שלוש" : "שתי"} אותיות`} מקבלות במראה הזאת מילה שכתובה בתנ״ך. {found.length > 0 && !r.same && (usual.share > 10 ? "לכן זה מעניין, ואינו נדיר." : "לכן זה נדיר, ועדיין אינו מוכיח קשר.")}</p>}
      {found.length > 0 && !r.same && <><button type="button" className="r29-btn" onClick={() => ask(found[0])}>לחקור את ״{name(found[0])}״</button><Verses text={text} failed={failed} forms={forms} label={found[0]} /></>}</section>
      : <section className="wr-orders"><p className="wr-soft">אותן אותיות בסדר אחר, כפי שהן כתובות בתנ״ך. הערך תמיד שווה, ולכן צירוף הוא פתח לחיפוש ולא ממצא.</p>
        {orders.length ? <ul>{orders.map(o => <li key={o.word}><button type="button" onClick={() => ask(o.word)}><b>{name(o.word)}</b><small>{times(o.times)}</small></button></li>)}</ul> : <p className="wr-verdict">אין בתנ״ך מילה אחרת מאותן אותיות.</p>}
        {usual && <p className="wr-soft">ל־{Math.round(usual.share)} מכל 100 מילים באורך הזה יש צירוף אחר בתנ״ך.</p>}</section>}
    <Row word={word} title={`${name(word)} · היכל המראות`} /></>;
}

/** The prism: the word enters as one beam and leaves in a ray for every language. What kind of link a ray is stands on the ray itself. */
function Prism({ L, word, entry, ask }) {
  const rays = useMemo(() => W.raysOf(L, word, entry, BRIDGES.rows), [L, word, entry]), others = useMemo(() => W.backFrom(L, entry), [L, entry]), value = W.valueOf(word), n = rays.length, wide = useWide();
  return <><section className="wr-prism" aria-label={`״${name(word)}״ בשפות`} style={{ "--n": n }}><p className="wr-beam"><b>{name(word)}</b><span>{fmt(value)}</span></p>
    {wide ? <div className="wr-glass"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path className="wr-in" d="M100 50 H60" vectorEffect="non-scaling-stroke" />{rays.map((r, i) => <path key={r.id} data-ray={i % 5} d={`M52 50 L0 ${(i + .5) / n * 100}`} vectorEffect="non-scaling-stroke" />)}</svg><svg className="wr-solid" viewBox="0 0 100 100" aria-hidden="true"><path className="wr-body" d="M50 8 L92 84 H8 Z" /><path className="wr-edge" d="M50 8 L62 72 L92 84 M62 72 L8 84" /></svg></div>
      : <svg className="wr-glass" viewBox="0 0 100 60" aria-hidden="true"><path className="wr-in" d="M50 0 V22" />{[0, 1, 2, 3, 4].slice(0, Math.max(2, n)).map((i, _, list) => <path key={i} data-ray={i} d={`M50 34 L${88 - i * 76 / (list.length - 1)} 60`} />)}<path className="wr-body" d="M50 10 L66 42 L34 42 Z" /></svg>}
    <ul>{rays.map((r, i) => <li key={r.id} data-ray={i % 5}><p><b dir={r.dir} lang={r.id === "aramaic" ? "arc" : r.id === "sound" ? "he-Latn" : undefined}>{r.word}</b><small>{r.tongue} · {r.kind}{r.checked && " · נבדק באתר"}</small></p>
      {r.values.length > 0 && <p className="wr-values">{r.values.map(([how, v]) => <span key={how} data-equal={v === value || undefined}>{fmt(v)}<small>{how}</small></span>)}</p>}</li>)}</ul></section>
    {rays.some(r => r.values.some(([, v]) => v === value)) && <p className="wr-verdict">יש כאן ערך ששווה לערך של ״{name(word)}״, {fmt(value)}.</p>}
    <p className="wr-soft wr-measure">בדקנו {fmt(BRIDGES.chance.pairs)} מילים עבריות מול התרגום שלהן: ב־{BRIDGES.chance.equal} מהן הערכים שווים, וכשמערבבים את התרגומים באקראי יוצאות בממוצע {Math.round(BRIDGES.chance.byChance)}. לכן שוויון בין שפות הוא נקודה מעניינת, ולא ראיה.</p>
    {others.length > 0 && <section className="wr-orders"><h2>חזרה לעברית: עוד מילים שמתורגמות <span dir="ltr">{entry.says}</span></h2><ul>{others.slice(0, 12).map(o => <li key={o.id}><button type="button" onClick={() => ask(o.word)}><b>{name(o.word)}</b><small>{times(o.times)}</small></button></li>)}</ul></section>}
    <Row word={word} title={`${name(word)} · מנסרת השפות`} /></>;
}

export default function Words() {
  const { search } = useLocation(), go = useNavigate(), light = useThemePreset(), at = new URLSearchParams(search), room = ROOMS.some(r => r[0] === at.get("v")) ? at.get("v") : "root", asked = (at.get("q") || "שלום").trim(), latin = hasLatin(asked);
  const [L, setL] = useState(null), [failed, fail] = useState(false), [typed, type] = useState(asked), [text, setText] = useState(null), [textFailed, failText] = useState(false);
  useEffect(() => { let on = true; readDictionary().then(x => on && setL(x), () => on && fail(true)); warm().then(() => openText("tanakh")).then(t => on && setText(t), () => on && failText(true)); return () => { on = false; }; }, []);
  useEffect(() => type(asked), [asked]);
  const word = latin ? "" : W.plain(asked).split(" ")[0], entries = useMemo(() => (L && word ? W.entriesOf(L, word) : []), [L, word]), entry = entries.find(e => e.id === Number(at.get("e"))) || entries[0];
  const put = (more, replace) => { const next = new URLSearchParams(search); next.set("lab", "words"); for (const [k, v] of Object.entries(more)) v ? next.set(k, v) : next.delete(k); go(`/heichal?${next}`, { replace, preventScrollReset: true }); }, ask = q => put({ q, e: "", f: "" });
  const from = latin && L ? W.fromEnglish(L, asked) : [];
  return <section className="hm mt wr" dir="rtl" data-light={light} style={royalRoomVars(resolve2029Palette(light))} aria-labelledby="hm-name"><header className="hm-top"><nav aria-label="הדרך לכאן"><Link to="/heichal">היכל המחקר</Link><span aria-hidden="true">/</span><Link to="/heichal?wing=labs">מעבדות המחקר</Link></nav><h1 id="hm-name">היכל המילים</h1><p>מילה אחת, ושלושה חדרים ששואלים עליה.</p>
      <div className="on-ways" role="group" aria-label="החדרים">{ROOMS.map(([id, title]) => <button key={id} type="button" className="r29-btn" aria-pressed={room === id} onClick={() => put({ v: id })}>{title}</button>)}</div></header>
    <div className="hm-sheet" data-view={room}><form className="tp-ask en-ask" role="search" onSubmit={e => { e.preventDefault(); if (typed.trim()) ask(typed.trim()); }}><label className="write337"><span className="mt-hide">איזו מילה חוקרים, בעברית או באנגלית</span><input value={typed} onChange={e => type(e.target.value)} maxLength={40} dir="auto" enterKeyHint="search" placeholder="הקישו כאן מילה" /></label><button type="submit" className="r29-btn is-primary" disabled={!typed.trim()}>לחקור</button></form>
      <p className="pa-try"><span>למשל</span>{TRIES.map(q => <button key={q} type="button" aria-current={q === word || undefined} onClick={() => ask(q)}>{q}</button>)}</p>
      {word && W.plain(asked).includes(" ") && <p className="wr-soft">כאן חוקרים מילה אחת, ולכן נלקחה המילה הראשונה, ״{name(word)}״.</p>}
      {failed ? <p role="status">המילון לא נפתח כעת. אפשר לרענן ולנסות שוב.</p> : !L ? <Clock>פותחים את המילון</Clock>
        : latin ? (from.length ? <section className="wr-orders"><h2>המילים העבריות שמתורגמות <span dir="ltr">{asked}</span></h2><ul>{from.slice(0, 24).map(o => <li key={o.id}><button type="button" onClick={() => ask(o.word)}><b>{name(o.word)}</b><small>{times(o.times)}</small></button></li>)}</ul></section> : <p className="wr-verdict">המילון אינו מכיר מילה בתנ״ך שמתורגמת כך. נסו מילה אחרת באנגלית.</p>)
        : !word ? <p className="wr-verdict">כתבו מילה אחת, בעברית או באנגלית.</p>
        : room === "mirror" ? <Mirror L={L} word={word} way={at.get("m") || "turn"} turn={m => put({ m }, true)} ask={ask} text={text} failed={textFailed} />
        : !entry ? <><p className="wr-verdict">״{name(word)}״ אינה כתובה בתנ״ך בצורה הזאת, ולכן המילון אינו יודע מה השורש שלה.</p><div className="on-ways"><button type="button" className="r29-btn" onClick={() => put({ v: "mirror" })}>לראות אותה במראות</button></div><Row word={word} title={`${word} · היכל המילים`} /></>
        : room === "root" ? <Root key={entry.id} L={L} word={word} entry={entry} entries={entries.slice(0, 4)} choose={e => put({ e: String(e), f: "" }, true)} member={Number(at.get("f")) || 0} pick={f => put({ f: String(f) }, true)} text={text} failed={textFailed} />
        : <Prism L={L} word={word} entry={entry} ask={ask} />}
      {word && <p className="wr-on"><Link to={labFor({ word })}>להמשיך עם ״{name(word)}״ בכל מרחבי החישוב של ההיכל</Link></p>}
    <p className="wr-credit">נתוני המילון: <span dir="ltr">STEPBible.org, Tyndale House, CC BY 4.0</span>. גזירת השורשים: סטרונג, 1894, <span dir="ltr">Open Scriptures, CC BY-SA</span>.</p>
    </div></section>;
}
/** The way in from the gate of the Hall, in the review only: the site shows no room that is still being built. */
export const Door = () => <p className="wr-door"><Link to="/heichal?lab=words">לבחינה: היכל המילים. השורש, המראות והשפות</Link></p>;
