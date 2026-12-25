// A chapter behind its window: verses, words and letters, in space and as plain text beside it. What is open stands in the address, so a verse can be shared
// and the way back is the browser's own. From every verse the research goes on to the rooms that already exist; nothing is calculated here a second way.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AHAVAT_PARTS, ahavatPartHref } from "../../../data/ahavatParts2029.js";
import { calcGem } from "../../../lib/gematriaCore.js";
import { useLiveLocks } from "../../../lib/featureState.js";
import { fmt, numeral } from "../../../lib/research/textMethods2029/model.js";
import { SIZE, chapterOf, likeOf } from "../../../lib/research/textMethods2029/palace.js";
import { detectWebGLSupport } from "../../../lib/spatial/gpuCapability.js";
import { roomOpen } from "../royal20/destinations.js";
import Steps2029 from "../Steps2029.jsx";
import { to } from "./address.js";
import HallKeep2029 from "../HallKeep2029.jsx";
import { chapterThing, hallLink, verseThing } from "./kept.js";
import { Clock, Picker } from "./parts.jsx";
import { useText } from "./texts.js";
import "./chamber.css";

const NAME = /יהוה/, hide = t => String(t).replace(/יהוה/g, "ידו״ד"), bare = t => String(t).replace(/[^א-ת]/g, ""), sum = t => [...bare(t)].reduce((n, c) => n + calcGem(c), 0), same = t => bare(t).replace(/[ךםןףץ]/g, c => "כמנפצ"["ךםןףץ".indexOf(c)]);
const SCROLLS = { "אסתר": "esther", "שיר השירים": "megillot", "רות": "megillot", "איכה": "megillot", "קהלת": "megillot" };
const lab = more => to("methods", new URLSearchParams(Object.entries(more).filter(([, v]) => v)).toString());

