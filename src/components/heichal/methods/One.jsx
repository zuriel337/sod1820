// The plain way into the one research: the subject on top, and the calculation spaces of the Hall as one arcade that already holds it. An arch opens its
// tool under the same line, with the subject inside. The walk (Entrance.jsx) is the other way through the same structure, and keeps the place.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveLocks } from "../../../lib/featureState.js";
import { prefersReducedMotion } from "../../../lib/spatial/gpuCapability.js";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { BOOKS, chapterOf } from "../../../lib/research/textMethods2029/palace.js";
import { KIND, readTopic } from "../../../lib/research/textMethods2029/topic.js";
import { name } from "../../../lib/research/textMethods2029/words.js";
import { to } from "./address.js";
import Steps2029, { around } from "../Steps2029.jsx";
import Icon from "../../experience2029/NavigationIcon2029.jsx";
import Keep from "./Keep.jsx";
import LabFrame from "./LabFrame.jsx";
import { hallOf } from "../../books2029/royal/walk/hallArt.js";
import { Clock, Front, useWide } from "./Palace.jsx";
import Topic from "./Topic.jsx";
import { SPACES, cipherHref, figureOf, openSpaces, primesLine, saidOf } from "./spaces.js";
import { warm } from "./texts.js";
import { busyAt, nowDoing, useResearch } from "./useResearch.js";

export const TRY = ["אהבה", "ענן, אש", "תהלים קיט", "כה אמר", "337"];
/** The line of the subject, the same in both ways. */
export function Ask({ asked, busy, ask, label = "לחקור" }) {
  const [typed, type] = useState(asked), topic = useMemo(() => readTopic(typed), [typed]); useEffect(() => { type(asked); }, [asked]);
  return <form className="tp-ask en-ask" role="search" onSubmit={e => { e.preventDefault(); if (topic.kind !== "none") ask(typed.trim()); }}><label className="write337"><span className="mt-hide">מה חוקרים? מילה, ביטוי, פרק או מספר</span><input value={typed} onChange={e => type(e.target.value)} maxLength={90} dir="rtl" enterKeyHint="search" placeholder="הקישו כאן מילה" /></label><button type="submit" className="r29-btn is-primary" disabled={topic.kind === "none" || busy}>{label}</button></form>;
}
/** `now` is the example that stands open already. */
export const Tries = ({ ask, now }) => <div className="pa-try"><span>{now ? "לדוגמה" : "למשל"}</span>{TRY.map(t => <button key={t} type="button" aria-current={t === now ? "true" : undefined} onClick={() => ask(t)}>{t}</button>)}</div>;
/** The two ways, side by side. The subject and the place pass with it. */
export const Ways = ({ way, turn }) => <div className="on-ways" role="group" aria-label="איך נכנסים">{[["walk", "כמסע"], ["one", "בדרך הרגילה"]].map(([id, title]) => <button key={id} type="button" className="r29-btn is-quiet" aria-pressed={way === id} onClick={() => way !== id && turn(id)}>{id === "walk" && <Icon name="journey" size={20} />}{title}</button>)}</div>;

/** The picture of a space: its alcove in the palace (scripts/royal-books/rooms), from one sheet for every light. */
export const Picture = ({ id }) => <i className="on-pic" aria-hidden="true" style={{ "--at": SPACES.find(s => s.id === id).at }} />;
// Under the picture of every arch stands the subject itself, drawn from the same numbers as the figure beside it.
const Letters = ({ said }) => { const list = said.value?.letters.filter(([c]) => c) || [], few = list.slice(0, 8), w = Math.min(22, 104 / Math.max(1, few.length)); return <>{few.map(([c, v], i) => { const x = 60 + (few.length - 1) / 2 * w - i * w, h = 6 + Math.sqrt(v / 400) * 34; return <g key={i}><rect x={x - w * .36} y={70 - h} width={w * .72} height={h} rx="1.5" /><text x={x} y={62 - h} fontSize={Math.min(20, w * 1.05)}>{c}</text></g>; })}</>; };
const Shape = ({ said }) => { const rows = said.shape.rows.slice(0, 7), s = Math.min(17, 66 / rows.length); return <>{rows.map(({ row }, i) => Array.from({ length: i + 1 }, (_, j) => <g key={`${i}-${j}`}><rect data-empty={!row[j] || undefined} x={60 + (i / 2 - j) * s - s * .44} y={6 + i * s} width={s * .88} height={s * .88} rx="1.5" />{row[j] && s > 11 && <text className="on-cut" x={60 + (i / 2 - j) * s} y={6 + i * s + s * .68} fontSize={s * .68}>{row[j][0]}</text>}</g>))}</>; };
const Stones = ({ said }) => { const n = said.number; if (n.prime) return <>{Array.from({ length: 36 }, (_, i) => <rect key={i} x="58.4" y="6" width="3.2" height="9" rx="1" transform={`rotate(${i * 10} 60 40)`} />)}</>; const line = n.total === 1 ? ["1"] : primesLine(n); return <text className="on-primes" x="60" y="44" fontSize={Math.max(10, Math.min(26, 190 / line.join(" × ").length))} direction="ltr">{line.map((p, i) => { const [base, up] = p.split("^"); return <React.Fragment key={p}>{i > 0 && " × "}{base}{up && <tspan dy="-7" fontSize="11">{up}</tspan>}{up && <tspan dy="7">{"\u200b"}</tspan>}</React.Fragment>; })}</text>; };
const Links = () => <><path d="M16 58L42 22L62 50L84 18L106 54M42 22L84 18M16 58L62 50L106 54" />{[[16, 58], [42, 22], [62, 50], [84, 18], [106, 54]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={x === 62 ? 7 : 4.5} />)}</>;
const Shelf = ({ said }) => { const per = BOOKS.map(b => { let n = 0; for (const c of said.lit) if (c >= b.from && c < b.from + b.chapters) n++; return n / b.chapters; }); return <>{per.map((p, i) => <React.Fragment key={i}><rect data-empty x={117 - i * 3} y="10" width="2" height="60" /><rect x={117 - i * 3} y={70 - (p && Math.max(4, 60 * p))} width="2" height={p && Math.max(4, 60 * p)} /></React.Fragment>)}</>; };
const Drums = ({ said }) => { const n = Math.max(1, said.results.length), w = Math.min(16, 100 / n); return <>{said.results.map((stages, i) => stages.map((s, j) => <rect key={`${i}-${j}`} data-empty={s === "none" || undefined} data-against={s === "differs" || undefined} x={60 + (n / 2 - i - 1) * w + w * .14} y={62 - j * 9} width={w * .72} height={s === "none" ? 2 : 7} rx="1.5" />))}</>; };
const Skips = ({ said }) => { const list = [...said.expression.replace(/ /g, "")].slice(0, 5); return <>{Array.from({ length: 45 }, (_, i) => { const x = 110 - (i % 9) * 12.5, y = 12 + Math.floor(i / 9) * 14, k = i % 10 === 2 ? Math.floor(i / 10) : -1; return k >= 0 && list[k] ? <text key={i} x={x} y={y + 5} fontSize="17">{list[k]}</text> : <circle key={i} data-empty cx={x} cy={y} r="1.3" />; })}</>; };
const MOTIF = { letters: Letters, space: Shape, math: Stones, cross: Links, chapters: Shelf, methods: Drums, cipher: Skips };