/** The verses of a chapter, as the opened text holds them. */
function chapterIn(text, at) {
  const { book, chapter } = chapterOf(at), out = []; text.verses.forEach((words, i) => { const [b, c] = text.refs[i]; if (book.wing ? text.parashaOf[i] === chapter - 1 : b === book.b && c === chapter) out.push({ words, part: book.wing ? "" : text.parashot[text.parashaOf[i]].name }); }); return out;
}
export default function Chamber({ at, address, verse: asked, word: chosen, term, rule, light, move, children }) {
  const { book, name } = chapterOf(at), { text, failed } = useText(book.wing ? book.title : "torah"), list = useMemo(() => (text ? chapterIn(text, at) : null), [text, at]), like = useMemo(() => (term ? likeOf(term, rule) : () => false), [term, rule]), locks = useLiveLocks();
  const verses = useMemo(() => list?.map((v, i) => ({ mark: numeral(i + 1), part: v.part, words: v.words.map(t => ({ t, show: hide(t), hit: like(t) })) })), [list, like]), verse = verses && asked >= 0 && asked < verses.length ? asked : -1, line = verse >= 0 ? verses[verse] : null, word = line && chosen >= 0 && chosen < line.words.length ? chosen : -1, one = word >= 0 ? line.words[word] : null, sealed = one && NAME.test(one.t);
  const letters = useMemo(() => (one && !sealed ? [...bare(one.t)].map(c => [c, calcGem(c)]) : []), [one, sealed]), hits = useMemo(() => (verses || []).map((v, i) => [i, v.words.filter(w => w.hit).length]).filter(([, n]) => n), [verses]), near = hits[0]?.[0] ?? 0;
  const host = useRef(null), scene = useRef(null), act = useRef(null), [fault, setFault] = useState(() => !detectWebGLSupport()), [ready, setReady] = useState(false);
  act.current = got => { if (got.verse !== undefined) move({ p: got.verse < 0 ? "" : String(got.verse + 1), k: "" }); else if (got.word !== undefined) move({ k: got.word < 0 ? "" : String(got.word + 1) }); };
  // The scene is read only here and only where it can stand, so the words of the chapter never wait for it.
  useEffect(() => { if (fault || !verses) return undefined; let on = true, one; setReady(false); import("./labBodies.js").then(({ createChamber }) => { if (!on) return undefined; one = createChamber(host.current, { light, calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: got => on && act.current(got) }); scene.current = one; return one.ready.then(() => on && setReady(true)); }).catch(() => on && setFault(true)); return () => { on = false; one?.stop(); scene.current = null; }; }, [light, fault, Boolean(verses)]); // eslint-disable-line
  useEffect(() => { if (verses) scene.current?.show({ verses, verse, word, near, letters }); }, [verses, verse, word, near, letters, light, ready]);
  const subject = one ? (sealed ? "" : bare(one.t)) : line ? line.words.map(w => w.t).join(" ") : "", fits = subject && subject.length <= 90 && !NAME.test(subject), total = one ? sum(one.t) : line ? line.words.reduce((n, w) => n + sum(w.t), 0) : 0;
  const part = book.wing ? SCROLLS[book.title] && AHAVAT_PARTS.find(p => p.id === SCROLLS[book.title]) : AHAVAT_PARTS.find(p => same(p.title) === same((line || verses?.[0])?.part || "")), open = id => roomOpen(id, locks), pass = (i, v) => move({ at: chapterOf(i).name, p: v < 0 ? "" : String(v + 1), k: "" });
  // What is open can be kept as what it is: the word with its value, the verse with its words, or the chapter. The Name is kept only within its verse.
  const link = hallLink(address), kept = one && !sealed ? { value: { expression: subject, method: "רגיל", resultValue: total }, own: true } : line ? { thing: verseThing({ place: `${name}, ${numeral(verse + 1)}`, words: line.words.map(w => w.t), total, link }) } : asked >= 0 && !verses ? {} : { thing: chapterThing(name, link) };
  const deep = one ? { title: `פסוק ${numeral(verse + 1)}`, go: () => move({ k: "" }) } : line ? { title: "כל הפרק", go: () => move({ p: "", k: "" }) } : { title: "הארמון", go: () => move({ at: "", p: "", k: "" }) };
  const next = one ? line.words[word + 1] && { title: hide(line.words[word + 1].t), go: () => move({ k: String(word + 2) }) } : line ? verses[verse + 1] && { title: `פסוק ${numeral(verse + 2)}`, go: () => move({ p: String(verse + 2) }) } : at + 1 < SIZE && { title: chapterOf(at + 1).name, go: () => pass(at + 1, -1) };
  return <section className="ch" aria-labelledby="ch-name">
    <Steps2029 label="בתוך הפרק" back={deep} next={next || undefined} last={one ? "סוף הפסוק" : line ? "סוף הפרק" : "סוף התנ״ך"}><h2 id="ch-name">{name}{line && `, ${numeral(verse + 1)}`}</h2></Steps2029>
    <HallKeep2029 {...kept} link={link} title={`${name}${line ? `, ${numeral(verse + 1)}` : ""} · היכל המחקר`} />
    {failed ? <p className="pa-wait" role="alert">הטקסט לא נטען. בחרו את הפרק שוב.</p> : !verses ? <Clock key={at}>פותח את {name}</Clock> : <>
      {!fault && <><div className="ch-stage" ref={host} data-ready={ready ? 1 : 0} data-depth={one ? 2 : line ? 1 : 0} role="img" aria-label={`${name} כמגילה פתוחה. אותו טקסט כתוב גם מתחתיה.`} />
        <p className="pa-hint">{one ? "כל אות עם ערכה. נגיעה במילה סוגרת אותה." : line ? "געו במילה כדי לפתוח אותה לאותיות." : "גררו לצד כדי לגלול. געו בפסוק כדי לפתוח אותו."}</p></>}
      <Picker at={at} verse={verse} count={verses?.length || 0} pick={pass} />
      <div className="ch-text" aria-live="polite">
        {line ? <p className="ch-line">{line.words.map((w, k) => <React.Fragment key={k}><button type="button" data-hit={w.hit || undefined} aria-pressed={k === word} onClick={() => move({ k: k === word ? "" : String(k + 1) })}>{w.show}</button>{" "}</React.Fragment>)}</p>
          : term ? <p className="ch-hits">{hits.length ? <><span>״{hide(term)}״ כתובה כאן בפסוקים</span>{hits.map(([i, n]) => <button key={i} type="button" className="r29-btn is-quiet" onClick={() => move({ p: String(i + 1), k: "" })}>{numeral(i + 1)}{n > 1 && <small> {n}</small>}</button>)}</> : <span>״{hide(term)}״ אינה כתובה בפרק הזה.</span>}</p> : null}
        {one && <p className="ch-sum">{sealed ? <>השם נשאר שלם ואינו נפתח לאותיות. ערכו <Link to={`/number/${total}`}>{fmt(total)}</Link></> : <>{letters.map(([, v]) => fmt(v)).join(" + ")} = <Link to={`/number/${total}`}>{fmt(total)}</Link></>}</p>}
        {line && !one && <p className="ch-sum">{fmt(line.words.length)} מילים, ובגימטריה רגילה <Link to={`/number/${total}`}>{fmt(total)}</Link></p>}
      </div>
      {(line || part) && <nav className="ch-on" aria-label="להמשיך מכאן">
        {fits && open("gematria") && <Link to={lab({ v: "one", q: subject, in: "letters" })}>לגימטריה</Link>}{fits && open("gatam") && <Link to={lab({ v: "one", q: subject, in: "space" })}>לגת״ם</Link>}
        {one && !sealed && letters.length > 1 && open("cipher") && <Link to={`/code?q=${encodeURIComponent(subject)}`}>לצופן</Link>}{part && <Link to={ahavatPartHref(part.id)}>{part.title} באהבת תורה</Link>}
        {fits && <Link to={lab({ v: "walk", walk: "2", q: subject })}>להמשיך כמסע</Link>}</nav>}
      <details className="ch-all" open={fault || undefined}><summary>הפרק כולו, כטקסט</summary><ol>{verses.map((v, i) => <li key={i}><button type="button" aria-current={i === verse || undefined} onClick={() => move({ p: String(i + 1), k: "" })}><i>{v.mark}</i><span>{v.words.map((w, k) => (w.hit ? <React.Fragment key={k}><mark>{w.show}</mark>{" "}</React.Fragment> : `${w.show} `))}</span></button></li>)}</ol></details></>}
    {children}
  </section>;
}