function Arcade({ spaces, said, at, open, sample }) {
  return <nav className="on-arcade" data-slim={at ? "" : undefined} aria-label="מרחבי החישוב">{at && <button type="button" onClick={() => open("")}><i className="on-arch" aria-hidden="true" /><b className="on-all" aria-hidden="true">✦</b><span>הכול יחד</span></button>}
    {spaces.map(s => { const known = said && figureOf(s.id, said), f = known && !(sample && known.waits) ? known : { lacks: s.hint }, Motif = MOTIF[s.id], drawn = !at && !f.lacks, body = <><i className="on-arch" aria-hidden="true"><Picture id={s.id} /></i><span>{s.title}</span>{at && s.badge && <em className="on-badge">{s.badge}</em>}{drawn && <em className="on-fig"><svg viewBox="0 0 120 76" aria-hidden="true">{f.waits ? <circle className="on-wait" cx="60" cy="42" r="22" /> : <Motif said={said} />}</svg>{!f.waits && f.big && <b>{f.big}</b>}</em>}{at && !f.lacks && !f.waits && f.big && <b>{f.big}</b>}{!at && (s.badge && !(said && !sample && f.lacks) ? <em className="on-badge">{s.badge}</em> : <small>{f.lacks || f.unit}</small>)}</>;
      return s.id === "cipher" && !f.lacks ? <Link key={s.id} data-space={s.id} to={cipherHref(said)}>{body}</Link> : <button key={s.id} type="button" data-space={s.id} aria-current={at === s.id ? "true" : undefined} data-lacks={said && !sample && f.lacks ? "" : undefined} onClick={() => open(s.id)}>{body}</button>; })}</nav>;
}
/** A number without a word: the document of the laboratories starts from letters, so its first facts stand here and the rest on its own page. */
function NumberFacts({ number }) {
  const { total, factors, prime, sides } = number, tall = sides.filter(n => n > 1);
  return <div className="on-number"><p className="en-big" dir="ltr">{total === 1 ? "1" : factors.map((f, i) => <React.Fragment key={f.prime}>{i > 0 && " × "}{fmt(f.prime)}{f.exponent > 1 && <sup>{f.exponent}</sup>}</React.Fragment>)}</p>
    <p>{prime ? <>{fmt(total)} הוא מספר ראשוני{prime.index ? `, ה־${fmt(prime.index)} בסדר הראשוניים. לפניו ${prime.previous ? fmt(prime.previous) : "אין"}, ואחריו ${fmt(prime.next)}` : ""}.</> : tall.length > 1 ? <>{fmt(total)} אבנים עומדות בסידור של {tall.map(fmt).join(" על ")}.</> : null}</p>
    <Link className="r29-btn is-primary" to={`/number/${total}`}>לדף המספר {fmt(total)}</Link><p className="mt-ask">כדי לפתוח את המספר גם באותיות, בגת״ם ובהצלבות, כתבו מילה שזה הערך שלה.</p></div>;
}
const Verses = ({ on, set }) => <button type="button" className="r29-btn" aria-expanded={on} onClick={() => set(!on)}>{on ? "לסגור את הפסוקים" : "לפסוקים, לפי ביטוי וערך"}</button>;

export default function One({ search, open, light }) {
  const go = useNavigate(), wide = useWide(), locks = useLiveLocks(), address = useMemo(() => Object.fromEntries(new URLSearchParams(search)), [search]), asked = address.q || "", sample = !asked, shown = asked || TRY[0], topic = useMemo(() => readTopic(shown), [shown]), wants = sample && ["chapters", "methods"].includes(address.in), full = useMemo(() => (sample ? { ...address, v: "one", q: shown } : address), [address, sample, shown]), state = useResearch(wants ? full : address, open), within = sample ? new URLSearchParams(full).toString() : search, said = useMemo(() => saidOf(state, topic, address.r), [state, topic, address.r]), spaces = openSpaces(locks), at = spaces.find(s => s.id === address.in)?.id || "", space = spaces.find(s => s.id === at), busy = busyAt(state);
  const [verses, setVerses] = useState(false), [calc, setCalc] = useState(null), [again, ring] = useState(0), kept = useRef(""), room = useRef(null), turned = useRef(false), move = (more, how) => go(to("methods", new URLSearchParams(Object.entries({ v: "one", q: asked, in: at, ...more }).filter(([, v]) => v)).toString()), { preventScrollReset: true, ...how });
  const inside = !!said?.expression && (["letters", "space", "cross", "math"].includes(at) || (at === "chapters" && verses)); if (inside) kept.current = at === "chapters" ? "tanakh" : at;
  const enter = id => { if (id === at) return ring(again + 1); turned.current = true; setVerses(false); move({ q: shown, in: id }); }, ask = q => { setVerses(false); move({ q, in: at }); };
  useEffect(() => { warm(); }, []);
  // The tool that was opened comes into sight; going back to all of them does not move the page.
  useEffect(() => { const el = room.current; if (!turned.current || !at || !el) return; turned.current = false; const top = el.getBoundingClientRect().top; if (top < 60 || top > window.innerHeight * .45) el.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" }); }, [at]);
  const chapter = i => move({ q: [...topic.words, chapterOf(i).name].join(", "), in: "chapters" }), lit = said ? [...(said.both.size ? said.both : said.lit)].sort((a, b) => a - b) : [], lacks = said && at ? figureOf(at, said).lacks : "";
  return <section className="on" aria-label="מחקר אחד בכל המרחבים">
    <Ask {...{ asked, ask }} busy={busy && !sample} />{sample && <Tries ask={ask} now={shown} />}
    {said && !sample && <p className="on-read" role="status" data-busy={busy || undefined}>{busy ? nowDoing(state) : [KIND[topic.kind], said.opening ? "" : name(said.expression), topic.passages.join(" · "), (!said.expression || said.opening) && topic.number ? fmt(topic.number) : ""].filter(Boolean).join(" · ")}</p>}
    {said?.opening && <p className="on-opens">{said.opening.from === "passage" ? <>חדרי האותיות נפתחים במילות הפתיחה של {said.opening.place}: <b>{name(said.expression)}</b></> : <>חדרי האותיות נפתחים במילה הראשונה בתנ״ך שזה הערך שלה: <b>{name(said.expression)}</b>, {said.opening.place}</>}</p>}
    {said && <Keep {...{ said, at, q: shown }} still={sample} calc={inside && ["letters", "space"].includes(at) ? calc : null} />}
    {asked && !said && <p>אין כאן מילה, פרק או מספר לחקור.</p>}
    {state.step === "failed" && <p role="alert" className="pa-wait">הטקסט לא נטען, ולכן אין עדיין פרקים ותוצאות. <button type="button" className="en-quiet" onClick={() => go(0)}>נסו שוב</button></p>}
    {said && <Arcade {...{ spaces, said, at, open: enter, sample }} />}
    {sample && !at && <Link className="on-walk" to={to("methods", "v=walk&walk=1")}><img src={hallOf(light, wide).src} alt="" loading="lazy" decoding="async" /><span><Icon name="journey" size={22} />להיכנס להיכל כמסע</span></Link>}
    <div className="on-room" ref={room} data-open={at || undefined}>{said && space && <>
      <Steps2029 label="בין מרחבי החישוב" {...around([{ id: "", title: "הכול יחד" }, ...spaces.filter(s => s.id !== "cipher")], at, enter)} last="המרחב האחרון"><div className="on-name"><h2>{space.title}</h2></div></Steps2029><p className="on-say">{space.say}</p>
      {lacks && <Picture id={at} />}{lacks && <p className="on-lacks">{lacks} כדי לפתוח את המרחב הזה. כתבו אותו בשורה שלמעלה.</p>}
      {at === "math" && !said.expression && said.number && <NumberFacts number={said.number} />}
      {at === "chapters" && <>{busy ? <Clock key={shown}>{nowDoing(state)}</Clock> : topic.words.length ? <Topic part="chapters" {...{ search: within, open, state }} /> : lit.length ? <><Front {...{ lit: said.lit, both: said.both, at: -1, pick: chapter, wide }} /><p className="pa-sum"><b>{fmt(lit.length)}</b><span>{lit.length === 1 ? "הפרק שהמחקר עומד בו" : "הפרקים שהמחקר הגיע אליהם"}. לחיצה על חלון חוקרת את הפרק.</span></p><div className="tp-spots">{lit.slice(0, 40).map(i => <button key={i} type="button" onClick={() => chapter(i)}>{chapterOf(i).name}</button>)}</div></> : <p>המחקר לא הגיע לפרק מסוים.</p>}{said.expression && <Verses on={verses} set={setVerses} />}</>}
      {at === "methods" && <Topic part="methods" {...{ search: within, open, state }} />}</>}
      {kept.current && said?.expression && <div hidden={!inside}><LabFrame on={inside} space={kept.current} word={said.expression} title={space?.title || "המעבדה"} {...{ light, again }} onSubject={q => move({ q })} onCalc={setCalc} /></div>}</div>
  </section>;
}
